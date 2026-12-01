#!/usr/bin/env node
/* global console, process, setTimeout, window, document, location, fetch, matchMedia, getComputedStyle */
/**
 * Input-layout measurement runner. Drives headless Chrome with Playwright through the same steps
 * the Chrome DevTools MCP harness used, and writes the same JSON files to <runs>/<label>/.
 *
 *   pnpm test:input-layout --label phase2 [--suites visual,mobile,hosts,kbd,forced,sizing,clip,grid] [--themes dark,light]
 *       [--compare phase1b] [--rules rules/phase2.mjs] [--base-url http://localhost:3000] [--headed]
 *       [--font Inter]   (app font, default Inter; 'IBM Plex Sans' matches runs before phase5-ref)
 *       [--no-inv]   (skip the invariant capture and checks, which run by default)
 *       [--quick]   (rest measures only: lab, demo pages, Hosts - a fast targeted check)
 *       [--clock 2026-11-29T12:00:00]   (optional pinned Date.now - see the note on CLOCK)
 *       [--browser webkit]   (default chromium; webkit runs mobile as an iPhone 15 at 390x844)
 *       [--dpr 1.25]   (desktop device scale factor, default 2)
 *
 * Runs go to $IL_RUNS_DIR, else ./runs beside this file (gitignored). The browser logs in with the
 * agent login (agent@xh.io / localDevOnly), so the target stack must run with `--agent-login`.
 */
