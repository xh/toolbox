/* eslint-disable */
// Measure a demo page: rest, then each rail toggle (Compact, Disabled) the page offers.
// Runs in the page after core.js, which defines window.IL.
async () => {
    const ready = await IL.ready();
    const page = location.pathname;
    const out = {ready, rest: await IL.measure({page})};
    for (const label of ['Compact', 'Disabled']) {
        const sw = IL.railSwitch(label);
        if (!sw || sw.checked) continue;
        sw.click();
        await IL.settle();
        await new Promise(r => setTimeout(r, 300));
        out[label.toLowerCase()] = await IL.measure({page, variant: label.toLowerCase()});
        sw.click();
        await IL.settle();
    }
    return out;
};
