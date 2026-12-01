/* eslint-disable */
// Tab order from the DOM for the current page's main panel (see IL.tabbables).
// Runs in the page after core.js, which defines window.IL.
async () => {
    await IL.ready();
    return IL.tabbables();
};
