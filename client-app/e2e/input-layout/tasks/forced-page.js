/* eslint-disable */
// Measure a demo page under forced colors: every input at rest, then each one focused.
// Runs in the page after core.js, which defines window.IL.
async () => {
    const ready = await IL.ready();
    const page = location.pathname;
    const rest = await IL.measure({page});
    const focus = await IL.measureFocus(Object.keys(rest.inputs), {page});
    return {ready, rest, focus};
};
