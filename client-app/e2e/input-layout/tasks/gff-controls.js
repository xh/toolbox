/* eslint-disable */
// GridFindField with a query: its controls (match count and the stacked step buttons), per field.
// Keys: '<compact|std>.<n>', by whether the field sits in a compact toolbar.
// Runs in the page after core.js, which defines window.IL.
async () => {
    await IL.ready('.xh-grid-find-field__controls');
    await IL.settle();
    const r2 = v => Math.round(v * 100) / 100;
    const inputs = {},
        seen = {};
    for (const f of document.querySelectorAll('.xh-grid-find-field')) {
        const c = f.querySelector('.xh-grid-find-field__controls');
        if (!c) continue;
        const kind = f.closest('.xh-toolbar--compact') ? 'compact' : 'std';
        seen[kind] = (seen[kind] ?? 0) + 1;
        const fb = f.getBoundingClientRect(),
            cb = c.getBoundingClientRect(),
            label = c.querySelector('.xh-grid-find-field__count-label'),
            btns = [...c.querySelectorAll('.xh-button')];
        inputs[`${kind}.${seen[kind]}`] = {
            fieldH: r2(fb.height),
            controls: {w: r2(cb.width), h: r2(cb.height)},
            countFont: label ? getComputedStyle(label).fontSize : null,
            buttons: btns.map(b => {
                const r = b.getBoundingClientRect();
                return {
                    w: r2(r.width),
                    h: r2(r.height),
                    iconH: r2(b.querySelector('svg')?.getBoundingClientRect().height ?? 0)
                };
            })
        };
    }
    return {
        controls: {meta: {page: location.pathname, variant: 'grid find field controls'}, inputs}
    };
};
