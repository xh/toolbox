# Running Toolbox Locally

This guide covers running Toolbox on a development workstation. It describes the standard setup -
the desktop browser talking to a local server over `localhost`, which is what you will use the
majority of the time - and then the special case of binding the dev server to your machine's network
IP so you can load the app on a physical phone or tablet for on-device testing.

This document assumes you have already completed first-run setup. For the database, instance
configuration (`.env`), and authentication prerequisites, see the [Database](../README.md#database),
[Instance Configuration](../README.md#instance-configuration), and
[Authentication](../README.md#authentication) sections of the main README.

## Standard local development (localhost)

Toolbox runs as two processes: the Grails server (the backend API + static asset host in production)
and the Rsbuild dev server (which compiles and serves the client app and proxies API calls to the
backend during development).

The simplest way to run both is `xh-server`, from `@xh/hoist-cli`. Toolbox has it in
`client-app/node_modules/.bin` through hoist-dev-utils. Install it globally with
`npm install -g @xh/hoist-cli` to put it on your `PATH`. It needs Node 22.18 or later.

```
xh-server start      # start both servers in the background
xh-server status     # show their state, ports and checkouts
xh-server logs grails -f
xh-server stop
```

`xh-server` runs the same commands as below, logs to a file, and gives each checkout or worktree
its own port pair. See "Dev servers with xh-server" in the
[hoist-dev-utils README](https://github.com/xh/hoist-dev-utils#dev-servers-with-xh-server).

To run each server by hand instead, use its own terminal:

* **Server** - from the project root:
  ```
  ./gradlew bootRun
  ```
  Starts the Grails server on port `8080`, running in your workstation's local timezone. If you ever
  need to pin the JVM timezone - to mirror the deployed (UTC) environment, or to match an
  `xhExpectedServerTimeZone` config set in your database - see [Server timezone](#server-timezone).

* **Client** - from the `client-app/` directory:
  ```
  pnpm start
  ```
  Starts the Rsbuild dev server on `http://localhost:3000`. It compiles the client app, watches for
  changes with hot-reload, and proxies any request under `/api/` through to the Grails server at
  `localhost:8080`.

  > **First time with pnpm?** The client app is managed with [pnpm](https://pnpm.io) (not yarn or
  > npm). The required version is pinned via the `packageManager` field in `package.json` and can
  > be provisioned automatically by Node's bundled corepack - run `corepack enable pnpm` once to
  > put the `pnpm` command on your PATH. (A standalone pnpm install of v11+ also works - the
  > settings in `pnpm-workspace.yaml` require it.)

Once both are up, open the app in your browser:

| App | URL |
|-----|-----|
| Desktop app | `http://localhost:3000/app` |
| Admin console | `http://localhost:3000/admin` |
| Mobile app | `http://localhost:3000/mobile` |

Each file in `client-app/src/apps/` defines an entry point whose filename (minus extension) becomes
the URL path. The standalone example apps are reachable the same way: `/contact`, `/todo`,
`/portfolio`, `/news`, `/recalls`, `/fileManager`, `/weather`, `/favicons`.

### Updating to the latest hoist-react snapshot

Between releases, `develop` tracks hoist-react's current SNAPSHOT line via the npm `next` dist-tag:

```json
"@xh/hoist": "next"
```

To pull the newest published snapshot, run from `client-app/`:

```
pnpm update @xh/hoist     # or plain `pnpm update` to refresh everything
pnpm hoistVer             # confirm which snapshot you landed on
```

`pnpm install` on its own will **not** move it - it honors the committed `pnpm-lock.yaml`, which is
what keeps builds reproducible. `pnpm update` is the deliberate refresh, and it advances the
lockfile while leaving the `next` spec in `package.json` untouched. Commit the updated lockfile.

Two things to know:

* **Don't replace `next` with a version or a caret range.** On any prerelease version, `pnpm update`
  strips the range prefix and writes an exact pin, which `pnpm update` can then never move again
  (an acknowledged pnpm bug, [pnpm#7002](https://github.com/pnpm/pnpm/issues/7002)). The snapshot
  silently freezes while the app keeps moving. The `next` tag has no version in it to rewrite, so
  it survives.
* **`pnpm outdated` won't flag a stale hoist.** It doesn't account for dist-tags
  ([pnpm#7339](https://github.com/pnpm/pnpm/issues/7339)). Use `pnpm hoistVer` against
  `npm view @xh/hoist dist-tags` if you want to check by hand.

### Running against a local Hoist framework checkout

Toolbox is XH's primary development and testing vehicle for the Hoist framework itself, so it often
runs against local checkouts of the framework libraries in place of the published versions.

The file `xh-checkouts.local.json` at the repo root lists these checkouts. It maps a package id to
a checkout path, relative to the file. It is gitignored. Edit it with `xh-checkouts`, which ships
with `xh-server`:

```
xh-checkouts set hoist-react     # build the client against a local hoist-react
xh-checkouts set hoist-core      # build the server against a local hoist-core
xh-checkouts set @xh/hoist-chat-kit ../hoist-chat-kit
xh-checkouts show                # each checkout, its path and its branch
xh-checkouts remove hoist-react  # back to the published version
```

Without a path, `set` picks the default checkout. In a worktree at `toolbox-worktrees/<name>`, that
is `hoist-react-worktrees/<name>` if it exists. Otherwise it is the sibling `hoist-react` of the
main `toolbox` checkout. The same applies to hoist-core.

A path you give to `set` is relative to the folder you run it from, so the `../hoist-chat-kit`
example works from the main `toolbox` folder. An absolute path works from anywhere. `set` writes
the path to the file relative to the file.

Then start or restart the servers with `xh-server restart`, or with `pnpm start` and
`./gradlew bootRun`. A running server keeps the checkouts it started with.

Every tool that builds Toolbox reads the same file:

* **`pnpm start`** - installs the dependencies of each npm checkout, then builds the client with
  that checkout's source.
* **`pnpm test`** - runs the unit tests against each npm checkout.
* **`./gradlew bootRun`** - `settings.gradle` includes each Gradle checkout, such as
  `io.xh:hoist-core`, as a composite build. The IDE's Gradle sync reads the same file, so the IDE
  also resolves app code against the local hoist-core.
* **`pnpm run docs`** - the docs viewers read the docs of each checkout of hoist-react, hoist-core
  and hoist-chat-kit.

Production builds ignore the file. To ignore it for one run, set `XH_CHECKOUTS=off`, as in
`XH_CHECKOUTS=off pnpm start`.

**Type-checking.** `pnpm typecheck` always checks against the installed `@xh/hoist`, as CI and the
release build do. To check against your checkouts, run `pnpm typecheck:local`. It writes a
gitignored `client-app/tsconfig.local.json` that maps each npm checkout, and runs `tsc` with it.
Point your IDE at that file to resolve `@xh/hoist` against the checkout too. A pass here does not
mean the code works with the published library, so let `pnpm typecheck` decide before you commit.

**Build-time options.** The client builds with Rsbuild (Rspack + SWC) through hoist-dev-utils'
`configureRsbuild()`, configured by `rsbuild.config.mjs`. Rsbuild has no `--env key=value` flag.
Build options arrive as `XH_*` environment variables (see `readCliEnv()` in hoist-dev-utils). You
can also put them in a gitignored `client-app/.env.local`, which Rsbuild loads on every run, for
example `XH_DEV_HOST=<your-ip>` or `XH_DEV_LIVE_RELOAD=false`.

**Dependency locks.** A build with a hoist-core checkout skips Gradle dependency locking, because
the checkout decides the dependency graph. If you change a dependency, regenerate the lockfiles
without the checkouts before you commit:

```
XH_CHECKOUTS=off ./gradlew dependencies --write-locks
```

See "Local checkouts" in the
[hoist-dev-utils README](https://github.com/xh/hoist-dev-utils#local-checkouts) for how the build
shares packages with a checkout.

### Running multiple instances

`xh-server` gives each checkout or worktree its own port pair, so two worktrees can run at once
with no setup. It also turns clustering off, so two local servers never join one cluster.

To run a second instance of one checkout, for example to exercise multi-instance clustering, start
it by hand:

* Set `APP_TOOLBOX_MULTI_INSTANCE_ENABLED=true` in your `.env`.
* Start the first server and client as normal.
* Start a second server on a different port:
  ```
  ./gradlew bootRun -Dserver.port=8081
  ```
* Start a second client pointed at that server:
  ```
  XH_DEV_GRAILS_PORT=8081 XH_DEV_PORT=3001 pnpm start
  ```

### Agent-driven sessions with a throwaway database

An AI agent driving Toolbox in a browser, e.g. to reproduce or verify a hoist-react bug, normally
uses the developer's standard setup. The developer may already be logged in, or may want the agent
to work with their own saved state or to exercise the OAuth flow.

When the agent needs to log in itself and has no session to use, it can instead run the server
against an in-memory H2 database with a throwaway admin login. This is a fallback, not a
replacement for the standard setup. It avoids sharing a developer's credentials and leaves the
local MySQL database untouched. The settings apply to that run only. `.env` is not edited.

* **Servers** - from anywhere in the repo:
  ```
  xh-server start --agent-login
  ```
  `--agent-login` reads the login from `xh-server.json` at the repo root. It runs Grails with
  `APP_TOOLBOX_USE_H2=true`, `APP_TOOLBOX_OAUTH_PROVIDER=NONE`, and a bootstrap admin of
  `agent@xh.io` / `localDevOnly`. Startup logs `Local admin user available as per instanceConfig`
  once the user is seeded. Both servers build against any checkouts in `xh-checkouts.local.json`.

  Always use these exact credentials, never a generated password. Then the developer, or any other
  agent that finds the login prompt, can sign in to a throwaway server without tracking down the
  session that started it. The password guards nothing: the user exists only in an in-memory
  database on a local machine.

* **Login** - POST to the login endpoint from a page on `http://localhost:3000` instead of filling
  in the login form. Password manager extensions can put an overlay on the form that blocks browser
  automation tools.
  ```js
  await fetch('/api/xh/login', {
      method: 'POST',
      headers: {'Content-Type': 'application/x-www-form-urlencoded'},
      body: new URLSearchParams({username: 'agent@xh.io', password: 'localDevOnly'})
  });
  ```
  Reload the page after a `{"success":true}` response.

The database starts empty and is discarded when the server stops. Bootstrap recreates required
configs with defaults, so features that depend on stored data or configured secrets may not work.

## On-device mobile testing over a LAN IP

To load Toolbox on a physical device (e.g. to verify mobile-specific behavior, native inputs, or
touch interactions that a desktop browser's device emulation cannot fully reproduce), the dev server
must be reachable from that device. This means binding it to your workstation's network IP instead
of `localhost`. There are several caveats - work through all of them or the device will fail to load
the app or fail to log in.

> [!TIP]
> **Other options that keep you on `localhost`.** If you have the tooling, you can skip the
> network-IP setup below entirely - and keep using Auth0, since `localhost:3000` is already a
> registered callback (no need to switch to form-based login) - by reaching the standard
> `pnpm start` dev server through `localhost`:
>
> * **iOS Simulator** (requires Xcode) - Mobile Safari in the simulator shares the host's network
>   stack, so it loads `http://localhost:3000/mobile` directly.
> * **Android via `adb reverse`** (requires Android platform-tools) - run
>   `adb reverse tcp:3000 tcp:3000` to map the device's `localhost:3000` onto the host, then open
>   `http://localhost:3000/mobile` in Chrome on the device. Works with a physical device over USB or
>   an emulator; only port 3000 needs forwarding, as the dev server proxies API calls host-side.
>
> Reach for the network-IP method below when these don't fit - most notably physical iOS hardware,
> or any device you want to test over Wi-Fi without a USB/Xcode toolchain.

1. **Put both devices on the same network.** The phone and your workstation must be on the same
   Wi-Fi / LAN, with no client isolation between them.

2. **Find your workstation's LAN IP.** On macOS over Wi-Fi:
   ```
   ipconfig getifaddr en0
   ```
   `en0` is the typical Wi-Fi interface on a Mac; a wired connection or a different OS will use a
   different interface. The result (e.g. `10.0.1.42`) is referred to as `<devHost>` below.

3. **Start the client bound to that IP.** `pnpm startWithIp` resolves your Wi-Fi IP and runs
   `pnpm start` with it, including any checkouts in `xh-checkouts.local.json`:
   ```
   pnpm startWithIp
   ```
   To target a specific address or a non-Wi-Fi interface, set it yourself:
   `XH_DEV_HOST=<devHost> pnpm start`. With `xh-server`, run
   `xh-server restart rsbuild --rsbuild-env XH_DEV_HOST=<devHost>`. Either way the dev server binds
   **only to the LAN IP, not to `localhost`**. On the workstation itself, browse to
   `http://<devHost>:3000`, not `http://localhost:3000`.

4. **Make sure the backend is reachable at that IP.** The dev server proxies `/api/` to
   `<devHost>:8080`, so the Grails server must be answering there. `bootRun` binds all interfaces
   (`*:8080`) by default, so no extra flag is needed - just start it normally. If the client loads
   but data/login calls hang or return a gateway timeout, the backend is not running or not
   reachable - see [Troubleshooting](#troubleshooting).

5. **Switch to form-based login.** Toolbox defaults to Auth0 (OAuth), which redirects to a callback
   URL that must be pre-registered. A raw LAN IP is not a registered callback, so OAuth login cannot
   complete on the device. Disable OAuth and use a local username/password instead by setting these
   in your `.env`, then restarting the server:
   ```
   APP_TOOLBOX_OAUTH_PROVIDER=NONE
   APP_TOOLBOX_BOOTSTRAP_ADMIN_USER=you@xh.io
   APP_TOOLBOX_BOOTSTRAP_ADMIN_PASSWORD=<a-local-dev-password>
   ```
   See [Running Locally Without OAuth](../README.md#running-locally-without-oauth-form-based-login)
   for what each property does and how they combine. Remember to revert this change when you return
   to normal desktop development.

6. **Open the app on the device** at `http://<devHost>:3000/mobile` (or `/app`, etc.).

**Prefer plain HTTP for device checks.** Loading over `http://<devHost>:3000` is the simplest path
and is fine for functional testing. The HTTPS setup described below requires a hostname, a
certificate, and a `hosts`-file entry, none of which are practical to configure on a phone - only
reach for it if you are specifically testing HTTPS/OAuth/cookie behavior.

## Developing with HTTPS on the `xh.io` domain

It can be useful to run Toolbox locally with HTTPS enabled and on a sub-domain of `xh.io`,
especially when testing OAuth, CORS, or cookie-dependent features. To run with HTTPS on the
`toolbox-local.xh.io:3000` domain:

1. Add this entry to your dev machine's `hosts` file: `127.0.0.1 toolbox-local.xh.io`
2. Start the Grails server with the additional VM options below. The referenced files are
   self-signed certs committed to the repo for local dev purposes.
   ```
   -Dserver.ssl.enabled=true
   -Dserver.ssl.certificate=classpath:local-dev/toolbox-local.xh.io-self-signed.crt
   -Dserver.ssl.certificate-private-key=classpath:local-dev/toolbox-local.xh.io-self-signed.key
   -Dserver.ssl.trust-certificate=classpath:local-dev/toolbox-local.xh.io-self-signed.ca.crt
   ```
3. Visit `https://toolbox-local.xh.io:8080/ping` in your browser to proceed past the SSL warning
   for API calls.
4. Start the GUI with the `startSecure` pnpm script. Go to
   `https://toolbox-local.xh.io:3000/app/` in your browser and proceed past the SSL warning.

## Troubleshooting

### Database connection fails at startup

`bootRun` aborts with `CommunicationsException: Communications link failure`. This says only that
the server is unreachable, so confirm MySQL is actually running and listening on the expected port
before looking further.

If MySQL is not running, its error log holds the real reason. On a Homebrew install that is
`/opt/homebrew/var/mysql/<hostname>.err`, named for your full hostname including any `.local`
suffix (`hostname`, not `hostname -s`) - reading a stale log from a previous machine name is an easy
way to see nothing wrong.

One cause worth naming, since MySQL will not resolve it on its own: after a version upgrade the
server can refuse to open its data directory, logging `[MY-014060] Invalid MySQL server upgrade`.
Recovery means installing the LTS release between your data directory's version and the current
binary, starting it once against the directory to upgrade it, then moving on. Back up the data
directory first, with the server stopped. See [MySQL versions](../README.md#mysql-versions) for the
background and for how to avoid it.

### Gateway timeout or `ECONNREFUSED` on `/api/` requests

The client loads but data and login calls hang, time out, or log a proxy error. The Rsbuild dev
server is up but the backend it proxies to is not answering. Check that:

* `bootRun` is actually running and has finished starting - hit `http://localhost:8080/ping`
  directly; a healthy server returns a small JSON payload with `"success":true`.
* For the LAN-IP flow, the backend is reachable at the proxy target `<devHost>:8080` (it binds all
  interfaces by default, so this normally just works once the server is up).

### Server timezone

By default the server runs in your workstation's local timezone - the simplest setup, and what the
commands in this guide use. Two things are worth knowing:

* **Mirroring production.** The deployed app runs in UTC. To reproduce timezone-sensitive behavior
  locally, pin the JVM to UTC by launching with `./gradlew bootRun -Duser.timezone=Etc/UTC`.

* **The `xhExpectedServerTimeZone` check.** Hoist Core validates at startup that the JVM's timezone
  matches the `xhExpectedServerTimeZone` application config, and throws a fatal exception on a
  mismatch:

  ```
  JVM TimeZone of 'Etc/UTC' does not match value of 'America/Los_Angeles' required by
  xhExpectedServerTimeZone config. Set JVM arg '-Duser.timezone=America/Los_Angeles' to change the
  JVM Zone, or update the config value in the database.
  ```

  The config defaults to `*`, which skips the check, so a fresh or in-memory (H2) database will not
  hit this. If your database has a specific zone configured and you see this error, either launch
  with the zone named in the message (`-Duser.timezone=<zone>`) or update the
  `xhExpectedServerTimeZone` config in the database to match your JVM.

------------------------------------------

info@xh.io | <https://xh.io/>