import {chromium, devices, webkit} from '@playwright/test';
import {execFileSync} from 'node:child_process';
import {mkdirSync, readFileSync, writeFileSync} from 'node:fs';
import {dirname, join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {gridEditSuite} from './grid-suite.mjs';
import {KBD_PLANS, PLANS} from './plans.mjs';

const here = dirname(fileURLToPath(import.meta.url));

//------------------
// Args
//------------------
const argv = process.argv.slice(2).filter(a => a !== '--');
const opt = (name, dflt) => {
    const i = argv.indexOf(`--${name}`);
    return i < 0 ? dflt : argv[i + 1];
};
const flag = name => argv.includes(`--${name}`);
const LABEL = opt('label');
if (!LABEL) {
    console.error(
        'usage: pnpm test:input-layout --label <run> [--suites visual,mobile,hosts,kbd,forced,sizing,clip,grid] [--themes dark,light] [--compare <run>] [--rules <file>]'
    );
    process.exit(2);
}
const SUITES = opt('suites', 'visual,mobile').split(',');
const THEMES = opt('themes', 'dark,light').split(',');
// Quick: rest measures only (lab, demo pages, Hosts) - no hover/open/re-tint plans, inline, zoom.
const QUICK = flag('quick');
// App font, forced for every run so results do not depend on the agent user's saved pref. Toolbox's
// own default is IBM Plex Sans (the desktop `font` pref); Hoist's default is Inter. Mobile and
// admin always use Inter. Runs before this option were all Plex.
const FONT = opt('font', 'Inter');
// This worktree's stack, as xh-server reports it. Null where xh-server is missing or fails.
const STACK = (() => {
    try {
        const out = execFileSync('xh-server', [
            'status',
            '--json',
            '--dir',
            join(here, '../../..')
        ]);
        return JSON.parse(out).stacks?.[0] ?? null;
    } catch {
        return null;
    }
})();
// Base URL: --base-url, else $IL_BASE_URL, else this worktree's running client, else port 3000.
const BASE =
    opt('base-url') ??
    process.env.IL_BASE_URL ??
    (STACK?.client?.state === 'running'
        ? `http://localhost:${STACK.client.port}`
        : 'http://localhost:3000');
if (STACK && STACK.server?.state === 'running' && !STACK.server.agentLogin) {
    console.warn('warning: the server runs without --agent-login, so the runner cannot log in');
}
const RUNS = process.env.IL_RUNS_DIR ?? join(here, 'runs');
const OUT = join(RUNS, LABEL);
mkdirSync(join(OUT, 'shots'), {recursive: true});

//------------------
// Page-side tasks: core.js plus a task body, with plans inlined - as the MCP harness built them.
//------------------
const CORE = readFileSync(join(here, 'core.js'), 'utf8').replace(/^\/\*\*[\s\S]*?\*\/\s*/, '');
// Each task file is one `async () => {...}` expression; it runs after core.js in the same scope.
const taskFn = name =>
    readFileSync(join(here, 'tasks', `${name}.js`), 'utf8')
        .replace(/PLAN\('([\w-]+)'\)/g, (_, n) => JSON.stringify(PLANS[n]))
        .replace(/^\/\*\s*eslint-disable\s*\*\/\s*/, '')
        .trim()
        .replace(/;$/, '');
const wrap = body => `(async () => {\n${CORE}\n${body}\n})()`;
// Every page call is raced against a timeout, so a stalled page names its step instead of hanging.
const STEP_TIMEOUT = 90000;
let currentStep = '';
const ev = (page, expr, arg) =>
    Promise.race([
        page.evaluate(expr, arg),
        new Promise((_, reject) =>
            setTimeout(
                () =>
                    reject(
                        new Error(`timed out after ${STEP_TIMEOUT / 1000}s in step: ${currentStep}`)
                    ),
                STEP_TIMEOUT
            )
        )
    ]);
const step = name => {
    currentStep = name;
    if (flag('verbose')) log('step', name);
};
const task = (page, name) => {
    step(`${page.url().replace(BASE, '')} ${name}`);
    return ev(page, wrap(`return (${taskFn(name)})();`));
};
const loadIL = page => task(page, 'load');
const save = (file, data) => writeFileSync(join(OUT, file), JSON.stringify(data));
const wait = ms => new Promise(r => setTimeout(r, ms));

const log = (...a) => console.log(`[${new Date().toISOString().slice(11, 19)}]`, ...a);
const timings = {};
const timed = async (name, fn) => {
    const t0 = Date.now();
    await fn();
    timings[name] = Math.round((Date.now() - t0) / 1000);
    log(`${name}: ${timings[name]}s`);
};

//------------------
// Browser
//------------------
const BROWSER = opt('browser', 'chromium');
const DESKTOP = {viewport: {width: 1600, height: 2600}, deviceScaleFactor: +opt('dpr', 2)};
const MOBILE = {
    // WebKit takes the iPhone profile (Mobile Safari UA, touch, DSF 3) at the Chromium viewport.
    ...(BROWSER === 'webkit' ? devices['iPhone 15'] : {}),
    viewport: {width: 390, height: 844},
    deviceScaleFactor: 3,
    isMobile: true,
    hasTouch: true
};
const ZOOMS = [
    ['z090', {width: 1778, height: 2889}, 1.8],
    ['z110', {width: 1455, height: 2364}, 2.2],
    ['z125', {width: 1280, height: 2080}, 2.5]
];

// Headless as close to a headed window as possible. Playwright's headless defaults hide scrollbars
// (every panel then gains the scrollbar width) and force hover/pointer media types (which override
// mobile touch emulation, so `pointer: coarse` styles stop applying). Both break parity with the
// headed DevTools MCP runs.
const browser =
    BROWSER === 'webkit'
        ? await webkit.launch({headless: !flag('headed')})
        : await chromium.launch({
              channel: 'chrome',
              headless: !flag('headed'),
              ignoreDefaultArgs: [
                  '--hide-scrollbars',
                  '--blink-settings=primaryHoverType=2,availableHoverTypes=2,primaryPointerType=4,availablePointerTypes=4'
              ]
          });
let storageState;

async function login() {
    const ctx = await browser.newContext({baseURL: BASE});
    const res = await ctx.request.post('/api/xh/login', {
        form: {username: 'agent@xh.io', password: 'localDevOnly'}
    });
    const body = await res.json();
    if (!body.success)
        throw new Error(
            `agent login failed on ${BASE} - is the server running with --agent-login?`
        );
    storageState = await ctx.storageState();
    await ctx.close();
}

// Optional pinned wall clock (`--clock 2026-11-29T12:00:00`). Off by default: a frozen Date.now
// also stalls timing code in the app (eg. lodash debounce), so it can change app behavior. Compare
// ignores the time of day in timestamp readouts instead.
const CLOCK = opt('clock');

/** Set the desktop app's `font` pref, then confirm the body renders in it. */
async function setFont() {
    const page = await newPage(DESKTOP);
    await goto(page, '/app', {fontCheck: false});
    await page.evaluate(f => window.XH.prefService.pushAsync('font', f), FONT);
    await goto(page, '/app');
    await page.context().close();
}

/** The body's first font family, checked against FONT on each page load and kept for the run. */
const fonts = {};
async function checkFont(page, path) {
    const app = path.split('/')[1];
    const family = await page.evaluate(() =>
        getComputedStyle(document.body).fontFamily.split(',')[0].replace(/["']/g, '').trim()
    );
    fonts[app] = family;
    // The desktop app reads the pref and mobile gets the injected vars. Admin is always Inter.
    const want = app === 'admin' ? 'Inter' : FONT;
    if (!family.startsWith(want)) throw new Error(`${path} renders in ${family}, not ${want}`);
}

async function newPage(options) {
    const ctx = await browser.newContext({baseURL: BASE, storageState, ...options});
    if (CLOCK) await ctx.clock.setFixedTime(new Date(CLOCK));
    // Toolbox mobile ships IBM Plex unconditionally (src/mobile/App.scss), with no pref. For an
    // Inter run, restore Hoist's default font vars there, from hoist-react styles/vars.scss.
    if (FONT === 'Inter')
        await ctx.addInitScript(() => {
            if (!location.pathname.startsWith('/mobile')) return;
            document.addEventListener('DOMContentLoaded', () => {
                const style = document.createElement('style');
                style.textContent =
                    'html body.xh-app {--xh-font-family: InterVariable, system-ui, sans-serif; ' +
                    '--xh-font-family-mono: Monaco, Consolas, monospace;}';
                document.head.appendChild(style);
            });
        });
    const page = await ctx.newPage();
    page.on('pageerror', e => log('pageerror:', e.message.slice(0, 200)));
    return page;
}

const goto = async (page, path, {fontCheck = true} = {}) => {
    await page.goto(path, {waitUntil: 'domcontentloaded'});
    await page.waitForFunction(
        () => ['RUNNING', 'LOGIN_REQUIRED'].includes(window.XH?.appState),
        null,
        {timeout: 60000}
    );
    await assertBuildOk(page);
    if (fontCheck && (await page.evaluate(() => window.XH.appState === 'RUNNING')))
        await checkFont(page, path);
};

// The dev server shows its build-error overlay over a stale bundle. Measuring through it silently
// records rest states for every hover (the overlay takes the pointer), so stop instead.
async function assertBuildOk(page) {
    const err = await page.evaluate(() => {
        const o = document.querySelector('rsbuild-error-overlay, #rsbuild-error-overlay');
        return o
            ? (o.shadowRoot?.textContent || o.textContent || 'build error').slice(0, 300)
            : null;
    });
    if (err) throw new Error(`dev server build is failing - fix it before measuring: ${err}`);
}
const reload = async page => {
    await page.reload({waitUntil: 'domcontentloaded'});
    await page.waitForFunction(() => window.XH?.appState === 'RUNNING', null, {timeout: 60000});
};

async function setTheme(page, theme) {
    const cls = await page.evaluate(async t => {
        window.XH.setTheme(t);
        // Save the pref now - a buffered push can lose the race with the next page load.
        await window.XH.prefService.pushPendingAsync();
        await new Promise(r => setTimeout(r, 1500));
        return document.body.className;
    }, theme);
    if (cls.includes('xh-dark') !== (theme === 'dark'))
        throw new Error(`theme ${theme} did not apply: ${cls}`);
}

/** Probe center - where the MCP hover/click on the probe element moved the mouse. */
const probeXY = page =>
    page.evaluate(() => {
        const r = document.getElementById('il-probe').getBoundingClientRect();
        return [r.left + r.width / 2, r.top + r.height / 2];
    });

async function act(page, r) {
    if (r.action === 'hover') await page.mouse.move(...(await probeXY(page)));
    else if (r.action === 'click') await page.mouse.click(...(await probeXY(page)));
    else if (r.action === 'dblclick') await page.mouse.dblclick(...(await probeXY(page)));
    else if (r.action === 'press') await page.keyboard.press(r.key);
    else if (r.action === 'type') await page.keyboard.type(r.text);
}

/** Run a hover/open plan task to completion and save its buffer. */
async function plan(page, taskName, file, variant, {doReload = true} = {}) {
    if (doReload) await reload(page);
    let r = await task(page, taskName);
    let steps = 0,
        missed = 0;
    while (!r.done) {
        if (r.error) throw new Error(`${taskName}: ${r.error}`);
        const action = r.action,
            parked = r.sub === 'park';
        await act(page, r);
        r = await ev(page, 'IL.next()');
        steps++;
        if (action === 'hover' && !parked && r.last?.hover === false) missed++;
    }
    // A hover that misses its target means something covers the page (eg. an error overlay).
    if (missed > steps * 0.1) {
        throw new Error(`${taskName}: ${missed} of ${steps} hovers did not land on their target`);
    }
    save(
        `${file}.json`,
        await page.evaluate(v => window.IL.flush({page: location.pathname, variant: v}), variant)
    );
    return steps;
}

async function tallShot(page, file, size) {
    const vp = page.viewportSize();
    await page.setViewportSize(size);
    await wait(300);
    await page.screenshot({path: join(OUT, 'shots', `${file}.png`)});
    await page.setViewportSize(vp);
}

//------------------
// Suites
//------------------
const PAGES = [
    ['textInput', '/app/forms/textInput'],
    ['textArea', '/app/forms/textArea'],
    ['numberInput', '/app/forms/numberInput'],
    ['dateInput', '/app/forms/dateInput'],
    ['select', '/app/forms/select'],
    ['picker', '/app/forms/picker'],
    ['iconPicker', '/app/forms/iconPicker'],
    ['toggles', '/app/forms/toggles'],
    ['radioInput', '/app/forms/radioInput'],
    ['form', '/app/forms/form'],
    ['toolbarForms', '/app/forms/toolbarForms'],
    ['gridStandard', '/app/grids/standard'],
    ['filterChooser', '/app/grids/filterChooser'],
    ['gridFindField', '/app/grids/gridFindField'],
    ['storeFilterField', '/app/grids/storeFilterField'],
    ['groupingChooser', '/app/grids/groupingChooser'],
    ['dateRangePicker', '/app/components/dateRangePicker'],
    ['theme', '/app/system/theme']
];

async function desktopTheme(page, t) {
    await goto(page, '/app/forms/inputLab');
    await setTheme(page, t);
    await reload(page);
    save(`d-lab-${t}.json`, await task(page, 'lab'));
    await tallShot(page, `d-lab-${t}`, {width: 1600, height: 6400});
    if (QUICK) {
        for (const [name, path] of PAGES) {
            await goto(page, path);
            save(`d-${name}-${t}.json`, await task(page, 'page'));
        }
        return;
    }
    await plan(page, 'plan-lab-interact', `d-lab-${t}-interact`, 'interact');
    await plan(page, 'plan-lab-size', `d-lab-${t}-size`, 'size');
    await plan(page, 'plan-lab-popover', `d-lab-${t}-popover`, 'popover');
    // Re-tint: seeds on body, then the plan without its own reload.
    await reload(page);
    await loadIL(page);
    await page.evaluate(
        s => window.IL.setSeeds(s),
        t === 'dark' ? {hue: 160, tint: 2, depth: 0.03} : {hue: 160, tint: 2}
    );
    await plan(page, 'plan-lab-retint', `d-retint-${t}`, 'retint', {doReload: false});
    await page.evaluate(() => window.IL.setSeeds(null));
    for (const [name, path] of PAGES) {
        await goto(page, path);
        save(`d-${name}-${t}.json`, await task(page, 'page'));
        await page.screenshot({path: join(OUT, 'shots', `d-${name}-${t}.png`)});
    }
    // Inline editing: full-row edit on row 0, started by a real double-click.
    await goto(page, '/app/grids/inlineEditing');
    await task(page, 'inline-prep');
    await page.mouse.dblclick(...(await probeXY(page)));
    await wait(500);
    save(
        `d-inlineEditing-${t}.json`,
        await page.evaluate(async () => {
            window.IL.probe('park');
            return {
                editing: await window.IL.measure({page: location.pathname, variant: 'editing'}),
                gridText: window.IL.gridText()
            };
        })
    );
    await page.screenshot({path: join(OUT, 'shots', `d-inlineEditing-${t}.png`)});
}

async function loginPanel(page, t) {
    await page.evaluate(() => fetch('/api/xh/logout'));
    await goto(page, '/app');
    await loadIL(page);
    if (t === 'dark') await page.evaluate(() => window.XH.setTheme('dark', false));
    save(
        `d-login-${t}.json`,
        await page.evaluate(async () => {
            await window.IL.ready('input[type=password]');
            const rest = await window.IL.measure({page: 'login'});
            const focus = await window.IL.measureFocus(Object.keys(rest.inputs), {page: 'login'});
            return {rest, focus};
        })
    );
    await page.screenshot({path: join(OUT, 'shots', `d-login-${t}.png`)});
    const res = await page.request.post('/api/xh/login', {
        form: {username: 'agent@xh.io', password: 'localDevOnly'}
    });
    if (!(await res.json()).success) throw new Error('re-login failed');
}

async function mobileTheme(t) {
    const page = await newPage(MOBILE);
    await goto(page, '/mobile/inputLab');
    await setTheme(page, t);
    await reload(page);
    save(`m-lab-${t}.json`, await task(page, 'lab'));
    await tallShot(page, `m-lab-${t}`, {width: 390, height: 6121});
    await plan(page, 'plan-mobile-interact', `m-lab-${t}-interact`, 'interact');
    await page.setViewportSize({width: 390, height: 3000});
    for (const name of ['inputs', 'form', 'select']) {
        await goto(page, `/mobile/${name}`);
        save(`m-${name}-${t}.json`, await task(page, 'page'));
        await page.screenshot({path: join(OUT, 'shots', `m-${name}-${t}.png`)});
    }
    await page.context().close();
}

async function hostsSuite(page) {
    await goto(page, '/app/forms/inputLabHosts');
    await setTheme(page, 'light');
    await reload(page);
    save('d-hosts-light.json', await task(page, 'hosts'));
    if (QUICK) return;
    await reload(page);
    await page
        .locator('[data-testid="il-view-manager-tbar"] .xh-view-manager__menu-button')
        .click();
    await page.getByText('Save As...', {exact: true}).first().click();
    save('d-hosts-vm-light.json', await task(page, 'hosts-viewmanager'));
    // A real page with compact panel headers and their built-in modal and collapse buttons.
    await goto(page, '/app/layout/sizing');
    save('d-layoutSizing-light.json', await task(page, 'row-buttons'));
    // Toolbar and standalone buttons, on the sizing lab and the Hosts page.
    await goto(page, '/app/forms/inputLabSizing');
    save('d-sizingButtons-light.json', await task(page, 'row-buttons'));
    await goto(page, '/app/forms/inputLabHosts');
    save('d-hostsButtons-light.json', await task(page, 'row-buttons'));
    save('d-hostsFlexRow-light.json', await task(page, 'hosts-flexrow'));
    // DashCanvas widget headers.
    await goto(page, '/app/layout/dashCanvas');
    save('d-dashCanvas-light.json', await task(page, 'row-buttons'));
    // Grid column header filters on a text, a number and a date column: Values, then Custom.
    const hf = {};
    await goto(page, '/app/grids/columnFiltering');
    for (const col of ['company', 'trade_volume', 'trade_date']) {
        // A fresh page per column, so no popover or backdrop is left from the last one.
        await reload(page);
        await page
            .locator(`.ag-header-cell[col-id="${col}"] .xh-column-header-filter__icon > div`)
            .first()
            .click();
        // Some columns (trade_volume) show one tab and no switcher.
        const custom = page.locator('.xh-column-header-filter__tab-switcher__button', {
            hasText: 'Custom'
        });
        const hasSwitcher = (await custom.count()) > 0;
        hf[`${col}.${hasSwitcher ? 'values' : 'only'}`] = await task(page, 'header-filter');
        if (hasSwitcher) {
            await custom.click();
            hf[`${col}.custom`] = await task(page, 'header-filter');
        }
    }
    save('d-headerFilter-light.json', hf);
    // GridFindField with a query, so its match count and step buttons show.
    await goto(page, '/app/grids/gridFindField');
    for (const f of await page.locator('.xh-grid-find-field input').all()) await f.fill('bo');
    await wait(800);
    save('d-gridFindFieldQuery-light.json', await task(page, 'page'));
    save('d-gridFindFieldControls-light.json', await task(page, 'gff-controls'));
    // CodeInput search: the admin config editor's JSON value editors.
    await goto(page, '/admin/general/config');
    await page
        .locator('.ag-row .ag-cell', {hasText: /^entraIdConfig$/})
        .first()
        .dblclick({force: true});
    save('d-codeSearchAdmin-light.json', await task(page, 'code-search'));
    // Desktop FeedbackDialog.
    await goto(page, '/app');
    await page.evaluate(() => window.XH.showFeedbackDialog());
    save('d-feedbackDialog-light.json', await task(page, 'feedback-dialog'));
    // GroupingChooser popover rows, at rest and with the first Select focused: Playground and
    // the compact demo toolbar.
    const gc = {};
    await goto(page, '/app/grids/groupingChooser');
    for (const [key, sel] of [
        ['std', '.tbox-demo-playground .xh-grouping-chooser-button'],
        ['compact', '.xh-toolbar--compact .xh-grouping-chooser-button']
    ]) {
        await reload(page);
        await page.locator(sel).first().click();
        gc[`${key}.rest`] = (await task(page, 'gc-rows')).rows;
        await page.locator('.xh-grouping-chooser__row__select input').first().focus();
        gc[`${key}.focus`] = (await task(page, 'gc-rows')).rows;
    }
    save('d-gcRows-light.json', gc);
    // Back to the Hosts page for the real dialog, its interact plan and the compact headers.
    await goto(page, '/app/forms/inputLabHosts');
    save('d-codeSearchHosts-light.json', await task(page, 'code-search'));
    // FilterChooser in popover mode, compact and standard toolbars: content against the trigger.
    const fc = {};
    for (const kind of ['compact', 'std']) {
        await reload(page);
        await page.evaluate(k => (window.IL_ARG = k), kind);
        await page.locator(`[data-testid="il-fc:${kind}"] .xh-filter-chooser__trigger`).click();
        Object.assign(fc, await task(page, 'fc-popover'));
    }
    save('d-fcPopover-light.json', {
        popover: {
            meta: {page: '/app/forms/inputLabHosts', variant: 'filter chooser popover'},
            inputs: fc
        }
    });
    await reload(page);
    save('d-hosts-dialog-light.json', await task(page, 'hosts-dialog'));
    await plan(page, 'plan-hosts', 'd-hosts-light-interact', 'interact');
    for (const t of ['light', 'dark']) {
        await setTheme(page, t);
        await reload(page);
        save(`d-hosts-header-${t}.json`, await task(page, 'hosts-header'));
        await plan(page, 'plan-hosts-header', `d-hosts-header-${t}-interact`, 'interact');
    }
    await setTheme(page, 'light');
    await goto(page, '/app/forms/inputLab');
    save('d-lab-light.json', await task(page, 'lab'));
    await plan(page, 'plan-lab-popover', 'd-lab-light-popover', 'popover');
    for (const [z, viewport, deviceScaleFactor] of ZOOMS) {
        const zp = await newPage({viewport, deviceScaleFactor});
        await goto(zp, '/app/forms/inputLab');
        save(`d-lab-light-${z}.json`, await task(zp, 'lab'));
        await zp.screenshot({path: join(OUT, 'shots', `d-lab-light-${z}.png`)});
        await zp.context().close();
    }
}

// Sizing: each input in the contexts that decide its width (desktop and mobile), light theme only -
// widths do not depend on the theme.
async function sizingSuite(page) {
    await goto(page, '/app/forms/inputLabSizing');
    await setTheme(page, 'light');
    await reload(page);
    save('d-sizing-light.json', await task(page, 'sizing'));
    // Picker and Select menus against their triggers in each context.
    const menus = {};
    for (const ctx of ['block', 'tbar', 'tbar-compact', 'header', 'ff-stacked', 'ff-inline'])
        for (const inp of ['picker', 'iconPicker', 'select'])
            menus[`sz.${ctx}.${inp}`] = await menuProbe(
                page,
                `[data-testid="il:sz.${ctx}.${inp}"]`
            );
    save('d-sizing-menus-light.json', {
        menus: {meta: {page: '/app/forms/inputLabSizing', variant: 'menus'}, inputs: menus}
    });
    await tallShot(page, 'd-sizing-light', {width: 1600, height: 6400});
    // Realistic forms, written with the input defaults.
    await goto(page, '/app/forms/inputLabForms');
    save('d-forms-light.json', await task(page, 'forms'));
    await tallShot(page, 'd-forms-light', {width: 1600, height: 2400});
    const mp = await newPage(MOBILE);
    await goto(mp, '/mobile/inputLabForms');
    await setTheme(mp, 'light');
    save('m-forms-light.json', await task(mp, 'forms'));
    await tallShot(mp, 'm-forms-light', {width: 390, height: 2400});
    await goto(mp, '/mobile/inputLabSizing');
    await setTheme(mp, 'light');
    await reload(mp);
    save('m-sizing-light.json', await task(mp, 'sizing'));
    await tallShot(mp, 'm-sizing-light', {width: 390, height: 9000});
    await mp.context().close();
}

// Invariants: edge icons, control gaps and the lab's box metrics, captured on every run (skip with
// --no-inv) and checked by invariants.mjs, apart from any compare.
const INV_PAGES = {
    d: [
        '/app/forms/inputLab',
        '/app/forms/toolbarForms',
        '/app/forms/inputLabSizing',
        '/app/forms/inputLabHosts',
        '/app/forms/toggles',
        '/app/grids/treeWithCheckBox'
    ],
    m: ['/mobile/inputLab', '/mobile/inputLabSizing', '/mobile/inputs']
};
/**
 * Open a Select or Picker menu with a real click and measure it against its trigger: menu width,
 * gap below the trigger, first option height. `sel` is a CSS selector for the input's root.
 */
async function menuProbe(page, sel) {
    const xy = await page.evaluate(s => {
        const root = document.querySelector(s);
        if (!root) return null;
        root.scrollIntoView({block: 'center'});
        const t = root.querySelector('.xh-select__control, button') || root;
        const b = t.getBoundingClientRect();
        return [b.left + b.width / 2, b.top + b.height / 2];
    }, sel);
    if (!xy) return null;
    await page.mouse.click(...xy);
    await wait(600);
    const m = await page.evaluate(s => {
        const r2 = v => Math.round(v * 100) / 100;
        const root = document.querySelector(s),
            t = (root.querySelector('.xh-select__control, button') || root).getBoundingClientRect();
        const menu =
            document.querySelector('.xh-select__menu') ||
            document.querySelector('.xh-popover__floating .xh-popover__content');
        if (!menu) return {open: false};
        const r = menu.getBoundingClientRect(),
            item = menu.querySelector('.xh-select__option, .xh-picker__option'),
            ics = item && getComputedStyle(item);
        return {
            open: true,
            triggerW: r2(t.width),
            menuW: r2(r.width),
            gap: r2(r.top >= t.bottom ? r.top - t.bottom : t.top - r.bottom),
            itemH: item ? r2(item.getBoundingClientRect().height) : null,
            itemFontSize: ics?.fontSize,
            itemPadding: ics?.padding
        };
    }, sel);
    await page.keyboard.press('Escape');
    await wait(300);
    return m;
}

/**
 * Popup grid editors on the grid lab page, per sizing mode: anchoring and width against the cell,
 * the editor filling the popup, the TextArea resize handle and a real drag, Shift+Enter for a new
 * line and Enter to commit.
 */
async function popupProbe(page) {
    const out = {};
    const measure = col =>
        page.evaluate(c => {
            const r2 = v => Math.round(v * 100) / 100;
            const pop = document.querySelector('.ag-popup-editor');
            const g = document.querySelectorAll('.xh-grid')[1];
            const cell = g.querySelector(`.ag-row[row-index="0"] .ag-cell[col-id="${c}"]`);
            const C = cell.getBoundingClientRect();
            if (!pop) return {open: false, cellW: r2(C.width), cellH: r2(C.height)};
            const P = pop.getBoundingClientRect(),
                root = pop.querySelector('.xh-input'),
                box = pop.querySelector('textarea, .cm-editor, .xh-select__control'),
                B = box?.getBoundingClientRect(),
                R = root?.getBoundingClientRect();
            const ae = document.activeElement;
            return {
                open: true,
                cellW: r2(C.width),
                cellH: r2(C.height),
                popDx: r2(P.left - C.left),
                popDy: r2(P.top - C.top),
                popW: r2(P.width),
                popH: r2(P.height),
                rootW: R && r2(R.width),
                rootH: R && r2(R.height),
                boxW: B && r2(B.width),
                boxH: B && r2(B.height),
                resize: box?.tagName === 'TEXTAREA' ? getComputedStyle(box).resize : undefined,
                focusInEditor: !!pop.contains(ae),
                value: box?.tagName === 'TEXTAREA' ? box.value : box?.textContent?.slice(0, 60),
                lines: pop.querySelectorAll('.cm-line').length || undefined
            };
        }, col);
    const open = async col => {
        await page.evaluate(c => window.ilPopupEdit(c), col);
        await wait(600);
    };
    const cellText = col =>
        page.evaluate(
            c =>
                document
                    .querySelectorAll('.xh-grid')[1]
                    .querySelector(`.ag-row[row-index="0"] .ag-cell[col-id="${c}"]`)
                    .textContent.trim(),
            col
        );
    for (const mode of ['tiny', 'compact', 'standard', 'large']) {
        await page.evaluate(m => window.ilGridMode(m), mode);
        await wait(1500);
        for (const col of ['notes', 'notesSized', 'selectWide']) {
            await open(col);
            const rec = await measure(col);
            if (rec.open && (col === 'notes' || col === 'notesSized')) {
                // Drag the resize handle 40px down.
                const xy = await page.evaluate(() => {
                    const b = document
                        .querySelector('.ag-popup-editor textarea')
                        .getBoundingClientRect();
                    return [b.right - 3, b.bottom - 3];
                });
                await page.mouse.move(...xy);
                await page.mouse.down();
                await page.mouse.move(xy[0], xy[1] + 40, {steps: 5});
                await page.mouse.up();
                await wait(200);
                const after = await measure(col);
                rec.dragGrewBox = Math.round(((after.boxH ?? 0) - (rec.boxH ?? 0)) * 10) / 10;
                rec.dragGrewPopup = Math.round(((after.popH ?? 0) - (rec.popH ?? 0)) * 10) / 10;
                await page.evaluate(() =>
                    document.querySelector('.ag-popup-editor textarea').focus()
                );
            }
            if (rec.open && col !== 'selectWide') {
                // Shift+Enter adds a line and keeps editing; Enter commits.
                await page.keyboard.type('x');
                await page.keyboard.press('Shift+Enter');
                await page.keyboard.type('y');
                await wait(200);
                const mid = await measure(col);
                rec.shiftEnterKeepsEditing = mid.open;
                // CodeMirror holds lines as elements, so count them; a textarea's value has the \n.
                rec.shiftEnterNewLine = !mid.open
                    ? false
                    : mid.lines != null
                      ? mid.lines > (rec.lines ?? 1) || `lines ${mid.lines}`
                      : /x\s*\n\s*y/.test(String(mid.value)) || String(mid.value).slice(-20);
                await page.keyboard.press('Enter');
                await wait(400);
                const end = await measure(col);
                rec.enterCommits = !end.open;
                rec.committedText = (await cellText(col)).slice(0, 60);
            } else if (rec.open) {
                await page.keyboard.press('Escape');
                await wait(300);
            }
            out[`${mode}.${col}`] = rec;
        }
    }
    await page.evaluate(() => window.ilGridMode('standard'));
    return {meta: {page: '/app/forms/inputLabGrid', variant: 'popups'}, inputs: out};
}

async function invSuite(page) {
    await goto(page, INV_PAGES.d[0]);
    await setTheme(page, 'light');
    for (const path of INV_PAGES.d) {
        await goto(page, path);
        save(`i-d-${path.split('/').pop()}.json`, await task(page, 'invariants'));
    }
    // Select and Picker menus at each lab density, for the menu invariant.
    await goto(page, '/app/forms/inputLab');
    const menus = {};
    for (const d of ['std', 'compact', 'sizeCompact', 'sizeLarge', 'compactStd'])
        for (const row of ['select', 'picker'])
            menus[`${row}.${d}`] = await menuProbe(
                page,
                `[data-il-id="${row}.${d}.rest"] .xh-input`
            );
    save('i-d-menus.json', {menus});
    // Grid editors in every sizing mode, light then dark.
    await goto(page, '/app/forms/inputLabGrid');
    save('i-d-grid-light.json', await task(page, 'grid-editors'));
    save('i-d-grid-popups-light.json', await popupProbe(page));
    await page.screenshot({path: join(OUT, 'shots', 'i-d-grid-light.png')});
    // The lab and grid again in the dark theme, for the per-theme checks.
    await setTheme(page, 'dark');
    await goto(page, '/app/forms/inputLab');
    save('i-d-inputLab-dark.json', await task(page, 'invariants'));
    await goto(page, '/app/forms/inputLabGrid');
    save('i-d-grid-dark.json', await task(page, 'grid-editors'));
    save('i-d-grid-popups-dark.json', await popupProbe(page));
    await setTheme(page, 'light');
    const mp = await newPage(MOBILE);
    await goto(mp, INV_PAGES.m[0]);
    await setTheme(mp, 'light');
    for (const path of INV_PAGES.m) {
        await goto(mp, path);
        save(`i-m-${path.split('/').pop()}.json`, await task(mp, 'invariants'));
    }
    await mp.context().close();
}

// Clipped text: every element whose text overflows a box that hides it, and fields whose value
// does not fit, on the labs and demo pages in the light theme. clip-diff.mjs compares two runs,
// eg. the same tree in two fonts.
async function clipSuite(page) {
    const desktop = [
        ['lab', '/app/forms/inputLab'],
        ['hosts', '/app/forms/inputLabHosts'],
        ['sizing', '/app/forms/inputLabSizing'],
        ...PAGES
    ];
    await goto(page, desktop[0][1]);
    await setTheme(page, 'light');
    for (const [name, path] of desktop) {
        await goto(page, path);
        save(`c-d-${name}.json`, await task(page, 'clip'));
    }
    const mp = await newPage(MOBILE);
    await goto(mp, '/mobile/inputLab');
    await setTheme(mp, 'light');
    for (const name of ['inputLab', 'inputLabSizing', 'inputs', 'form', 'select']) {
        await goto(mp, `/mobile/${name}`);
        save(`c-m-${name}.json`, await task(mp, 'clip'));
    }
    await mp.context().close();
}

// Forced colors (Windows High Contrast), emulated: the lab at rest and focused, plus the Slider and
// SegmentedControl pages. Light theme only - forced colors replace the palette either way.
async function forcedSuite() {
    const page = await newPage({...DESKTOP, forcedColors: 'active'});
    await goto(page, '/app/forms/inputLab');
    await setTheme(page, 'light');
    await reload(page);
    const active = await page.evaluate(() => matchMedia('(forced-colors: active)').matches);
    if (!active) throw new Error('forced colors did not apply');
    save('f-lab-light.json', await task(page, 'lab'));
    await tallShot(page, 'f-lab-light', {width: 1600, height: 6400});
    for (const name of ['slider', 'segmentedControl', 'toggles']) {
        await goto(page, `/app/forms/${name}`);
        save(`f-${name}-light.json`, await task(page, 'forced-page'));
        await page.screenshot({path: join(OUT, 'shots', `f-${name}-light.png`)});
    }
    await page.context().close();
}

async function kbdSuite(page) {
    await goto(page, '/app/forms/inputLab');
    await setTheme(page, 'light');
    for (const [name, {url, ops}] of Object.entries(KBD_PLANS)) {
        await goto(page, url);
        if (await page.evaluate(() => document.body.classList.contains('xh-dark')))
            throw new Error(`kbd-${name}: page loaded in the dark theme, not light`);
        let r = await page.evaluate(
            wrap(`await IL.ready();\nreturn IL.kstart(${JSON.stringify(ops)}, 'kbd-${name}');`)
        );
        while (!r.done) {
            if (r.error) throw new Error(`kbd-${name}: ${r.error}`);
            await act(page, r);
            r = await ev(page, 'IL.knext()');
        }
        save(
            `k-${name}.json`,
            await page.evaluate(
                n => window.IL.flush({page: location.pathname, variant: `kbd-${n}`}),
                name
            )
        );
        if (name === 'lab' || name === 'hosts')
            save(`k-${name}-tabbables.json`, await page.evaluate(() => window.IL.tabbables()));
    }
}

//------------------
// Main
//------------------
const t0 = Date.now();
try {
    await login();
    await setFont();
    const page = await newPage(DESKTOP);
    if (SUITES.includes('visual')) {
        for (const t of THEMES) await timed(`desktop-${t}`, () => desktopTheme(page, t));
        if (!QUICK) for (const t of THEMES) await timed(`login-${t}`, () => loginPanel(page, t));
    }
    if (SUITES.includes('mobile'))
        for (const t of THEMES) await timed(`mobile-${t}`, () => mobileTheme(t));
    if (SUITES.includes('hosts')) await timed('hosts', () => hostsSuite(page));
    if (SUITES.includes('kbd')) await timed('kbd', () => kbdSuite(page));
    if (SUITES.includes('forced')) await timed('forced', () => forcedSuite());
    if (SUITES.includes('sizing')) await timed('sizing', () => sizingSuite(page));
    if (SUITES.includes('clip')) await timed('clip', () => clipSuite(page));
    if (SUITES.includes('grid'))
        await timed('grid', () => gridEditSuite({page, save, wait, goto, setTheme, task}));
    if (!flag('no-inv')) await timed('inv', () => invSuite(page));
    // Leave the user pref on the first theme it ran, so later runs start the same way.
    await goto(page, '/app/forms/inputLab');
    await setTheme(page, THEMES[0]);
} finally {
    await browser.close();
}
timings.total = Math.round((Date.now() - t0) / 1000);
// The hoist-react tree an inline client builds against, as path, branch and commit.
function hoistReactTree() {
    const path = STACK?.client?.inline ? STACK.client.hoist : null;
    if (!path) return null;
    const git = args => execFileSync('git', ['-C', path, ...args], {encoding: 'utf8'}).trim();
    try {
        return {
            path,
            branch: git(['branch', '--show-current']),
            commit: git(['rev-parse', '--short', 'HEAD'])
        };
    } catch {
        return {path};
    }
}
save('timings.json', {
    timings,
    suites: SUITES,
    themes: THEMES,
    font: FONT,
    fonts,
    base: BASE,
    browser: BROWSER,
    dpr: DESKTOP.deviceScaleFactor,
    hoistReact: hoistReactTree(),
    at: new Date().toISOString()
});
log('done', timings);

// Invariants first - they stand on their own, whatever the compare says.
if (!flag('no-inv'))
    console.log(
        execFileSync('node', [join(here, 'invariants.mjs'), LABEL], {
            env: {...process.env, IL_RUNS_DIR: RUNS},
            encoding: 'utf8'
        })
    );

// Compare and classify, so a caller only needs to read the report.
const BASE_RUN = opt('compare');
if (BASE_RUN) {
    const env = {...process.env, IL_RUNS_DIR: RUNS};
    console.log(
        execFileSync('node', [join(here, 'compare.mjs'), BASE_RUN, LABEL], {env, encoding: 'utf8'})
    );
    const rules = opt('rules');
    if (rules)
        console.log(
            execFileSync('node', [join(here, 'classify.mjs'), LABEL, rules, BASE_RUN], {
                env,
                encoding: 'utf8'
            })
        );
}
