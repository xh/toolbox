/* eslint-disable */
// Hover every hosted input on the Hosts page (ids read live). Then alternate MCP action + IL.next().
// Runs in the page after core.js, which defines window.IL.
async () => {
    await IL.ready('[data-testid^="il:"]');
    const ops = IL.ids()
        .filter(id => !id.startsWith('dialog-real.'))
        .map(id => ({op: 'hover', id}));
    return IL.planStart(ops, 'hosts');
};
