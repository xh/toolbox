# Changelog

<!--
  New entries go in a fragment in changelog.d/, not in this file - run `pnpm changelog add` from
  client-app/. A release assembles them here. Entry conventions: CLAUDE.md ("Changelog" section).

  Entries are parsed at build time and shown in-app to users. Three rules:

  1. Start bullets and ### headings at column 0. Wrap bullets at 100 characters with a two-space
     indent, and indent sub-bullets two spaces under their parent.
  2. Open with a past-tense verb (Added / Fixed / Removed), name what changed in backticks, and keep
     each bullet to one change. Use highly concise language suitable for relaying to app users.
  3. Plain ASCII punctuation only. Use " - " for in-sentence breaks, never an em dash.
-->

## 16.0-SNAPSHOT - unreleased

## 15.0.3 - 2027-01-01

### Technical

* Tightened CORS access.
  * Thank you to [kta1kri](https://github.com/kta1kri) for the report!

## 15.0.2 - 2026-12-31

### Bug Fixes

* Fixed a login security issue by requiring a verified email address for Auth0 logins. The server
  check first shipped in 15.0.1.
  * Users whose password account has no verified email now see why Toolbox refused the login. They
    should sign in with Google or GitHub.
  * Thank you to [kta1kri](https://github.com/kta1kri) for the report!

## 15.0.0 - 2026-12-21

### New Features

* Added a `Badge` demo page to Components > General. It has a playground for the badge's props,
  its intents and colors, and badges in buttons, tabs, panel titles and lists.
* Added a Custom Group Order option to the Column Chooser demo, to show the new
  `ColLibraryConfig.groupSortFn`.
* Added a FormField Items demo page to Forms, showing hoist-react's new `FormField.rightItems`,
  `rightItemsWidth` and `inputRenderer`, inline and stacked, and set form-wide through
  `fieldDefaults`.
* Added a Grid Export page to the Grids tab. A playground grid of positions, flat or grouped into
  a tree, exports to Excel or CSV with the type, columns and filename set in the rail, and its
  columns show `exportName`, `exportValue`, `excelFormat`, `excelWidth` and `excludeFromExport`.
  One button exports the grid to a single workbook as two sheets with different options, each
  with its own tab color.
* Kept the main menu available at every level of the mobile docs, with a tappable breadcrumb to go
  back up.
* Moved the `SortableList` demo page from Layout > Containers to Components > General.
* Added a `SortableList` demo page to the mobile app, under Components. It shows a bound list with
  add and remove buttons, a scrolling list and a row of tags, with grips sized for touch.
* Added a System > Colors page that shows each color family in Hoist's new `Colors` registry, with
  components in each color and code samples. Toolbox registers its own families to show how an
  app extends the registry.
* Added a `ColorInput` demo page to Forms. The Chip and StatCard demos now take color names, and
  the favicon designer picks colors with `colorInput`.
* Added `MenuButton` examples to the Buttons page.
* Added a Tooltips section to the Buttons example. One tooltip stays open as the pointer moves onto
  it, so users can click its button. The other closes as the pointer leaves its target.
* Added a `Text` demo page to Components > General, showing hoist-react's new `text` and `heading`
  components. It has a playground and examples of each text type, heading levels and truncation.
* Adopted `text` and `heading` across the home widgets, the mobile example sheets and several
  form and grid demos.

### Bug Fixes

* Fixed the mobile menu hiding its Tests group from admins and showing it empty to everyone else.
* Fixed mobile docs panning sideways. Wide tables now scroll on their own.
* Fixed the Hoist Commits widget title showing a 30-day count that did not match the grid.

### Libraries

* @xh/hoist `92.0 → 93.0`
* hoist-core `45.1 → 46.0`
* @xh/hoist-dev-utils `17.0 → 17.1`
* ag-Grid `36.3 → 37.0`
* AG Charts `14.2 → 15.0`
* Grails `8.0 → 8.1`

## 14.0.0 - 2026-12-09

### New Features

* Merged the HBox and VBox examples into one Box tab.
* Added a Category example to the Charts tab for the new declarative `CategoryChartModel`, with
  stacked columns, bars, a pie and a waterfall.
* Added a Chat Kit tab to the desktop app, a tour of `@xh/hoist-chat-kit`, XH's new library of chat
  components for Hoist apps.
  * Each major component has a playground. Scripted conversations run without a server or model.
  * Integration pages show a full `chatWorkspace` and a live Claude chat with tools that act on
    the app.
  * Generative UI pages show built-in and app-defined components, document and shared state, and
    each UI format the kit reads.
  * The OpenUI Lab renders OpenUI Lang programs from a live model or a replay with Hoist
    components as they stream.
* Added the Chat Kit docs to the Docs tab.
* Added a `Chip` demo page to Components > General, showing hoist-react's new compact label. It has
  a playground and a matrix of filled, minimal and outlined styles for each intent and a custom
  color. It also shows sizes, toggle and removable chips, and chips in a toolbar and a grid column.
* Adopted `chip` for the Meet XH widget tags, the Docs search result labels and the `PropertyTable`
  demo rating.
* Added sizes, the loading state and `SplitButton` to the desktop and mobile Buttons demos.
* Added a YTD RoR column to the Cube Grid Aggregators and Performance examples, to show the new
  `EXTERNAL` aggregator with made-up returns for the firm, each fund, trader and fund × trader. Both
  examples now list every aggregator in a shared Columns table.
* Added `LEAF_COUNT`, `AVG` and `EXTERNAL` columns to the Admin Cube test, with `MaxByAggregator`
  and `MinByAggregator` columns and `KeyedUniqueAggregator` fund columns.
* Added a group-by option and price sparklines to the DataView example cards.
* Added a Cube Grid section to the Grids tab, with Views, Aggregators and Performance examples.
  The Performance example streams live updates through a cube grid of up to 500,000 positions.
* Removed the External Sort grid example.
* Added Dialog examples to the desktop Layout tab and the mobile app, for the shared `Dialog`.
* Added Drawer examples to the desktop Layout tab and the mobile app, for Hoist's new `Drawer`.
* Reworked the Forms in Toolbars demo for the new `FormField` toolbar layout.
* Reworked the FormModel demo as a new-hire form, with async validation, computed fields and a
  menu that jumps to each invalid field.
* Added a Grids > Selection example for record selection and Excel-style cell range selection,
  and a Cell Selection option to the Inline Editing example.
* Added a Mode option to the GridFindField demo for its new `cells` mode, which finds and selects
  matching cells like Excel's Find.
* Added a Size option to the input demos, for the new compact, standard and large input sizes.
* Added a Multi-select example to the mobile Select demo.
* Added the `@xh/package-template` docs to the Docs tab, to show how a custom package ships docs
  for the viewer and for AI coding agents.
* Added a `SortableList` demo page to Layout > Containers, showing hoist-react's new
  drag-to-reorder container. It has a playground for the list's options, with the app's own remove
  buttons and add picker, a horizontal list of tags, a scrolling list with auto-scroll, and compact
  rows with an end handle.
* Added compact, toolbar and panel header examples to the StatCard demo, with options for `size` and
  `titleSide`.
* Added a Theme page under System, with sliders that re-tint the whole app. Toolbox colors now
  follow the Hoist theme.
* Added a Time Series example to the Charts tab for the new declarative `TimeSeriesChartModel`,
  with live prices, panes, rebasing and a navigator.
* Added an XY (Scatter) example to the Charts tab for the new declarative `XYChartModel`, with
  scatter, bubble and date-axis views.

### Bug Fixes

* Fixed the `daysBack` and `returnAllGroups` parameters of the portfolio API endpoints.

### Technical

* Added `LlmService` to relay the Anthropic Messages API for the live Chat Kit demos. Access needs
  the `ACCESS_LLM_FEATURES` role. Configure it with the `llmApiKey` and `llmConfig` configs.
* Kept the weather and news API keys out of request URLs in errors and traces.
* Moved Toolbox off Blueprint, which hoist-react no longer includes. Toolbox now uses Hoist's own
  dialogs, tooltips, menus and popovers.
* Moved the mobile Manage widgets sheet from react-beautiful-dnd to dnd-kit, as hoist-react
  removed `kit/react-beautiful-dnd`.
* Moved local framework development to the `xh-server` and `xh-checkouts` tools from
  hoist-dev-utils. Removed `startWithHoist`, `testWithHoist` and `runHoistInline`.

### Libraries

* @xh/hoist `91.0 → 92.0`
* @xh/hoist-chat-kit `3.0 → 4.0`
* @xh/hoist-dev-utils `16.5 → 17.0`
* hoist-core `45.0 → 45.1`
* @xh/package-template `4.0 → 6.0`
* @openuidev/lang-core `1.2` - new
* zod `4.6` - new

## 13.0.0 - 2026-11-20

### New Features

* Added a `PropertyTable` demo page to Components > General, showing hoist-react's new display-only
  list of labeled values, with a playground, columns that fit the width, labels on the left or on
  top, label and value alignment, the compact size, dividers, intents and long text.
* Added a `Callout` demo page to Components > General, showing hoist-react's new note set off within
  content, with a playground that sets the container width, each intent with and without a title,
  standard and compact sizes, custom and hidden icons, callouts in a form, a detail panel and above
  a grid, a markdown body and long-URL wrapping.
* Added a `ProgressBar` demo page to Components > General, showing hoist-react's new bar for a value
  against a maximum, with a playground, shares of a total from the sample portfolio, intents, a
  target marker, the indeterminate state and odd data.
* Added a `Separator` demo page to Components > General, showing hoist-react's new rule between
  content, horizontal and vertical, with a label at the start, the center or the end.
* Added a `Sparkline` demo page to Components > General, showing hoist-react's new inline trend
  chart, with a playground, its three types, colors, markers, bars, sizing, and its use in a
  `StatCard` and in a grid column over the sample price history.
* Added a `ViewManager` demo page to Components > General, with a playground for its menu button -
  including hoist-react's new `buttonTextMode` - and for the `ViewManagerModel` configs it is built
  with, saving layouts of a small dashboard. View sharing is off, so visitors cannot publish layouts
  to each other.
* Switched the 30-day close column in the Portfolio example's Orders grid from the AG Grid sparkline
  to Hoist's `Sparkline`, with a tooltip showing the dates covered, the first and last close and the
  change.
* Added Day P&L, Long, Short, Cost Basis and Commission columns to the desktop and mobile tree grid
  demos and the Portfolio example, rolled up on the server from the existing portfolio data. The
  tree column is now pinned left on mobile and in Portfolio.
* Added a Header Intent picker to the Panel playground in Layout > Panels, showing hoist-react's new
  `Panel.headerIntent`, with Collapsible and Modal Support options to show the collapse and modal
  buttons and the vertical collapsed header.
* Added a Fill Order option to the `PropertyTable` demo, showing hoist-react's new `fillOrder` prop,
  with a two-column example filled down columns.
* Added an In a Toolbar section and an Intent option to the `Slider` demo, showing hoist-react's new
  `SliderProps.intent`.
* Moved the `PdfViewer` demo's live viewer state into a `StatCardStrip` below the PDF, with a new
  Find card.

### Technical

* Changed the desktop and mobile docs viewers to read docs straight from `@xh/hoist-docs` in the
  browser, for the Hoist versions Toolbox runs, exported by `pnpm docs` at build time. Search now
  uses the same ranking as the MCP tools and opens each result at its best-matching section.
* Removed the server-side `DocsService` and `DocsController`, including the GitHub download of docs
  at startup.
* Made the docs viewers degrade gently when the docs cannot be loaded - they show a message with a
  retry, and the rest of Toolbox is unaffected.
* Removed the bundled hoist-react and hoist-core MCP servers and the `installHoistCoreTools` Gradle
  task - agents now use the `hoist-docs` MCP server.
* Migrated app CSS variable overrides and reads to hoist-react v91's CSS variables - `--xh-`
  prefixed names in place of the removed unprefixed hooks, renamed variables, and sizes with units.
* Migrated element specs from the legacy `item` / `items` keys to the standard React `children` key,
  using hoist-react's v91 codemod.
* Set `method: 'POST'` on the fetches that change server state - the WebSocket test's subscribe and
  unsubscribe and the file manager's delete - since hoist-react v91 sends a request with `params`
  and no `method` as a GET.

### Libraries

* @xh/hoist `90.1 → 91.0`
* @xh/hoist-dev-utils `16.2 → 16.5`
* hoist-core `44.1 → 45.0`
* ag-grid `36.2 → 36.3`
* Gradle `9.8 → 9.9`

## 12.1.0 - 2026-11-13

### New Features

* Added a `CubeGrid` demo page to the Grids tab, showing hoist-react's new pivoting `CubeGrid`
  component spreading measures across pivot dimensions, with tabbed Main and Pivoting options for
  summaries, collapsing, measure ordering and `showRootGroup`.
* Added a `PdfViewer` demo page to Components > General, showing hoist-react's new pdf.js-based
  document viewer with its toolbar options and model state.
* Added a `StatCard` demo page to Components > General, showing hoist-react's new `StatCard` and
  `StatCardStrip` components with a live playground for every prop, plus examples of wrapping,
  sizes, intents, accents, clickable cards and CSS variable styling.

### Technical

* Moved formatted number and date columns across the shared column definitions, grid examples and
  admin tests to hoist-react's new `Column.textRenderer` for plain-text cells.
* Added Cube pivoting and `CubeGrid` test pages and benchmarks to Admin > Tests, plus a Grid
  Formatter Parity test and an expanded Grid Scrolling benchmark comparing a Hoist `Grid` with a
  bare `AgGridReact`.
* Pinned `@rspack/core` to `2.3.0` via a pnpm override - Rspack 2.3.2's minifier breaks classes that
  reference themselves in static initializers when `keep_classnames` is set (as hoist-dev-utils
  does), crashing production builds on load. Apps on hoist-dev-utils should apply the same override
  until a fixed Rspack ships - see xh/hoist-dev-utils#85.

### Libraries

* @xh/hoist `90.0 → 90.1`
* hoist-core `44.0 → 44.1`
* pdfjs-dist `6.5`

## 12.0.0 - 2026-11-02

### New Features

* Added demos for hoist-react's new `Column.formatter`. A Cell Formatting option on the Standard
  grid switches its trade columns between formatters and renderers. The Number Formats page names
  the formatter to use in a grid column.
* Added `StoreFilterField` and `GridFindField` to the desktop `ZoneGrid` demo, and bound the mobile
  demo's filter to its `ZoneGridModel`. Both search the fields mapped to the grid's zones, using
  hoist-react's new ZoneGrid support.
* Added an `IconPicker` demo page to Forms + Inputs, including Toolbox's own custom icons alongside
  Hoist's built-in set.
* Updated the desktop and mobile Icons galleries to browse hoist-react's new icon catalog - search
  now matches aliases and keywords, and custom icons are flagged.
* Updated Toolbox's custom icons (GitHub, React, Markdown, feedback faces, weather glyphs) to
  register via hoist-react's new `Icon.register()`.
* Reorganized the desktop tabs - a new Components tab gathers General components, Charts, and
  Choosers & Pickers, and the Other tab is now System, grouped into Concepts, Dialogs & Alerts, and
  Formatting. Tab URLs changed to match (e.g. `/app/charts/line` is now `/app/components/line`).
* Added a Grid Helpers group to the Grids tab, with new `FilterChooser`, `GroupingChooser`,
  `StoreFilterField`, and `GridFindField` demo pages, each driving a live trades grid.
* Renamed the App Notifications demo to Updates & Idle and App Banners to Banners, and removed the
  Forms > Other Controls overview page - its controls now live under Components > Choosers &
  Pickers.
* Added Favicon Designer example app - a client-only tool that builds a Hoist app's favicon set from
  any Font Awesome Pro glyph, with custom colors, backdrop shapes and padding, live browser-tab and
  home-screen previews, shareable design URLs, and a one-click zip of `favicon.svg` plus the PNGs
  `configureRsbuild()` picks up.
* Added sample widgets in nested groups to the `DashCanvas` and `DashContainer` demos, to show a
  slash-delimited `groupName` nesting the add view menus and the `DashCanvasWidgetChooser`.
* Added a `RadioCardInput` demo page to Forms + Inputs, and an App Options demo page.
* Updated the desktop `NumberInput` playground and mobile inputs page to demo
  `displayWithCommas: 'always'`.
* Updated demos for hoist-react v90 - the Format Numbers page now describes `Intl.NumberFormat`, the
  `DateInput` AM/PM example is replaced ahead of the removal of `timePickerProps`, and the Admin
  Panel Sizing test includes an untitled collapsible panel.

### Bug Fixes

* Fixed the doc viewer giving the third and later repeats of an H2 heading the same section id,
  which sent deep links to the wrong section.
* Fixed the GitHub `Commit` type, which named the server's `changedFiles` field `changeFiles`.
* Fixed the error page rendering every status message - nginx served pre-compressed copies that
  bypassed SSI.
* Fixed the mobile Form page field set styles, which targeted classes `FormFieldSet` never renders.
* Fixed a database with no GitHub access token logging 401 errors and failing the GitHub monitor -
  the integration is now treated as disabled and the monitor reports INACTIVE.

### Technical

* Admin > Tests > Grid Scrolling now compares a Hoist `Grid` with a bare `AgGridReact` under
  measured, stepped scrolls, reporting total and worst-step times. Its options cover column
  virtualization and cell formatting (plain text, formatters or renderers), the two settings that
  most affect scroll cost.
* Added Admin > Tests > Grid Formatter Parity, which checks that `Column.textRenderer` and
  `renderer` cells display the same.
* Moved every formatted number and date column in the examples and admin tests to
  `Column.textRenderer`, except the two Grid test columns that keep a tooltip and the Grid Scrolling
  and Formatter Parity pages that compare both forms on purpose.
* Enabled Gradle dependency locking - after changing a dependency, run
  `./gradlew dependencies --write-locks -PrunHoistInline=false` and commit the lockfiles.
* Updated `User` to hash passwords with hoist-core's `HoistPasswordEncryptor`, a drop-in replacement
  for jasypt's `BasicPasswordEncryptor` removed in hoist-core v44.
* Upgraded to Grails 8 and the Gradle 9 wrapper.
* Moved to Java 25 for builds, CI and the deployed Tomcat 11 container
  (`xhio/xh-tomcat:next-tc11-jdk25`). Grails 8 requires Java 21+ and Tomcat 11.
* Reworked the `hoistCoreCli` configuration to resolve the active hoist-core version via
  `withDependencies`, deferring it to task execution. Resolving `runtimeClasspath` at configuration
  time under the Grails/Spring Boot plugin locks `developmentOnly` before its `afterEvaluate` hook
  can populate it.
* Added Vitest unit tests for app models and services, run against hoist-react's fake hoist-core via
  `@xh/hoist/test-support` and the `configureVitest()` preset from hoist-dev-utils. Specs sit beside
  their source as `*.spec.ts`, and CI, snapshot and release builds now run `pnpm test`.
* Added Spock unit tests for server code via hoist-core's new `hoist-core-test` library, run with
  `./gradlew test`.
* Passed the auth context to the OAuth client's `initAsync()`, so the `xh.client.auth` span records
  the auth method.
* Moved type checking to TypeScript 7, the native port of the TypeScript compiler, in step with
  `@xh/hoist` 89 - type checks now run much faster.
* Added a `clusterMemberCount` status monitor that fails when an instance sees fewer cluster members
  than expected - catching tasks that are down or have failed to join the cluster.
* Updated the Custom Package demo to `@xh/package-template` 4.0, now written in TypeScript for Hoist
  88 and React 19. Its panel adds a click counter backed by a TC39-decorated model from the package.

### Libraries

* @xh/hoist `88.0 → 90.0`
* @xh/hoist-dev-utils `16.0 → 16.2`
* hoist-core `42.0 → 44.0`
* typescript `5.9 → 7.0`
* @xh/package-template `3.0 → 4.0`
* Grails `7.2 → 8.0`
* Gradle `8.14 → 9.8`
* Java `21 → 25`

## 11.0.0 - 2026-09-29

### New Features

* Improved the organization of the desktop app's tabs, using hoist-react's new `TabConfig.group`
  headers to break up longer tab rails, and added a `Tab Groups` example to the Tabs page.
* Added a list of all top-level modules to the app menu, providing a second way to navigate
  alongside the tab bar, with a star toggle on each item to add or remove that module from the
  `DynamicTabSwitcher` favorites.
* Updated the `SampleGrid` Volume column to demo hoist-react's new `Column.cellFlag` and a custom
  tooltip that explains the flag, replacing a hand-rolled cell class and the custom SCSS that styled
  it.
* Updated the Column Groups grid example to demo hoist-react's new `groupShowMode` and `collapsed`
  configs for collapsible column groups, replacing raw `agOptions.columnGroupShow` passthroughs.
* Added the Column Groups grid as a widget in the ViewManager test dashboards, exercising column
  group expand/collapse state through `DashCanvas` and `DashContainer` persistence.
* Upgraded AG Grid to `36.x`, tracking hoist-react's AG Grid 36 upgrade.
* Added demos for hoist-react's new `Banner` component and `Panel.banner` prop, and split the
  desktop Popups demo into separate Messages, Toast and Banners pages, each with a playground and
  variants.
* Added a Routing example tab and routed the `TabContainer` example, demonstrating tabs that own
  their own route params.
* Added a SQL autocomplete example to the `CodeInput` demo, using the new `CodeInput.extensions`
  prop.
* Added `MenuHeading` demos and replaced hand-rolled menu buttons throughout the app with
  `MenuButton`.
* Added an Admin Console test page for sending email via Hoist's email service.

### Bug Fixes

* Fixed the Admin Console Roles tab reporting "No enabled directory service in this application" for
  every assigned directory group, and returning no results from its group search. Toolbox's mock
  directory now backs those lookups via a new `MockDirectoryService`, alongside the group membership
  resolution it already provided.
* Fixed the Contact example's `contactAppState` preference defaulting to an empty list rather than
  an empty object.
* Fixed defects in the Panels demos, including the Intro panel's context-menu Lookup always
  resolving the same word.

### Technical

* Removed client-side `manageGlobal` settings from the app's `ViewManagerModel` configs - hoist-core
  42 now determines who may manage global views via the `xhJsonBlobConfig.globalWriteRoles` soft
  config, and hoist-react 88 picks that up automatically.
* Migrated to TC39 Stage 3 modern decorators, in step with `@xh/hoist` 88 - `@observable` /
  `@bindable` fields now take the `accessor` keyword, `@observable.ref` / `@bindable.ref` are now
  `@observableRef` / `@bindableRef`, `comparer.structural` is now `compareStructural`, and
  `makeObservable(this)` is gone.
* Switched the client build from webpack to Rsbuild (Rspack + SWC) via `@xh/hoist-dev-utils` 16 -
  builds are faster and use far less memory, and build-time options now arrive as `XH_*` environment
  variables instead of `--env` flags.
* Converted all type-only imports to `import type` and added
  `@typescript-eslint/consistent-type-imports` to prevent regressions - guarantees type-only imports
  are erased at build time, eliminating 6 of the app's 10 runtime import cycles.
* Removed all `index.ts` re-export barrels from app source and added lint guards against their
  reintroduction - imports now reference their defining modules directly, so loading one module no
  longer pulls in unrelated siblings.
* Removed the legacy AG Grid theme setup, now that Hoist grids use AG Grid's Theming API.

### Libraries

* @xh/hoist `87.3 → 88.0`
* @xh/hoist-dev-utils `15.0 → 16.0`
* hoist-core `41.0 → 42.0`
* ag-charts-community `13.3 → 14.2`
* ag-grid-community `35.3 → 36.2`
* ag-grid-enterprise `35.3 → 36.2`
* ag-grid-react `35.3 → 36.2`
* moment `2.30 → 2.31`
* React `19.2 → 19.3`

## 10.0.1 - 2026-09-10

### Libraries

* @xh/hoist `87.2 → 87.3`

## 10.0.0 - 2026-09-09

### New Features

* Reorganized the Hoist Inputs demos into an index page plus one page per input, each with a
  playground and preconfigured variants.
* Rebuilt many other component demos on the same shared harness, each gaining a playground with a
  live code snippet.
* Added a demo page for Hoist's new `DateRangePicker` component.
* Added a demo for Hoist's new `IntentInput` component within the Hoist Inputs section.

### Bug Fixes

* Fixed demo pages crushing their content in a narrow window - the demo region now holds a minimum
  width and scrolls horizontally instead.

### Technical

* Updated the `SegmentedControl` examples to track the hoist-react component tune-up.
* Improved the custom `groupSortFn` examples on the `SampleGrid` and `ZoneGrid` demos.
* Named the Portfolio example's models via hoist-react's new `HoistBase.xhName`.
* Updated client-app package management to pnpm v12 - run `corepack enable pnpm` if your pinned
  version is out of date.
* Documented the MySQL LTS requirement for local development.

### Libraries

* @xh/hoist `87.1 → 87.2`

## 9.5.0 - 2026-08-28

### Bug Fixes

* Fixed the docs viewer silently dropping the hoist-react source on SNAPSHOT builds, where the
  `@xh/hoist` dependency spec is an npm dist-tag rather than a released version.

### Technical

* Switched the nginx image to the `xh-nginx:next-brotli` variant.
* Enabled source maps on deployed builds.

### Libraries

* @xh/hoist `87.0 → 87.1`
* @xh/hoist-dev-utils `14.0 → 15.0`

## 9.4.0 - 2026-08-25

### Technical

* Migrated client-app package management from yarn classic to pnpm, with the version pinned via
  `packageManager`. Run `corepack enable pnpm` once before your next install.
* Added a Tests section to the mobile app, gated on `HOIST_ADMIN_READER`, so test harnesses no
  longer live in the demo pages.
* Added async `Select` performance tester, reproducing the O(n²) option merge fixed in hoist-react
  #4589. Options are served by a new `SelectTestController`; each tester reports the main-thread
  block per query.
* Overhauled the admin Grid test panel into a fuller Store performance harness. Test data is now
  generated on the server and loaded via streaming NDJSON or conventional JSON, options cover the
  Store's memory-related configs (`useRawAsData`, `freezeData`, `retainRaw`, `reuseRecords`) along
  with string interning and server-generated field values, parameter sets can be saved as named
  `ViewManager` configs, and a repeatable benchmark dialog measures heap and load-time costs across
  runs. The panel itself was redesigned around the same documented options sidebar used by the
  desktop example apps.

### Libraries

* @xh/hoist `86.3.0 → 87.0.0`
* @xh/hoist-dev-utils `13.x → 14.x`
* hoist-core `40.2.0 → 41.0.0`
* React `18.2 → 19.2`

## 9.3.0 - 2026-07-10

### Technical

* Added Select `generateOptionFn` examples to the desktop Select test panel and the mobile Forms
  page, demonstrating dynamic creation of options from free-typed user input.
* Adopted hoist-react's new built-in `FilterChooser` `popover` prop in the Portfolio orders grid,
  replacing the now-deprecated `PopoverFilterChooser` wrapper.
* Bumped Grails and the Gradle wrapper to their latest patch releases.

### Bug Fixes

* Restored the local-development guard on `SlackAlertService` so a developer's local instance never
  posts monitor, client-error, or feedback alerts to the live Slack channel.

### Libraries

* @xh/hoist `86.2.0 → 86.3.0`
* hoist-core `40.1.0 → 40.2.0`

## 9.2.1 - 2026-06-25

### Bug Fixes

* Fixed broken JSON/code syntax highlighting caused by a duplicate `@codemirror/language` version in
  the client lockfile; de-duplicated `yarn.lock` so a single CodeMirror language package resolves.

## 9.2.0 - 2026-06-25

### Technical

* Adopted hoist-react's new `JsonInput` `autoFormat` prop in the column-filter test panels, dropping
  manual `JSON.stringify` pre-indentation now that readonly inputs format their content for display
  automatically.
* Demoed hoist-react's windowed `Select` / `SelectEditor` menu auto-sizing: the Forms > Select
  "Large list (windowed)" example now uses varied-length labels, and the Grids > Inline Editing
  `category` editor uses a windowed dropdown in a narrow cell so the menu visibly grows to fit its
  widest option.
* Wired up the Other > Format Numbers demo to exercise `fmtQuantity`'s new `lossless` option (with
  `useMillions` / `useBillions` switches) and `fmtNumber`'s `null` full-precision handling, with
  sample values that show the lossless cutoff collapsing to m/b units only when no precision is
  lost.
* Removed Toolbox's bespoke vertical sub-tab switcher styling now that hoist-react provides the
  rounded-pill treatment by default, retaining only the app-specific fixed rail width.

### Libraries

* @xh/hoist `86.1.0 → 86.2.0`

## 9.1.1 - 2026-06-24

### Bug Fixes

* Fixed the mobile App Menu button to always render as the user's profile pic, so it no longer
  appears as a second hamburger alongside the nav-blade button when the (desktop-only) "profile pic
  menu" preference is off.

## 9.1.0 - 2026-06-24

### New Features

* Promoted the mobile documentation viewer to a top-level Docs section: a library-chooser landing
  (hoist-react and hoist-core as cards plus recently-viewed shortcuts), iOS-style push drill-down
  through categories and documents, and a search screen with recent searches and library-grouped,
  highlighted results - all routing into the existing single-doc reader.

### Technical

* Extended Toolbox's use of hoist-core's `TypedConfigMap` typed soft-config pattern, for more
  accurate typing and validation of map-style JSON soft configs with known keys.

### Libraries

* @xh/hoist `86.1.0`
* hoist-core `40.1.0`

## 9.0.0 - 2026-06-22

### New Features

* Carried the desktop redesign to the mobile (phone) client, fronted by a new left navigation
  blade - a drawer grouping the example catalog into expandable categories with theme and settings
  docked in its footer.
* Gave every mobile example a consistent screen pattern: the demo stays full-bleed while a pull-up
  sheet surfaces Info, Options, and Resources.
* Replaced the static mobile home page with a personalizable widget dashboard of collapsible cards
  (Welcome, Start Here, Hoist Releases, Recent Commits, Meet XH, Enjoying Hoist?) mirroring desktop,
  with a "Manage widgets" sheet to toggle and drag-reorder widgets.
* Expanded the mobile example library: new Inputs, Select, Badge, Mask, and Tabs screens, a
  filterable tap-to-copy Icons gallery, Forms recast as a validated candidate-intake form, and
  expanded runtime display options across examples.
* Added an in-app documentation reader to the mobile client - tapping a "Docs" resource link opens
  that doc inside Toolbox with rendered markdown, an "On this page" section jump, tap-to-copy code
  blocks, and in-content doc-to-doc links; its platform-neutral core code is shared by both clients.
* Added Slack as a second channel for home-page user feedback: feedback now posts a Block Kit
  message to a configurable Slack channel alongside the existing email notification, demonstrating
  an outbound Slack integration via the Slack Web API.
* Improved the formatting on pre-existing Slack alerts for client error and status monitor
  reporting.

### Technical

* The feedback widget now coalesces each interaction (sentiment click plus optional comment) into a
  single activity-tracking entry on the client, using a typing-reset inactivity timer plus a
  page-teardown flush that reacts to `XH.pageState` and relies on `TrackService`'s keepalive flush -
  eliminating duplicate feedback emails/Slack posts and capturing reliably on unload.
* Typed the `slackAlertConfig` soft config with hoist-core's `TypedConfigMap`, adding
  per-notification-type enable flags.
* Instrumented `SlackAlertService`'s send path with a Hoist `ObservedRun` counter
  (`toolbox.slack.messagesSent`, tagged by message type and an automatic success/failure outcome),
  demonstrating the framework's OTEL metrics builder alongside its tracing.

### Libraries

* @xh/hoist `86.0 → 87.0`


## 8.5.0 - 2026-06-12

### New Features

* Redesigned the desktop app home page as a modern `DashCanvas` dashboard - featuring an updated
  welcome, a Start Here launchpad for first-time visitors, an auto-updating feed of hoist-react and
  hoist-core GitHub releases, a refreshed commit-activity grid with live stats floated into its
  title, a Team Spotlight introducing XH's engineers via the Contact app's data, live version info,
  and a lightweight "Enjoying Hoist?" feedback widget built on Hoist's activity tracking.
* Redesigned the desktop component-demo `Wrapper`: a collapsible left info rail now unifies each
  tab's title, intro text, and reference links (replacing the full-width description band and the
  docked links panel), and redundant breadcrumb titles were removed from the demo panels.
