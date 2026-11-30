/* eslint-disable */
// Compact panel-header hosts: their inputs at rest, each header's height, and every header button.
// Runs in the page after core.js, which defines window.IL.
async () => {
    await IL.ready('[data-testid^="il:panel-header-compact"]');
    const page = location.pathname;
    const all = await IL.measure({page, variant: 'compact panel headers'});
    const inputs = Object.fromEntries(
        Object.entries(all.inputs).filter(([k]) => k.startsWith('panel-header-compact'))
    );
    const headers = {},
        buttons = {};
    const r2 = v => Math.round(v * 100) / 100;
    const panels = document.querySelectorAll('[data-testid^="il-panel-panel-header-compact"]');
    for (const p of panels) {
        const id = p.getAttribute('data-testid').slice('il-panel-'.length);
        const h = p.querySelector('.xh-panel-header, [class*="panel__header"]');
        // Header buttons only: not the triggers or the edge buttons inside a hosted input.
        const btns = h
            ? [...h.querySelectorAll('.xh-button:not(.xh-button--as-input)')].filter(
                  b => !b.closest('[data-testid^="il:"]')
              )
            : [];
        const btn = btns[0];
        const hb = h?.getBoundingClientRect();
        // Every header button, keyed by its icon, for the header button size.
        btns.forEach((b, i) => {
            const cs = getComputedStyle(b),
                rb = b.getBoundingClientRect(),
                icon = b.querySelector('svg')?.getAttribute('data-icon') ?? 'text';
            buttons[`${id}.btn${i}.${icon}`] = {
                rect: {w: r2(rb.width), h: r2(rb.height)},
                fontSize: cs.fontSize,
                padding: cs.padding,
                top: r2(rb.top - hb.top),
                bottom: r2(hb.bottom - rb.bottom)
            };
        });
        headers[id] = h && {
            h: r2(hb.height),
            bg: getComputedStyle(h).backgroundColor,
            padding: getComputedStyle(h).padding,
            btn: btn && {
                h: r2(btn.getBoundingClientRect().height),
                color: getComputedStyle(btn).color
            },
            // Each input box against the header: overflow above/below in px (positive = sticks out).
            fit: Object.fromEntries(
                [...h.querySelectorAll('[data-testid^="il:"]')].map(el => {
                    const b = el.getBoundingClientRect();
                    return [
                        el.getAttribute('data-testid').slice(3),
                        {top: r2(hb.top - b.top), bottom: r2(b.bottom - hb.bottom), h: r2(b.height)}
                    ];
                })
            )
        };
    }
    return {
        headers,
        rest: {meta: all.meta, inputs},
        buttons: {meta: {...all.meta, variant: 'compact panel header buttons'}, inputs: buttons}
    };
};
