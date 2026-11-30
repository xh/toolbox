/* eslint-disable */
// Hosts page (/app/forms/inputLabHosts): every hosted input at rest, then focus on each.
// Runs in the page after core.js, which defines window.IL.
async () => {
    const ready = await IL.ready('[data-testid^="il:"]');
    const page = location.pathname;
    const rest = await IL.measure({page});
    const focus = await IL.measureFocus(Object.keys(rest.inputs), {page});
    return {ready, rest, focus};
};