* Consolidated each example's scattered display-option controls into the Wrapper rail's new Options
  section via shared `wrapperOption` / `wrapperAction` helpers, with on-hover disclosure of the
  underlying Hoist API (e.g. `GridConfig.stripeRows`) each option maps to.
* Polished nearly every desktop example tab - layout, copy, icons, controls, and assorted bug
  fixes - to more clearly showcase idiomatic Hoist usage for developers and prospective clients
  evaluating the framework.
* Replaced the dated mobile-tab screenshots with a theme-aware CSS device frame, and refreshed the
  DashCanvas / DashContainer examples with a live random-walk Chart widget and a stateful
  `SegmentedControl` Options widget.
* Added an IBM Plex Sans font preference to the desktop app, selectable alongside the theme via new
  macOS-style card pickers in the Options dialog.
* Overhauled the News example with cleaner card image handling, a master-detail reading pane, and a
  refreshed set of working NewsAPI sources.

### Technical

* Extended the server-side `GitHubService` to fetch published GitHub releases alongside commits via
  the GraphQL API, cached and replicated cluster-wide and pushed to clients over WebSockets (using
  the existing `gitHubRepos` config).
* Removed the long-stale Hoist Roadmap widget, its admin console editor, and backing
  `Phase`/`Project` domain classes - the auto-updating Releases and Commits feeds now tell that
  story without manual curation.
