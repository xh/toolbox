# Input layout measurement runner

Measures Hoist inputs in Toolbox for the hoist-react input-layout rework, and diffs each run
against an earlier one. Self-contained: delete this folder, the `test:input-layout` script and
the `@playwright/test` devDependency to remove it.

## Run

The target stack must run with the agent login (`xh-server start server --agent-login`). The
runner logs in as `agent@xh.io`.

```sh
pnpm test:input-layout --label phase2 --suites visual,mobile,hosts,kbd --compare phase1b --rules rules/phase2.mjs
```

- `--label` - the run folder name. Runs go to `$IL_RUNS_DIR/<label>/`, else `runs/<label>/` here
  (gitignored).
- `--suites` - any of `visual` (desktop lab, hover/open/size/popover plans, re-tint, 18 demo
  pages, inline editors, login), `mobile`, `hosts` (Hosts page, real dialog, compact headers, lab
  at 90/110/125% zoom), `kbd` (keyboard plans and tab order). Default `visual,mobile`.
- `--themes` - default `dark,light`. The hosts and kbd suites run light.
- `--compare <run>` writes `<label>/compare-vs-<run>.md` and `.json`. `--rules <file>` also sorts
  the diffs into expected-change buckets (`classified-vs-<run>.md`).
- `--base-url` - default `http://localhost:3002`, or `$IL_BASE_URL`. `--headed` shows the browser.

It uses the installed Chrome (`channel: 'chrome'`), headless. Viewports match the earlier DevTools
MCP runs: desktop 1600x2600 at DPR 2, mobile 390x844 at DPR 3 with touch, zoom as viewport/DPR
pairs (1778x2889@1.8, 1455x2364@2.2, 1280x2080@2.5).

## Pieces

- `run.mjs` - the runner.
- `core.js` - the browser-side measuring code. Each task runs as `core.js` + `tasks/<task>.js` in
  the page, and defines `window.IL`.
- `plans.mjs` - hover/open plans and keyboard plans.
- `compare.mjs`, `classify.mjs`, `rules/` - run diffs. `summary.mjs` - coverage and checks for one
  run. `merge.mjs` - fold a targeted re-measure into a run file.

## What is measured

Per input, keyed by a stable id (lab cell `data-il-id`, Hosts testId `il:<host>.<input>`, else a
demo context path):

- `box` - the element that draws the box: rect, background, box-shadow, border, outline, radius.
- `text` / `glyphs` - text insets from each box edge, font, colors.
- `edges` - icons and buttons at each edge: distance to the edge, size, gaps, vertical offset.
- Controls - indicator rect and paint, label gap.
- Hover and open use a real mouse at the target. Focus uses `element.focus()`.
- Keyboard steps record the focused element, its focus indicator, popover and menu state, and
  values.

`compare.mjs` skips absolute positions, class-name bookkeeping and zero-width borders, and lists
inputs or fields new to a run separately from diffs. Tolerance is 0.1px (`--tol`).

## Pages it needs

The lab pages: `/app/forms/inputLab`, `/app/forms/inputLabHosts` and `/mobile/inputLab`, plus the
Toolbox demo pages listed in `run.mjs`.
