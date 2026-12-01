/* eslint-disable */
// Inline editing page: turn on full-row editing and aim the probe at the first data row.
// Then: snapshot, MCP click (dblClick: true) on the probe, and measure with variant 'editing'.
// Runs in the page after core.js, which defines window.IL.
async () => {
    await IL.ready('.ag-row');
    const sw = IL.railSwitch('Full-row editing');
    if (sw && !sw.checked) {
        sw.click();
        await IL.settle();
        await new Promise(r => setTimeout(r, 500));
    }
    const cell = '.ag-row[row-index="0"] .ag-cell[col-id="name"]';
    return {fullRow: sw?.checked, probe: IL.probe('css:' + cell)};
};
