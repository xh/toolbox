/* eslint-disable */
// Any page: every button in every panel header, with its box and its clearance in the header.
// Keys are '<compact|std>:<panel title>.btn<n>.<icon>'. Buttons inside an input are left out.
// Runs in the page after core.js, which defines window.IL.
async () => {
    await IL.ready('.xh-panel-header');
    await IL.settle();
    const r2 = v => Math.round(v * 100) / 100;
    const inputs = {},
        seen = {};
    for (const h of document.querySelectorAll('.xh-panel-header')) {
        const hb = h.getBoundingClientRect();
        if (!hb.height) continue;
        const kind = h.classList.contains('xh-panel-header--compact') ? 'compact' : 'std',
            title = h.querySelector('.xh-panel-header__title')?.textContent.trim() || '(untitled)',
            base = `${kind}:${title}`;
        seen[base] = (seen[base] ?? 0) + 1;
        const key = seen[base] > 1 ? `${base} #${seen[base]}` : base;
        const btns = [...h.querySelectorAll('.xh-button:not(.xh-button--as-input)')].filter(
            b => !b.closest('.xh-input')
        );
        btns.forEach((b, i) => {
            const cs = getComputedStyle(b),
                rb = b.getBoundingClientRect(),
                icon = b.querySelector('svg')?.getAttribute('data-icon') ?? 'text';
            inputs[`${key}.btn${i}.${icon}`] = {
                headerH: r2(hb.height),
                rect: {w: r2(rb.width), h: r2(rb.height)},
                top: r2(rb.top - hb.top),
                bottom: r2(hb.bottom - rb.bottom),
                fontSize: cs.fontSize,
                padding: cs.padding,
                iconH: r2(b.querySelector('svg')?.getBoundingClientRect().height ?? 0)
            };
        });
    }
    return {buttons: {meta: {page: location.pathname, variant: 'panel header buttons'}, inputs}};
};