* Downgraded toolbox build toolchain back to JDK 21 - JDK 25 is not currently usable out of the box
  (Gradle 8.x caps its compatible JVM at version 24) and requires advanced setup not recommended for
  most production apps.
* Added a `majorJavaVersion` property to `gradle.properties` to centralize JVM version control, this
  is a good pattern to have in client apps.

### Libraries

* @xh/hoist `85.0 → 86.0`
* @xh/hoist-dev-utils `12.2 → 13.0` - breaking: `.md` imports now resolve to raw text content (was a
  URL to fetch).
* hoist-core `39.0 → 41.0`
* ag-Grid `34.2 → 35.3`

## 8.4.0 - 2026-04-30

### Libraries

* hoist-core 39.0.0
* @xh/hoist 85.0.0

## 8.3.3 - 2026-04-20

### Technical

* Upgraded build toolchain to JDK 25. Toolbox now uses JDK 25 for local development and CI.
* Fixed bug in buildRelease workflow - client appVersion was not being set to release version.


### Libraries

* Grails 7.1.0
* MySQL Connector/J 8.4.0

## 8.3.2 - 2026-04-20

### Libraries

* @xh/hoist 84.0.1

## 8.3.1 - 2026-04-16

### Bug Fixes

* Fix `ArrayIndexOutOfBoundsException` in portfolio push updates

