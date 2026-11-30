/* eslint-disable */
// Measure the Input States lab: every cell at rest, then focus on each rest/empty/intent cell.
// Runs in the page after core.js, which defines window.IL.
async () => {
    const ready = await IL.ready('[data-il-id]');
    const page = location.pathname;
    const rest = await IL.measure({page});
    const focusIds = Object.keys(rest.inputs).filter(id => /\.(rest|empty|intent-\w+)$/.test(id));
    const focus = await IL.measureFocus(focusIds, {page});
    return {ready, rest, focus};
};
