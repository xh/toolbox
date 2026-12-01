/* eslint-disable */
// Open GroupingChooser popover (opened by run.mjs): per row, the row rect, the Select's box paint
// and rect, and whether the remove button stays inside the row.
// Runs in the page after core.js, which defines window.IL.
async () => {
    await IL.ready('.xh-grouping-chooser__row');
    await IL.settle();
    const r2 = v => Math.round(v * 100) / 100;
    const inputs = {};
    document.querySelectorAll('.xh-grouping-chooser__row').forEach((row, i) => {
        const rr = row.getBoundingClientRect(),
            sel = row.querySelector('.xh-grouping-chooser__row__select'),
            box = sel?.querySelector('.xh-select__control') ?? sel,
            bb = box?.getBoundingClientRect(),
            cs = box && getComputedStyle(box),
            rm = row
                .querySelector('.xh-grouping-chooser__row__remove-btn')
                ?.getBoundingClientRect();
        inputs[`row${i}`] = {
            row: {w: r2(rr.width), h: r2(rr.height)},
            select: bb && {
                w: r2(bb.width),
                h: r2(bb.height),
                background: cs.backgroundColor,
                boxShadow: cs.boxShadow
            },
            removeOverflow: rm ? r2(rm.right - rr.right) : null
        };
    });
    return {rows: {meta: {page: location.pathname, variant: 'grouping chooser rows'}, inputs}};
};