### Libraries

* hoist-core 38.0.0
* @xh/hoist 84.0.0

## 8.3.0 - 2026-04-08

### New Features

* Added hoist-core documentation to the Docs tab alongside existing hoist-react docs. The viewer now
  shows both frameworks in a two-level tree (source > category > doc) with source badges in search
  results.
* Moved Docs content to a server-side API (`DocsService`) that dynamically resolves content from
  either a local sibling repo checkout or a GitHub tarball, replacing the previous webpack static
  asset approach.

### Technical

* Updated FileManager example to use hoist-react's new `downloadBlob` utility, removing the
  `downloadjs` dependency.
* Deferred portfolio data generation to run async after startup and optimized
  `HistoricalPriceGenerationService`, reducing total generation time from ~11s to ~3s. Added timing
  logs and expanded `PortfolioService` admin stats.
* Migrated CI/CD from TeamCity to GitHub Actions. New workflows handle CI validation, snapshot
  builds, release builds, and deployment to AWS ECS. Snapshot images are built and deployed
  automatically on pushes to `develop` and on upstream hoist-core/hoist-react snapshot publishes.
  Release builds are manually triggered with strict semver validation. See
  `docs/build-and-deploy.md` for details.
* Added some null values to city and profit_loss in TradeService data feed, to ensure grid fields
  display the "[blank]" value.

