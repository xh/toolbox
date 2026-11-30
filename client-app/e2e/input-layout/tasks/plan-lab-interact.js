/* eslint-disable */
// Start the lab-interact plan (see plans/make-plans.mjs). Then alternate MCP action + IL.next().
// Runs in the page after core.js, which defines window.IL.
async () => {
    await IL.ready('[data-il-id]');
    return IL.planStart(PLAN('lab-interact'), 'lab-interact');
};
