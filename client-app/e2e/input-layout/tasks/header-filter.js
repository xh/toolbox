/* eslint-disable */
// Grid column header filter popover (open, on its current tab): every input, each bar (the
// compact header and tab toolbars) with its height and font, each bar's buttons with clearance,
// and how far the popover or any custom-filter row overflows. run.mjs opens it with real clicks.
// Runs in the page after core.js, which defines window.IL.
async () => {
    const scope = '.xh-column-header-filter';
    await IL.ready(scope);
    await IL.settle();
    await new Promise(r => setTimeout(r, 300));
    const r2 = v => Math.round(v * 100) / 100;
    const root = document.querySelector(scope);
    const m = await IL.measure({
        page: location.pathname,
        variant: 'header filter',
        includePortals: true,
        scope
    });
    const inputs = {...m.inputs};
    const rb = root.getBoundingClientRect();
    inputs['popover'] = {
        w: r2(rb.width),
        h: r2(rb.height),
        overflowX: r2(root.scrollWidth - root.clientWidth),
        tab:
            root
                .querySelector(
                    '.xh-column-header-filter__tab-switcher__button.xh-button--active, [aria-selected="true"]'
                )
                ?.textContent.trim() ?? null
    };
    const seen = {};
    for (const bar of root.querySelectorAll('.xh-panel-header, .xh-toolbar')) {
        const bb = bar.getBoundingClientRect();
        if (!bb.height) continue;
        const cls =
            [...bar.classList].find(c =>
                /^xh-(custom|values)-filter|__tbar|filter-controls/.test(c)
            ) || (bar.classList.contains('xh-panel-header') ? 'header' : 'toolbar');
        seen[cls] = (seen[cls] ?? 0) + 1;
        const key = `bar:${cls}${seen[cls] > 1 ? ' #' + seen[cls] : ''}`;
        inputs[key] = {
            h: r2(bb.height),
            fontSize: getComputedStyle(bar).fontSize,
            compact:
                bar.classList.contains('xh-toolbar--compact') ||
                bar.classList.contains('xh-panel-header--compact')
        };
        [...bar.querySelectorAll('.xh-button')]
            .filter(b => !b.classList.contains('xh-button--as-input') && !b.closest('.xh-input'))
            .forEach((b, i) => {
                const r = b.getBoundingClientRect(),
                    cs = getComputedStyle(b),
                    icon = b.querySelector('svg')?.getAttribute('data-icon') ?? 'text';
                inputs[`${key}.btn${i}.${icon}`] = {
                    rect: {w: r2(r.width), h: r2(r.height)},
                    top: r2(r.top - bb.top),
                    bottom: r2(bb.bottom - r.bottom),
                    fontSize: cs.fontSize,
                    padding: cs.padding,
                    iconH: r2(b.querySelector('svg')?.getBoundingClientRect().height ?? 0)
                };
            });
    }
    // Custom filter rows: the widest child's overflow past the row's right edge.
    root.querySelectorAll('.xh-custom-filter-tab__row').forEach((row, i) => {
        const rr = row.getBoundingClientRect();
        let over = 0;
        // Input and button roots only: react-select keeps hidden sizing helpers in the row.
        row.querySelectorAll('.xh-input, .xh-button').forEach(el => {
            const er = el.getBoundingClientRect();
            if (er.width) over = Math.max(over, er.right - rr.right);
        });
        inputs[`row${i}`] = {w: r2(rr.width), h: r2(rr.height), overflow: r2(over)};
    });
    return {meta: m.meta, inputs};
};
