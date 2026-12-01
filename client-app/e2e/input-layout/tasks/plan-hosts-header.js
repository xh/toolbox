/* eslint-disable */
// Hover each input in the compact panel-header hosts. Then alternate MCP action + IL.next().
// Runs in the page after core.js, which defines window.IL.
async () => {
    await IL.ready('[data-testid^="il:panel-header-compact"]');
    const ops = IL.ids()
        .filter(id => id.startsWith('panel-header-compact'))
        .map(id => ({op: 'hover', id}));
    return IL.planStart(ops, 'hosts-header');
};