### Libraries

* hoist-core 37.0.2
* @xh/hoist 83.1.0

## 8.2.2 - 2026-03-02

### Libraries

* @xh/hoist 82.0.3

## 8.2.1 - 2026-02-28

### New Features

* Added a built-in Docs tab - an integrated viewer for all hoist-react documentation, rendered
  directly within the Toolbox app. Features a navigable tree sidebar, full-text search across all
  docs with ranked results, inter-document link navigation, and deep-linking via route parameters
  (e.g. `/app/docs/core`).
* Added Forms > Picker example sub-tab - demos the new `Picker` component with single/multi-select
  modes, custom renderers, badge counts, intent variants, and compact toolbar usage.
* Added Forms > Select example sub-tab - a dedicated 3-column showcase of the `Select` component
  covering single/multi-select, async queries, creatable entries, grouped options, custom renderers,
  windowed rendering, and appearance/behavior options.
* Updated `DashCanvas` example to demo the new `DashCanvasWidgetChooser` component.
* Added Other > Markdown example tab - demos the `markdown` component with a live editor, GFM
  support, and a toggleable custom CSS class showcasing opt-in styling for rendered markdown
  content.

### Technical

* Converted `.tsx` example/demo files to `.ts`, replacing JSX with hoist element factory functions.
  Aligns all examples with the project's established "no JSX" convention.

