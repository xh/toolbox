/* eslint-disable */
// Hosts page: open the one real (modal) dialog and measure its TextInput and Select, rest and focus.
// Runs in the page after core.js, which defines window.IL.
async () => {
    await IL.ready('[data-testid="il-open-dialog"]');
    document.querySelector('[data-testid="il-open-dialog"]').click();
    const t0 = performance.now();
    while (
        !document.querySelector('.xh-dialog [data-testid^="il:dialog-real."]') &&
        performance.now() - t0 < 5000
    )
        await new Promise(r => setTimeout(r, 100));
    await IL.settle();
    await new Promise(r => setTimeout(r, 300));
    const page = location.pathname,
        ids = ['dialog-real.textInput', 'dialog-real.select'];
    const rest = await IL.measure({page, variant: 'real dialog', includePortals: true, ids});
    const focus = await IL.measureFocus(ids, {page, variant: 'real dialog'});
    return {rest, focus};
};
