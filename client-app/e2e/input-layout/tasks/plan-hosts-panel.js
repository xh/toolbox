/* eslint-disable */
// Panel header Picker check: hover and open the header Pickers, plus the dialog-body Picker as a reference.
// Runs in the page after core.js, which defines window.IL.
async () => {
    await IL.ready('[data-testid^="il:"]');
    const ids = ['panel-header.picker', 'panel-header-intent.picker', 'dialog-body.picker'];
    return IL.planStart(
        ids.flatMap(id => [
            {op: 'hover', id},
            {op: 'openParked', id}
        ]),
        'hosts-panel'
    );
};