### Libraries

* hoist-core 36.3.1
* @xh/hoist 82.0.1

## 8.1.0 - 2026-02-12

### New Features

* Added Weather Dashboard example app - a full-stack weather dashboard backed by the OpenWeatherMap
  API, featuring a `DashCanvas` layout with multiple chart types and a grid summary view.
  Server-side caching via Hoist `Cache`, city persistence via `@persist`, and `ViewManager` support
  for saved layouts. This example was coded entirely by AI (Claude) without any human-written
  application code.
* Added Layout > Card example page showcasing the new `Card` component with titles, icons,
  intent-based styling, and collapsibility.
* Updated Forms example to demonstrate `formFieldSet` for visually grouping related form fields.
* Updated `LeftRightChooser` example to demo new `matchMode` filter options (`start`, `startWord`,
  `any`).

### Libraries

* @xh/hoist 81.0.2

## 8.0.0 - 2026-02-03

### New Features

* Added app option to use new `AppMenuButton.renderWithUserProfile` option. Toolbox includes a
  customized renderer to display your user profile image when enabled.

### Libraries

* hoist-core 36.1.0
* @xh/hoist 80.0.1

## 7.0.0 - 2025-11-21

### Libraries

* hoist-core 34.0.0
* @xh/hoist 78.0.0

