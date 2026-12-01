/* eslint-disable */
// Every CodeInput on the page with a search field: the input's width, its toolbar's width and the
// search field's width. Keys: the Hosts testId, else 'dialog.<n>' or 'page.<n>'.
// Runs in the page after core.js, which defines window.IL.
async () => {
    await IL.ready('.xh-code-input');
    await IL.settle();
    const r2 = v => Math.round(v * 100) / 100;
    const inputs = {},
        seen = {};
    for (const ci of document.querySelectorAll('.xh-code-input')) {
        const search = ci.querySelector('.xh-text-input');
        if (!search) continue;
        const tid =
            ci.closest('[data-testid^="il:"]')?.getAttribute('data-testid')?.slice(3) ??
            ci.querySelector('[data-testid^="il:"]')?.getAttribute('data-testid')?.slice(3);
        const base = tid ?? (ci.closest('.xh-dialog, .bp6-dialog') ? 'dialog' : 'page');
        seen[base] = (seen[base] ?? 0) + 1;
        const tb = search.closest('.xh-toolbar');
        inputs[tid ?? `${base}.${seen[base]}`] = {
            codeW: r2(ci.getBoundingClientRect().width),
            toolbarW: r2(tb?.getBoundingClientRect().width ?? 0),
            searchW: r2(search.getBoundingClientRect().width),
            searchH: r2(search.getBoundingClientRect().height)
        };
    }
    return {search: {meta: {page: location.pathname, variant: 'code input search'}, inputs}};
};
