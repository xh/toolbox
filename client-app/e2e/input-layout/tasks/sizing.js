/* eslint-disable */
// Sizing page (/app/forms/inputLabSizing, /mobile/inputLabSizing): every input at rest, plus a
// sizing block that compares each input's root to the space its context gave it.
// Runs in the page after core.js, which defines window.IL and the helpers used here.
async () => {
    const ready = await IL.ready('[data-testid^="il:sz."]');
    // The desktop grid opens its editors once the grid is ready.
    if (location.pathname.startsWith('/app'))
        await IL.ready('[data-testid="il:sz.grid-editor.textArea"]');
    await wait(300);
    const page = location.pathname;
    const rest = await IL.measure({page});
    const r1 = v => Math.round(v * 10) / 10;
    const ancestors = function* (el) {
        for (let a = el.parentElement; a && a !== document.body; a = a.parentElement) yield a;
    };
    const inputs = {};
    const seen = {};
    // Every input root on the page, hidden ones too (a 0px-tall input is a finding), skipping
    // mobile FormField labels, which also carry xh-input.
    // A minimal FormField wraps its input in a tooltip target that also carries xh-input, so
    // skip that wrapper and take the input inside it.
    const isRoot = el =>
        !el.matches('.xh-input-label, .xh-tooltip-target') &&
        ![...ancestors(el)].some(a => a.matches('.xh-input') && !a.matches('.xh-tooltip-target'));
    const roots = [
        ...document.querySelectorAll('.tb-sz-host .xh-input, .ag-cell .xh-input')
    ].filter(isRoot);
    for (const root of roots) {
        let id = contextId(root);
        if (!id || !id.startsWith('sz.')) continue;
        seen[id] = (seen[id] || 0) + 1;
        if (seen[id] > 1) id = `${id} #${seen[id]}`;
        const host = root.closest('.tb-sz-host, .ag-cell');
        const cs = getComputedStyle(root),
            R = root.getBoundingClientRect(),
            H = host?.getBoundingClientRect();
        const hcs = host && getComputedStyle(host);
        const hostInnerW = host
            ? r1(
                  H.width -
                      parseFloat(hcs.paddingLeft) -
                      parseFloat(hcs.paddingRight) -
                      parseFloat(hcs.borderLeftWidth) -
                      parseFloat(hcs.borderRightWidth)
              )
            : null;
        const label = host?.querySelector(':scope > .tb-sz-label');
        const ff = root.closest('.xh-form-field');
        const base = host?.querySelector('.tb-sz-baseline');
        const m = rest.inputs[id],
            box = (/xh-input-label/.test(m?.cls ?? '') ? rest.inputs[`${id} #2`] : m)?.box;
        // The outermost element between the host (or FormField slot) and the root - eg. a wrapper.
        let outer = root;
        while (
            outer.parentElement &&
            !outer.parentElement.matches(
                '.tb-sz-host, .ag-cell, .xh-form-field__inner, .xh-toolbar, [class*="panel-header"], [class*="panel__header"]'
            )
        )
            outer = outer.parentElement;
        const O = outer.getBoundingClientRect();
        const out = {
            host: host ? {w: r1(H.width), innerW: hostInnerW, display: hcs.display} : null,
            labelW: label ? r1(label.getBoundingClientRect().width) : undefined,
            root: {
                w: r1(R.width),
                h: r1(R.height),
                display: cs.display,
                width: root.style.width || null,
                flex: cs.flex,
                minWidth: cs.minWidth,
                xInHost: H ? r1(R.left - H.left) : null
            },
            outer:
                outer !== root
                    ? {w: r1(O.width), h: r1(O.height), cls: outer.className.split(' ')[0]}
                    : undefined,
            boxW: box ? box.w : undefined,
            boxFillsRoot: box ? Math.abs(box.w - R.width) < 0.6 : undefined,
            rootFillsHost: H ? Math.abs(R.width - hostInnerW) < 0.6 : undefined
        };
        if (ff) {
            const F = ff.getBoundingClientRect();
            out.formField = {w: r1(F.width), display: getComputedStyle(ff).display};
        }
        if (base) {
            const b = base.getBoundingClientRect().bottom;
            out.baseline = {
                rootTopToBaseline: r1(b - R.top),
                rootBottomToBaseline: r1(R.bottom - b)
            };
        }
        inputs[id] = out;
    }
    return {ready, rest, sizing: {meta: {...rest.meta, variant: 'sizing'}, inputs}};
};