### Technical

* Removed extraneous News example status monitors. Several monitors were all calling into the same
  lazily-populated cached value at the same time, causing a small storm of requests that could
  result in rate-limiting from the news API and regular monitor failures.

## 6.6.0 - 2025-10-22

### Libraries

* hoist-core 33.0.0
* @xh/hoist 76.2.0

## 6.5.1 - 2025-08-15

### Technical

* Updated desktop and admin `AppModel` to utilize updates to `TabModel` API for in-place `childTabs`
  definition, enabling full tab trees to be declared in one file and removing redundant nested tab
  boilerplate.

## 6.5.0 - 2025-08-08

### Libraries

* hoist-core 31.1.0
* @xh/hoist 75.0.0

## 6.4.0 - 2025-07-07

### New Features

* Added example usages of newly customizable chart context menus.

### Libraries

* hoist-core 31.0.3
* @xh/hoist 74.1.2

## 6.3.0 - 2025-05-21

### Libraries

* hoist-core 31.0.1
* @xh/hoist 73.0.1
* typescript 5.8

## 6.2.0 - 2025-04-08

### New Features

* Enabled support for testing OAuth flows against Azure / Entra ID, in addition to Auth0. To support
  switching, the prior `useOauth` instance config has been replaced with a new `oauthProvider`
  config - aka `APP_TOOLBOX_OAUTH_PROVIDER` in your `.env` file for local development.

### Libraries

* hoist-core 29.1.0
* @xh/hoist 72.3.0

## 6.1.0 - 2025-02-14

### Libraries

* hoist-core 28.1.0
* @xh/hoist 72.1.0

## 6.0.0 - 2025-01-08

### New Features

* Added the new Hoist `ViewManager` component to the Portfolio example, as well as an in-depth test
  page hosted within the Admin Console.
* Refactored and updated the Portfolio example for clarity and to better demonstrate potential
  usages of saved layouts via `ViewManager`.

### Libraries

* hoist-core 27.0.0
* @xh/hoist 71.0.0
* @xh/hoist-dev-utils 10.0.0

## 5.3.0 - 2024-10-17

### Libraries

* hoist-core 24.0.0
* @xh/hoist 69.0.0

## 5.2.0 - 2024-09-27

### New Features

* Enabled new Correlation ID tracking support in Hoist.

### Bug Fixes

* Fixed `InputsPanel` "Set Focus" popover.

### Libraries

* hoist-core 23.0.0
* @xh/hoist 68.1.0

## 5.1.0 - 2024-06-21

### Libraries

* hoist-core 20.1.0

## 5.0.2 - 2024-06-20

### Libraries

* hoist-core 20.0.2
* @xh/hoist 64.0.5

## 5.0.1 - 2024-05-19

### Libraries

* @xh/hoist 64.0.1

## 5.0.0 - 2024-05-17

### New Features

* Support for new `mockDirectoryGroups` config - see `RoleService` for details.

### Libraries

* hoist-core 20.0 (multi-instance)
* @xh/hoist 64.0
* @ag-grid 31.2

## 4.0.0 - 2024-04-04

### New Features

* Simplified bootstrapping process to always use `Auth0` with `bootstrapAdminUser` for initial
  login.
* Added alternate option for setting `useOAuth:false` in instanceConfig to disable OAuth login and
  fallback to form-based approach (useful for local on-device testing).

### Libraries

* hoist-core 19.0.0
* @xh/hoist 63.0.0
* @xh/hoist-dev-utils 8.1.0

## 3.6.0 - 2024-01-19

### Libraries

* hoist-core 18.1.0
* @xh/hoist 60.1.0

## 3.5.0 - 2024-01-12

### New Features

* Migrate to built-in role management.

### Libraries

* hoist-core 18.0.0
* @xh/hoist 60.0.0

## 3.4.0 - 2023-11-09

### New Features

* Added `ZoneGrid` demos for desktop and mobile.
* Enhanced Layout > DockContainer page to showcase new `DockViewModel.onClose` hook
* Enhanced Column Groups Grid example to showcase `ColumnGroup.showLeftRightBorders` functionality.
* Updated Timestamp tab to expose all `RelativeTimestamp` options.

### Libraries

* hoist-core 18.0.0
* @xh/hoist 60.0.0

## 3.3.0 - 2023-09-20

### Libraries

* hoist-core 17.3.0
* @xh/hoist 59.1.0

## 3.2.1 - 2023-07-14

### Libraries

* hoist-core 16.4.1
* @xh/hoist 58.0.1

## 3.2.0 - 2023-07-07

### New Features

* Enhance Other > Number Formats page to showcase expanded `NumberFormatOptions.colorSpec`
  functionality

### Libraries

* hoist-core 16.4.0
* @xh/hoist 58.0.0

## 3.0.3 - 2023-06-20

### Libraries

* hoist-core 16.3.0
* @xh/hoist 57.0.0
* @xh/hoist-dev-utils 6.3.0

## 3.0.2 - 2023-06-01

### Libraries

* @xh/hoist 56.6.0
* @xh/hoist-dev-utils 6.2.0

## 3.0.1 - 2023-05-26

### New Features

* Added support for running Toolbox with an in-memory H2 DB, with all needed configs and preferences
  pre-loaded - useful for quickly checking out the project without creating a database. See the
  "instance config file" section in README.md for setup.

### Libraries

* hoist-core 16.2.0
* @xh/hoist 56.5.0

## 3.0.0 - 2022-12-31

### New Features

* Toolbox has been completely rewritten in TypeScript.
* New application permission role: `HOIST_ADMIN_READER`.
* All Hoist Framework Admin tabs are now readable (read only) by users who have this new role:
  `HOIST_ADMIN_READER`.
