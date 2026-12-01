/* eslint-disable */
// Hosts page: each 120px flex row holding a fill input and a 30px button. Records the row, input
// and button extents, and how far the button sticks out past the row's right edge.
// Runs in the page after core.js, which defines window.IL.
async () => {
    await IL.ready('[data-testid^="il-row:"]');
    await IL.settle();
    const r2 = v => Math.round(v * 100) / 100;
    const inputs = {};
    for (const row of document.querySelectorAll('[data-testid^="il-row:"]')) {
        const id = row.getAttribute('data-testid').slice(7),
            rr = row.getBoundingClientRect(),
            btn = row.querySelector(`[data-testid="il-rowbtn:${id}"]`)?.getBoundingClientRect(),
            // The input root: the testId may sit on an inner element (TextInput's native field).
            tid = row.querySelector(`[data-testid="il:${id}"]`),
            inp = (tid?.closest('.xh-input') ?? tid)?.getBoundingClientRect();
        inputs[id] = {
            rowW: r2(rr.width),
            inputW: r2(inp?.width ?? 0),
            btnW: r2(btn?.width ?? 0),
            btnOverflow: r2((btn?.right ?? 0) - rr.right)
        };
    }
    return {rows: {meta: {page: location.pathname, variant: 'flex rows'}, inputs}};
};
