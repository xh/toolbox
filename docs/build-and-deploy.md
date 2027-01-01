# Build and Deploy

Toolbox uses [GitHub Actions](https://docs.github.com/en/actions) for continuous integration,
Docker image builds, and deployment to AWS ECS. All workflow definitions live in
`.github/workflows/`.

For general background on building and deploying full-stack Hoist applications - including the
Gradle WAR build, Rsbuild client build, Docker image structure, nginx configuration, and deployment
patterns - see the
[Build & Deploy Apps](https://github.com/xh/hoist-react/blob/develop/docs/build-and-deploy-app.md)
guide in the hoist-react documentation. This document covers the Toolbox-specific GitHub Actions
that automate that process.

## CI (`ci.yml`)

Runs automatically on pushes and pull requests to `develop`. Includes three independent jobs:

- **Build** - checks out the project, sets up Java and Gradle, and runs `./gradlew build` to
  validate the Grails server compiles successfully.
- **Lint** - sets up Node.js (version from `client-app/.nvmrc`), installs JS dependencies via
  `pnpm install --frozen-lockfile`, then runs `pnpm lint` (ESLint + Stylelint) and `pnpm typecheck`
  (`tsc --noEmit`) as distinct steps. The two are disjoint gates - linting never reports TypeScript
  compiler errors. `--frozen-lockfile` pins the type-check to the `@xh/hoist` recorded in
  `pnpm-lock.yaml`, catching app code that uses APIs the locked version lacks. Build Snapshot runs
  the same pair against a freshly refreshed snapshot instead: see
  [Picking up fresh framework snapshots](#picking-up-fresh-framework-snapshots).
  The job also type checks the Playwright suite. It runs no browser tests.
- **Dependency Submission** - generates and submits a Gradle dependency graph to GitHub, enabling
  Dependabot vulnerability alerts for all server-side dependencies.

This workflow does not publish any artifacts. For Docker image builds, see Build Snapshot and
Build Release below.

## Unit Tests (`unit-tests.yml`)

Runs the client app's Vitest unit specs (`pnpm test`) on pushes and pull requests to `develop`, and
manually via `workflow_dispatch`. It is a separate workflow so that the README badge and the
"Unit Tests" PR check show the state of the tests alone. Vitest's built-in GitHub Actions reporter
writes a summary to the run page and annotates each failing assertion on the PR diff.

## E2E (`e2e.yml`)

Runs the Playwright suite in `playwright/` against dev servers on a throwaway database. It runs every
weeknight on `develop` with the latest Hoist snapshots, and on request for a PR or a branch. Pushes do
not start it, and it blocks no merge, build or deploy. See "How CI runs the suite" in
[`playwright/README.md`](../playwright/README.md#how-ci-runs-the-suite) for how and when to request a
run.

## Build Snapshot (`buildSnapshot.yml`)

Builds snapshot Docker images on every push to `develop` and pushes them to Amazon ECR. Also
triggered by `repository_dispatch` events from hoist-core, hoist-react and hoist-chat-kit when
those libraries publish new snapshots (see [Picking up fresh framework
snapshots](#picking-up-fresh-framework-snapshots)), and manually via `workflow_dispatch`.

Uses `concurrency` with `cancel-in-progress: true` to avoid redundant builds when multiple pushes
land in quick succession.

The workflow runs in three stages:

- **prepare** - uses the shared `xh/hoist-dev-utils` `build-snapshot-tag` composite action to derive
  two identifiers from one snapped timestamp, exposed as job outputs. `app-build` is the readable
  value (`<ref>_<sha>_<timestamp>`, e.g. `develop_9fab876_2026-06-06T17:17Z`), baked into `appBuild`
  on both client and server and shown in-app. `image-tag` is the immutable ECR tag
  (`snap_<ref>_<sha>_<ts>`), sanitized to be a valid Docker/ECR tag for any ref (allowlist charset,
  bounded length, colon-free) so a build never fails on tag rules - those constraints apply to
  `image-tag` only, never to the displayed `app-build`. Sharing one timestamp keeps a run's two
  values in correspondence, and both build jobs consume the same `app-build`, so client and server
  always report the same build - what the version-skew check compares. The action and its unit test
  live in hoist-dev-utils, shared across XH app repos.
- **build-tomcat** / **build-nginx** (parallel) - build the Grails WAR (via `./gradlew war`, default
  SNAPSHOT version from `gradle.properties`) and the client assets (`pnpm install` +
  `pnpm update --no-save` + `pnpm lint` + `pnpm typecheck` + `pnpm test` + `pnpm build`, see
  [Picking up fresh framework snapshots](#picking-up-fresh-framework-snapshots))
  respectively, and push each to the run's *immutable* `image-tag` in ECR - **not** `:snapshot`.
- **promote** - runs only after both build jobs succeed, and retags both images to `:snapshot` via a
  registry-side manifest copy. This is the only step that advances the mutable `:snapshot` pointer,
  so the deployed pair always comes from a single run and re-running one build job in isolation
  cannot leave server and client on mismatched builds.

### Picking up fresh framework snapshots

A `hoist-core-snapshot`, `hoist-react-snapshot` or `hoist-chat-kit-snapshot` dispatch only matters
if the build resolves the newly published library. On the client that is what `pnpm update
--no-save` does: `pnpm install` alone honors the committed `pnpm-lock.yaml` and would rebuild the
same `@xh/hoist` and `@xh/hoist-chat-kit` as the previous run. `--no-save` keeps the refresh out of
`package.json`, since this is a build, not a dependency bump.

This depends on `@xh/hoist` being specified as the `next` dist-tag, which re-resolves on every
update. A pinned version defeats it silently: `pnpm update` cannot move an exact pin, so the trigger
keeps firing while the build ships a frozen snapshot. See
[Updating to the latest hoist-react snapshot](running-locally.md#updating-to-the-latest-hoist-react-snapshot).

`pnpm update` also moves transitive dependencies, so the job follows it with a FontAwesome drift
check: if any `@fortawesome/*` package moved past the lockfile, the run emits a warning and a
job-summary diff. Not fatal, but every build re-downloads those tarballs against the Font Awesome
Pro bandwidth cap until the refreshed lockfile is committed.

On the server, `gradle.lockfile` pins hoist-core by its version string only, so the build resolves
each new hoist-core snapshot. The lockfile also pins every transitive dependency as a Gradle
`strictly` constraint. If a new snapshot bumps a transitive dependency, the build still passes, but
it quietly keeps the older locked version. For example, the 45.0 snapshot moved json-path to 3.0.0
while Toolbox builds kept 2.10.0. If the snapshot adds or removes a dependency, the build fails. In
both cases, run `XH_CHECKOUTS=off ./gradlew dependencies --write-locks` and commit the result.
`XH_CHECKOUTS=off` makes sure the locks come from the published hoist-core, not a local checkout.

### Image retention

Because the `snap_` images stay permanently tagged (rather than going untagged on supersession), an
ECR lifecycle policy on both repos retains only the most recent few `snap_`-prefixed images
(`imageCountMoreThan`) while still expiring untagged images after a day; release tags and the live
`:snapshot` are left untouched. That policy is applied directly to ECR via
`aws ecr put-lifecycle-policy` and is not tracked in this repo.

## Deploy Snapshot (`deploySnapshot.yml`)

Forces a new ECS deployment of the dev service using the current snapshot images in ECR. Runs
automatically after a successful Build Snapshot, or can be triggered manually via `workflow_dispatch`
to redeploy the latest images already in ECR (e.g. after an infrastructure change).

The deploy calls `aws ecs update-service` with `--force-new-deployment` against the `toolbox`
cluster / `toolbox-dev` service.

## Build Release (`buildRelease.yml`)

> **Orchestrating a release:** Don't run these release steps by hand. The `release-toolbox` skill
> (`/release-toolbox`) is the authoritative runbook - it swaps the Hoist libraries to their
> released versions, finalizes the `CHANGELOG`, manages the `develop` -> `master` ff-merge, triggers
> and watches the workflows below, and restores `develop` afterward, with a confirmation gate at
> every mutating step. The sections here document the underlying mechanics that skill relies on; if
> you change a workflow's inputs, branch rules, or the auto-deploy behavior, update the skill to
> match.

Builds a numbered release as Docker images and pushes them to ECR. **Manually triggered** from the
`master` branch via `workflow_dispatch`. Requires one input:

- **Release Version** - a semver string (e.g. `9.0.0`). Must be exactly one increment (major,
  minor, or patch) from the latest existing release tag.

The workflow proceeds through four jobs:

1. **validate** - runs only from `master`, guarding against an accidental release from `develop` or
   any other branch. Validates the version strictly: semver format, no duplicate tags, and a correct
   single increment from the latest release tag. Also checks that the release ships released Hoist
   libraries. `@xh/hoist`, `@xh/hoist-dev-utils`, `@xh/hoist-chat-kit`, and `hoistCoreVersion` must
   each be an exact `x.y.z` release, and `gradle.lockfile` must lock that hoist-core version. A missed swap or a
   stale lock would otherwise build clean and ship a snapshot.
2. **build-tomcat** - builds the WAR with the release version (`-PxhAppVersion`), pushes a versioned
   image and a `latest` tag to ECR.
3. **build-nginx** - builds the client app, pushes a versioned image and a `latest` tag to ECR.
4. **release** - creates and pushes a `vX.Y.Z` git tag, then creates a GitHub Release with
   auto-generated notes (marked as the latest release).

## Deploy Release (`deployRelease.yml`)

Forces a new ECS deployment of the production service using the current release images in ECR. Runs
automatically after a successful Build Release, or can be triggered manually via `workflow_dispatch`.

The deploy calls `aws ecs update-service` with `--force-new-deployment` against the `toolbox`
cluster / `toolbox-prod` service.

## Docker Images

Toolbox produces two Docker images per build, stored in Amazon ECR under the `xh/` namespace:

| Image | Base | Contents |
|-------|------|----------|
| `toolbox-tomcat` | `xhio/xh-tomcat` | Grails WAR deployed to Tomcat |
| `toolbox-nginx` | `xhio/xh-nginx` | Rsbuild-built client assets served by nginx |

The Dockerfiles and supporting configs (including the nginx `app.conf` and Tomcat `setenv.sh`) live
in the `/docker/` directory. See the
[hoist-react app build guide](https://github.com/xh/hoist-react/blob/develop/docs/build-and-deploy-app.md#docker-container-images)
for details on the base images and container structure.

## AWS Authentication (OIDC)

Every job that touches AWS (ECR push/pull, the `:snapshot` retag in `promote`, and the ECS
`update-service` deploys) authenticates with **GitHub OIDC** rather than long-lived access keys.
Each such job:

- declares `permissions: id-token: write` (alongside `contents: read`), which lets the runner mint
  a short-lived GitHub OIDC token, and
- passes `role-to-assume: arn:aws:iam::<account-id>:role/xh-github-actions-deploy` to
  `aws-actions/configure-aws-credentials`, which exchanges that token for temporary STS credentials.

The `xh-github-actions-deploy` IAM role trusts the `token.actions.githubusercontent.com` OIDC
provider for the `xh` GitHub org and grants only what these workflows need: ECR authorization plus
push/pull on `xh/*` repositories, and `ecs:UpdateService` / `ecs:DescribeServices` for the forced
deployments. No static AWS keys are stored as repo secrets, so there is nothing to rotate. Jobs that
do not touch AWS (e.g. `prepare`, `validate`, `release`) do not request `id-token` and keep a minimal
permission scope.

## Required Secrets

| Secret | Used By | Purpose |
|--------|---------|---------|
| `AWS_REGION` | Build + Deploy | AWS region for ECR and ECS |
| `AWS_ACCOUNT_ID` | Build + Deploy | Used to construct the ECR registry URL and the OIDC role ARN |
| `FONTAWESOME_PACKAGE_TOKEN` | CI, Build | Auth token for the Font Awesome Pro npm registry (`npm.fontawesome.com`) |
| `GITHUB_TOKEN` | Build Release | Provided automatically by GitHub Actions; used for `gh release create` |

------------------------------------------

info@xh.io | <https://xh.io/>