* `CustomLogSupportConverter` added as an example of an alternative log output format. Applied to
  Monitor log file.

### Libraries

* hoist-core 15.0.0
* @xh/hoist 54.0.0

## 2.20.1 - 2022-10-17

### Bug Fixes

* Improve Slack status monitor alert formatting.

### Libraries

* @xh/hoist 52.0.2

## 2.20.0 - 2022-10-10

### New Features

* Added Other > Inspector tab to demo the new Hoist Inspector tool.
* Added example of grid sparklines rendering within the Portfolio example app.
* `SlackAlertService` to post status monitor and client error report alerts to the XH Slack channel
  for monitoring.

### Libraries

* hoist-core 14.3.1
* @xh/hoist 52.0.0

## 2.19.0 - 2022-07-30

### New Features

* Demos for new `ModalSupport` feature introduced in hoist-react v50.

### Libraries

* hoist-core 14.1.0
* @xh/hoist 50.1.0
* @xh/hoist-dev-utils 6.0.0 - includes upgraded build toolchain with Webpack v5

## 2.18.0 - 2022-05-24

### Libraries

* @xh/hoist 49.0.0

## 2.17.1 - 2022-04-22

### Libraries

* @xh/hoist 48.0.1

## 2.17.0 - 2022-04-21

### New Features

* New examples for Exceptions, DashCanvas, and more.

### Libraries

* @xh/hoist 48.0.0

## 2.16.0 - 2022-03-26

### New Features

* Improved Examples tab displays available desktop examples using an inline iFrame, for easier
  browsing and preview of each demo app.
* Demo new `cancelAlign` option supported by `XH.message()` and variants.

### Libraries

* @xh/hoist 47.1.1

## 2.15.0 - 2022-02-08

### Bug Fixes

* Auth0 OAuth login flow no longer leaves a gap at bottom of the viewport when Toolbox is opened in
  iOS fullscreen mode.
* Fixes to contact example app.

### Libraries

* hoist-core 13.1.0
* @xh/hoist 46.1.0

## 2.14.0 - 2022-01-17

### Technical

* MySQL driver and datasource properties tweaked and updated to MySQL v8.

### Libraries

* hoist-core 13.0.6
* mysql-connector-java 8.0.27
* @xh/hoist 45.0.2

## 2.13.0 - 2022-01-11

### New Features

* New mobile buttons page shows off the many variations of newly upgraded mobile buttons.

### Libraries

* hoist-core 13.0.5
* @xh/hoist 45.0.1
* grails 5.1.1

## 2.12.0 - 2021-12-29

### Libraries

* hoist-core 11.0.3
* @xh/hoist 44.3.0

## 2.11.0 - 2021-12-08

### Libraries

* hoist-core 11.0.2
* @xh/hoist 44.2.0

## 2.10.0 - 2021-10-04

### New Features

* New Grid > Column Filters tab added to demo column-based `GridFilterModel` with linked
  `FilterChooser`.
* Theme controls for `TreeMap` examples.
* Add newly supported `TreeStyle` options to shared grid example.
* Demo new `GridFindField` component within the desktop tree grid example.
* Demo new long-press (`GridModel.onCellContextMenu`) event handler on mobile tree grid example as
  an alternate drilldown gesture for parent rows.
* Use newly standardized support for app-wide (grid) sizing mode.

### Libraries

* @xh/hoist 43.0.0
* @xh/hoist-dev-utils 5.11.0

## 2.9.0 - 2021-08-13

### New Features

* New Tests for Hoist Column Filtering

### Libraries

* @xh/hoist 42.0.0

## 2.8.0 - 2021-07-23

### New Features

* Added demos for Badge (new) and Placeholder components.

### Libraries

* @xh/hoist 41.1.0

## 2.7.0 - 2021-07-01

### New Features

* New full-featured example applications 'Contact' and 'TODO'.
* New top-level Mobile tab (within the desktop app) highlights Hoist's support for mobile devices.

### Libraries

* @xh/hoist 41.0.0
* @xh/hoist-dev-utils 5.9.0

## 2.6.0 - 2021-04-22

### New Features

* Demo new support for displaying an in-app Changelog, with this changelog!
* Add example usage of new `XH.showBanner()` util.
* Enable built-in navigation tracking for the Toolbox mobile app.

### Libraries

* hoist-core 9.2.1
* @xh/hoist 40.0.0
* @xh/hoist-dev-utils 5.7.0

## 2.5.0 - 2021-03-23

### New Features

* Add new AsyncLoopPanel to Admin-only testing tools.
* Add example usage of enhanced `TreeMap` configs.
* Add example usage of `StoreFilterField.autoApply`.

### Libraries

* @xh/hoist 39.0.0
* ag-Grid 25.1.0

## 2.4.0 - 2021-02-28

### New Features

* Improvements to Admin-only (for the moment) Grid Performance test panel.

### Bug Fixes

* Fix broken links on Examples tab.

### Technical

* Update to latest async grid selection methods.

### Libraries

* @xh/hoist 38.1.1
* @xh/hoist-dev-utils 5.6.0

## 2.3.0 - 2021-02-04

### New Features

* Add new popover examples and enhanced menu system to mobile app.
* Add `expandCollapseButton` to mobile tree-grid example.

### Technical

* Update to Mobx6, new Hoist superclasses.

### Libraries

* hoist-core 9.1.1
* @xh/hoist 38.0.0
* ag-grid 25.0.1

## 2.2.0 - 2021-01-22

### New Features

* Add example usage of new `ErrorMessage` component.

### Libraries

* @xh/hoist 37.2.0

## 2.1.0 - 2020-12-25

### New Features

* Demo pattern for publishing a custom JS package w/Hoist integration - `@xh/package-template`.
* Add example usage of new `Placeholder` component.
* Add example usage of new `GroupingChooser` component.
* Add example usage of new focus APIs on `FormField`.

### Bug Fixes

* Fix broken customer tab switcher example.
* Fix to validation on `Form` example.

### Technical

* Add CSP headers to nginx config as a security best-practice.

### Libraries

* @xh/hoist 37.0.0
* @xh/hoist-dev-utils 5.5.0
* ag-grid 24.1.0
* react 17.0.1

## 2.0.0 - 2020-10-28

### New Features

* Made the home tab a Dashboard container with new example widgets, including a live feed from the
  XH GitHub repos.
* Enable OAuth login for visitors via Auth0.
* Add example usage of enhanced `TabContainerModel` APIs.
* Add example usage of new built-in styling options for tree grids.

### Libraries

* @xh/hoist 36.6.0
