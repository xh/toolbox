# Toolbox end-to-end tests

Playwright tests that drive a running Toolbox in Chromium. The first layer is a smoke crawl. It
loads every Toolbox client app, visits every route in light and dark themes, and fails on any
error the app reports. The second layer is behavior specs. They drive demo pages and check what
their components do. See [Behavior specs](#behavior-specs).

## Structure

Two layers, kept strictly apart:

- `hoist/` - an app-agnostic Hoist testing toolkit. Nothing in it knows about Toolbox. It is meant
  to move into `@xh/hoist` later, for any Hoist app to use.
    - `test.ts` - the extended Playwright `test` and `expect`. Fixtures: `hoist` (app driver),
      `hoistErrors` (error monitor), worker-scoped auth. Options: `hoistAuth`, `hoistKnownIssues`,
      `hoistTrailingWaitMs`.
    - `HoistApp.ts` - load an app and wait for `RUNNING`, settle, navigate, switch theme. Also
      the factories for component helpers, and the toast and message helpers.
    - `HoistComponent.ts`, `GridHelper.ts`, `TabContainerHelper.ts`, `FormHelper.ts`,
      `SelectHelper.ts` - component helpers for behavior specs.
    - `ErrorMonitor.ts`, `KnownIssues.ts` - record console errors, page errors, failed requests,
      HTTP errors, the exception dialog and rendered error messages. They match records to known
      issues. The monitor also records dev-server activity in the page.
    - `SmokeCrawl.ts` - `defineSmokeCrawl()`, the route crawl any Hoist app can adopt.
    - `AuthStrategy.ts`, `Preflight.ts`, `SummaryReporter.ts`, `Routes.ts`, `NetworkTracker.ts`,
      `Timeouts.ts`, `Types.ts`, `Format.ts`, `Constants.ts` - supporting pieces.
- `toolbox/` - the thin Toolbox layer: target URL, login strategy, pre-flight and known issues.
- `playwright.config.ts` - passes the login strategy and known issues to the toolkit through
  `use`. Each worker loads the config itself, so class instances and RegExps arrive intact.
- `tests/` - the specs. They import `test` and `expect` from `hoist/test.ts`. Each crawl spec is a
  few lines of config for `defineSmokeCrawl()`. `grid.spec.ts`, `tabs.spec.ts` and `form.spec.ts`
  hold behavior specs. `toolkit.spec.ts` holds self-tests that prove each detection path of the toolkit.

## Setup

Needs Node and pnpm, plus an installed `client-app/` (the typecheck reads Hoist types from
`../client-app/node_modules`).

```bash
cd playwright
pnpm install
pnpm install:browser
```

## Start the servers

The suite does not start servers. It needs the client dev server and a Hoist server that accepts
password login, with the throwaway admin `agent@xh.io` / `localDevOnly`.

- Run `xh-server start --agent-login` from anywhere in the repo, then `xh-server wait`.
- To start them by hand, see "Agent-driven sessions" in `docs/running-locally.md`.

Pre-flight checks the target before any test runs and names what to start if it is wrong.

Set `APP_TOOLBOX_JS_LICENSES` in `.env` to run with an AG Grid license, as in `.env.template`. A key
in the config database has no effect here, because `--agent-login` uses a throwaway database. The
suite also passes without a license. AG Grid then logs a banner, which `knownIssues.ts` allows. On
any host other than `localhost` it also shows a watermark over each grid for 5 seconds, so set a
license there.

| Variable                              | Default                                   | Purpose                  |
| ------------------------------------- | ----------------------------------------- | ------------------------ |
| `XH_E2E_BASE_URL`                     | `http://localhost:${XH_DEV_PORT ?? 3000}` | Client dev server origin |
| `XH_E2E_USERNAME` / `XH_E2E_PASSWORD` | `agent@xh.io` / `localDevOnly`            | Login                    |

## Run

```bash
pnpm test                       # full suite, headless
pnpm test --grep @admin         # one tag - see Tags below
pnpm test --grep @behavior      # behavior specs only
pnpm test --grep "desktop grids"
pnpm test --workers=4           # default is 8
pnpm test:ui                    # Playwright UI mode
pnpm report                     # open the HTML report of the last run
pnpm typecheck
pnpm format
```

Tags:

- `@smoke` - the crawl. `@desktop`, `@admin`, `@mobile`, `@examples` and `@<app>` for each example
  app, such as `@weather`, narrow it to an app.
- `@behavior` - behavior specs. Each also has a tag for its area - `@grids`, `@tabs` or `@forms` -
  and its app tag, such as `@desktop`.
- `@toolkit` - self-tests of the toolkit.

Output is the `line` reporter, then a short summary: time per app, routes not crawled, checks
repeated after a dev-server rebuild, and known issues that never matched. Entries flagged `intermittent` are only counted there. The HTML report
goes to `playwright-report/` and never opens on its own. Playwright keeps traces for failed tests
in `test-results/`.

## How CI runs the suite

No push starts the suite. `.github/workflows/e2e.yml` runs all of it, in one job with its own
servers:

- **Every weeknight on `develop`**, with the latest Hoist snapshots. This is the run that catches a
  framework change that breaks Toolbox. GitHub emails a failure only to the person who last edited the
  schedule, so check the E2E workflow on the Actions tab.
- **On a pull request into `develop`, when you add the label `run e2e`.** The run tests the pull
  request merged into `develop` and shows as the `e2e` check. It removes the label. Add the label
  again for a new run. GitHub starts no run while the pull request has a merge conflict.
- **On any branch**, with `gh workflow run e2e.yml --ref <branch>` or "Run workflow" on the Actions
  tab. GitHub does not show this run on a pull request.

The CI workflow type checks the suite on every push, which takes no servers and no browser.

**When to request a run.** Run the specs for your area locally while you work. Request one run when a
pull request is ready to merge and it changes shared UI code, Hoist versions, app startup or
authentication, or the suite itself. Request another only if code or tests changed since the last
green run. Skip it for docs, the changelog, server-only changes that no page shows, and small changes
to one demo page. The nightly run covers those. Never request a run for each push.

Nothing requires the `e2e` check to merge, and it does not block a build or a deploy.

To run the suite as CI does, use a fresh server and `CI=1`:

```bash
xh-server start --agent-login --rsbuild-env XH_DEV_LAZY_COMPILATION=false && xh-server wait
CI=1 pnpm test
```

## Scratch checks

Use a scratch spec to check a change while you work on it. Put it in `scratch/`, which is gitignored,
and run it with `pnpm scratch`. The full suite never runs it. It gets the same fixtures, login and
error monitor as any other spec, so a console error or failed request fails it.

```ts
// scratch/trades.spec.ts
import {expect, test} from '../hoist/test';

test('trades sort by company', async ({hoist}) => {
    await hoist.openRouteAsync('app', 'default.grids.standard');
    const grid = hoist.grid('standard-grid');
    await grid.clickHeaderAsync('company');
    await expect(grid).toHaveSortBy('company|asc');

    const {recordCount, sortBy} = await grid.getStateAsync();
    console.log({recordCount, sortBy});
});
```

```bash
pnpm scratch                    # all scratch specs
pnpm scratch trades             # files whose path contains "trades"
```

- Open a page with `hoist.openRouteAsync(app, route)`, not `openAsync()`. It tells the error monitor
  which app and route it is on, so the known issues for them apply.
- Print the few values you need from the component helpers. For a model with no helper, use
  `page.evaluate(() => XH.getModelByTestId('my-id').someValue)`.
- For a look at the page, add `await page.screenshot({path: 'scratch/page.png'})`.
- End the name of a spec for the mobile app with `.mobile.spec.ts`, to run it on the phone profile.
- Delete the spec when you are done, or move it to `tests/` if the behavior is worth keeping. See
  [Behavior specs](#behavior-specs) for the rules there.

## How the crawl works

Each test loads the app once, then visits its routes in-app with `XH.router`. On each route it
settles the page and checks the error monitor. Then it switches theme with
`XH.setTheme(theme, false)`, settles and checks again. The theme order alternates between routes,
so each route costs one switch. Each route is one `test.step` and checks are soft, so one bad route
does not hide the rest.

Apps with many routes get one test per top-level route section. Large sections are split into
parts, so workers can run them in parallel. A guard test fails if the app's sections differ from
the spec's list. The crawl skips routes whose paths need parameters, routes with `forwardTo` and
routes a `routeFilter` excludes. The run summary lists them. To visit a route that needs
parameters, give values in the spec's `routeParams` - only values that exist on a fresh server.

Theme coverage has a limit. A route mounts in one theme and is then switched to the other, so code
that reads the theme only when it mounts runs in the mount theme only. The first route of each
test mounts in light, the next in dark, and so on. Reversing `themes` in a spec flips this.

After each test the page stays open for a short trailing wait - at least 1.6s, then until no new
error arrives for 250ms. Errors raised in it, for example a rejected promise from a timer, fail the
test. Set `hoistTrailingWaitMs` in `use` to change the floor, or to 0 to turn it off.

## Behavior specs

A behavior spec opens one demo page and checks what a component does when a user works it. Specs
follow these rules:

1. Drive the thing under test through the DOM, as a user would. Use models only for setup and to
   read state.
2. No fixed sleeps. Assertions retry. Use `hoist.settleAsync()`, Playwright's auto-waiting
   locators and the polling matchers below.
3. Never depend on literal data from the server. Read expected values from the model, such as a
   store's records, and compare them with what the page shows.
4. All workers log in as the same user, so never write shared server state - no preference changes
   and no saved views. Browser-local state is fine.
5. The error monitor stays on. Any console error, page error or failed request fails the spec. A
   real error is a bug to fix or report, not a known issue to add from a spec.
6. Find components by `testId`. Give landmarks in the app descriptive, stable kebab-case ids, and
   let composite components derive sub-ids from them.

Tag each test `@behavior`, its area, such as `@grids`, and its app, such as `@desktop`.

### Component helpers

`hoist.openRouteAsync(app, route)` loads an app at a route. It also sets the error monitor's
context, so known issues scoped to the app and route apply.

A component helper drives one Hoist component, found by its `testId`. Get one from a factory on
`hoist`, such as `hoist.grid('standard-grid')`. Every helper has `page`, `root` (the testId
locator), `sub(suffix)` (a locator for the sub-id `${testId}-${suffix}`, searched page-wide, as
popovers render outside the root) and a protected `withModelAsync(fn, arg)` that runs `fn` in the
page against the model Hoist registers for the testId. To add a helper, extend `HoistComponent`
and add a factory to `HoistApp`.

`GridHelper`:

- Locators: `row(id)`, `rowAt(index)`, `cell(id, colId)`, `cellAt(index, colId)`,
  `header(colId)`, `groupRows()`, `contextMenu()`.
- State, from the model: `getStateAsync()` returns the record count, selected ids, `sortBy`,
  `groupBy`, visible column ids and the record ids in display order, in one round trip.
  `getRecordsAsync({all})` returns the store's records, to compute expected values from.
- Actions, through the DOM: `clickRowAsync(id, {colId, modifiers})`, `clickHeaderAsync(colId)`,
  `openContextMenuAsync(id, {colId})`, `scrollToRecordAsync(id)`.
- Setup, through the model: `selectViaModelAsync(ids)`.

Row actions scroll a row into view when it is not rendered. Hoist debounces header clicks, so
check the result of one click before the next.

Matchers on the extended `expect` poll the model until they pass or time out, and support `.not`:
`toHaveRecordCount(n)`, `toHaveSelectedIds(ids)` (any order), `toHaveSortBy(sorters)` and
`toHaveGroupBy(colIds)`. A failure prints the expected and the last received value.

`TabContainerHelper`, from `hoist.tabContainer(testId)`:

- Locators: `switcher()`, `switcherTab(tabId)`, `tab(tabId)` (the content), `tabError(tabId)` (the
  error shown in place of failed content), `removeButton(tabId)`.
  `switcherTab()` is the element with the `tab` role, so check `aria-selected` and
  `aria-disabled` on it.
- State, from the model and the DOM: `getStateAsync()` returns the active tab id and, for each
  tab, its id, string title, `disabled`, `excludeFromSwitcher`, render mode and whether its content
  is mounted, in one round trip.
- Actions, through the DOM: `activateAsync(tabId)`, `removeAsync(tabId)`.

A routed container activates a tab once the router moves, so poll for the result of a click.

`FormHelper`, from `hoist.form(testId)`:

- Locators: `field(name)`, `input(name)`, `readonlyDisplay(name)` and `validationMessage(name)`.
  They use the ids Hoist derives from the form's testId, e.g. `${testId}-${name}-input`.
  `select(name)` returns the helper below for a field's `Select`.
- State, from the model: `getStateAsync()` returns the values as JSON, `isValid`, `isDirty`,
  `isValidationPending`, `readonly`, `disabled` and, for each field, the errors and warnings it
  shows, in one round trip.
- Actions, through the DOM: `fillAsync(name, text)` types into a text, text area, number or date
  input and blurs it, which commits the value and shows the field's validation.
- Setup, through the model: `setValuesViaModelAsync(values)`. Values cross as JSON, so set a date
  through its input.

`Form` renders no element, so `root` finds nothing. A sub-form is a `Form` of its own - give it a
testId and drive it with its own `FormHelper`. A field shows its validation only after a blur, a
change or a validate call, and shows only its most severe results, so errors hide warnings.

`SelectHelper`, from `hoist.select(testId)`, drives a react-select based `Select`:

- Locators: `input()`, `menu()`, `option(label)`, `singleValue()`, `multiValues()`,
  `clearButton()`.
- State, from the DOM: `getValueLabelsAsync()`. `Select` registers no model, so read the value
  from the bound model, e.g. with the form matchers.
- Actions: `openAsync()`, `selectAsync(...labels)`, `createAsync(text)`, `removeAsync(label)`
  and `clearAsync()`.

Other inputs need no helper. A `Checkbox` or `SwitchInput` works with Playwright's `check()`,
`uncheck()` and `toBeChecked()` on its testId. A `SegmentedControl` gives each option the sub-id
`-input-${value}`, and a `DateInput` gives its buttons `-input-clear` and `-input-picker`.

Form matchers poll the model like the grid ones: `toHaveFieldValue(name, value)` (`null` for no
value), `toHaveFieldErrors(name, messages)` and `toHaveFieldWarnings(name, messages)`.

For toasts and message dialogs: `hoist.toast(text?)` and `hoist.message(text?)` return locators,
`hoist.dismissToastAsync(text?)` closes a toast, and `hoist.dismissMessageAsync('confirm' |
'cancel')` closes a message.

### Example

```ts
test.describe('standard grid', {tag: ['@behavior', '@grids', '@desktop']}, () => {
    test('a header click sorts', async ({hoist}) => {
        await hoist.openRouteAsync('app', 'default.grids.standard');
        const grid = hoist.grid('standard-grid'),
            records = await grid.getRecordsAsync<{company: string}>(),
            byId = new Map(records.map(it => [it.id, it.data.company])),
            expected = records.map(it => it.data.company).sort((a, b) => a.localeCompare(b));

        await grid.clickHeaderAsync('company');
        await expect(grid).toHaveSortBy('company|asc');
        await expect
            .poll(async () => (await grid.getStateAsync()).displayedIds.map(id => byId.get(id)))
            .toEqual(expected);
        await expect(grid.cellAt(0, 'company')).toHaveText(expected[0]);
    });
});
```

## Dev-server rebuilds

The Rsbuild dev server compiles dynamic imports lazily. The first page that runs an `import()`
asks the server to compile that module, and the server rebuilds. Every open page gets the rebuild
through its hot-update client, in every worker. A page that cannot apply the update reloads
itself. Both can raise errors that the app does not have, for example a 404 for a
`*.hot-update.json` file, `Unexpected token '<'`, or `Cannot read properties of undefined (reading
'call')`. This happens in the first run after a client start. Later runs find the modules
compiled.

The toolkit handles it like this:

- The error monitor records `dev-server` activity in each page: hot-update requests, lazy-compile
  requests, and page loads that no test action asked for. These records never fail a test.
- When a check fails and the page has shown such activity since the toolkit loaded it, the crawl
  waits for the build to finish, loads the app again and repeats the check. It makes at most 3
  attempts. A check that fails with no such activity runs once.
- Errors of a repeated attempt stay in `hoist-records.json`, with a `discarded` reason. The run
  summary lists each repeated check, with its outcome and first error.
- If all attempts fail, the crawl reports the errors with a note that names the dev server. Errors
  after the last check of a test get the same note.

This has one limit. A repeated check starts from a fresh load of the app. A real error that only
shows after the routes visited before it can then pass on the repeat. It does not fail the test,
but the run summary and the records file still show it. So read the "repeated checks" list of a
cold run, and trust a warm run more.

To avoid the rebuilds, start the client with `XH_DEV_LAZY_COMPILATION=false`:
`xh-server start --agent-login --rsbuild-env XH_DEV_LAZY_COMPILATION=false`. A gitignored
`client-app/.env.local` with that line also works. The dev server then compiles every dynamic
import on start.

A production build has no dev server, so none of this applies there.

## Read a failure

A failed check names the app, route and theme. It lists each error with its type, text, URL and
detail. A page error also shows its first app-source stack frame. For example:

```
Route 'default.components.clock' [dark]: 2 unexpected error(s)
  1. [http-error] HTTP 404 GET http://localhost:3000/api/xh/getTimeZoneOffset?... - NotFoundException: ...
     seen on: app=app route=default.components.clock theme=dark
```

Types: `console-error`, `page-error` (uncaught exception or rejection), `request-failed`,
`http-error` (status 400 or more), `exception-dialog`, `error-message` (a rendered Hoist
`ErrorMessage`, for example from an error boundary). A failure to drive the app has its own
message. Examples are a route that lands elsewhere and a page that never settles. Console warnings,
aborted requests and `dev-server` records never fail a test.

A message that says "the dev server rebuilt or reloaded the page" means each attempt of the check
ran during a rebuild. See [Dev-server rebuilds](#dev-server-rebuilds). Run the suite again. If the
errors stay on a run with no rebuild, they come from the app.

Console and page errors that arrive after a route settles are reported on the next route checked,
so the message also names the previous route. Every failure prints the path of the test's
`hoist-records.json`, which holds all records with their full text, including allowed errors and
warnings.

To dig deeper: `pnpm exec playwright show-trace <path from the output>`.

## Add a known issue

Add an entry to `toolbox/knownIssues.ts`. Every entry needs a `reason` that says what is wrong and
where, and a `text` or `url` matcher. A matcher that matches an empty string, such as `''` or
`/.*/`, is rejected. Scope it as narrowly as possible with `app`, `route`, `type` and `theme`.
Never add broad entries such as "all 4xx" or "all console errors on admin".

```ts
{
    reason: 'Toolbox bug: <what is wrong, and the source file>.',
    type: 'page-error',
    app: 'app',
    route: 'default.forms.codeInputs',
    text: 'specific error text'
}
```

The run summary lists entries that never matched on a route the run visited. Remove them once the
issue is fixed. Flag an entry `intermittent: true` when it does not show on every run - a timing
race, an external service, or one build mode. Such entries stay out of that list.
