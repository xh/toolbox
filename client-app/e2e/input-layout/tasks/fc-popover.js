/* eslint-disable */
// Open FilterChooser popover (opened by run.mjs): its content against the trigger - offset, width
// and the content input's height. Reads window.IL_ARG for the key.
// Runs in the page after core.js, which defines window.IL.
async () => {
    await IL.ready('.xh-filter-chooser__content');
    await IL.settle();
    await new Promise(r => setTimeout(r, 300));
    const r2 = v => Math.round(v * 100) / 100;
    const key = window.IL_ARG;
    const host = document.querySelector(`[data-testid="il-fc:${key}"]`);
    const tr = host.querySelector('.xh-filter-chooser__trigger')?.getBoundingClientRect(),
        content = document.querySelector('.xh-filter-chooser__content'),
        cb = content.getBoundingClientRect(),
        input = content.querySelector('.xh-select__control, .xh-input');
    return {
        [key]: {
            triggerH: r2(tr.height),
            dx: r2(cb.left - tr.left),
            dy: r2(cb.top - tr.bottom),
            dw: r2(cb.width - tr.width),
            contentH: r2(cb.height),
            inputH: r2(input?.getBoundingClientRect().height ?? 0)
        }
    };
};
