/* eslint-disable */
// Hosts page: measure the inputs of the ViewManager Save As dialog at rest. run.mjs opens the
// dialog with real clicks first. The dialog renders inside the compact toolbar's React tree, so a
// compact bar must not size its inputs. Runs in the page after core.js, which defines window.IL.
async () => {
    await IL.ready('.xh-view-manager__save-dialog .xh-input');
    await IL.settle();
    await new Promise(r => setTimeout(r, 300));
    const rest = await IL.measure({
        page: location.pathname,
        variant: 'view manager save dialog',
        includePortals: true,
        scope: '.xh-view-manager__save-dialog'
    });
    return {rest};
};
