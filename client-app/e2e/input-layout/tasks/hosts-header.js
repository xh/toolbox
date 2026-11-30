/* eslint-disable */
// Compact panel-header hosts: their inputs at rest, plus each header's height and its button.
// Runs in the page after core.js, which defines window.IL.
async () => {
    await IL.ready('[data-testid^="il:panel-header-compact"]');
    const page = location.pathname;
    const all = await IL.measure({page, variant: 'compact panel headers'});
    const inputs = Object.fromEntries(
        Object.entries(all.inputs).filter(([k]) => k.startsWith('panel-header-compact'))
    );
    const headers = {};
    for (const id of ['panel-header-compact', 'panel-header-compact-intent']) {
        const p = document.querySelector(`[data-testid="il-panel-${id}"]`);
        const h = p?.querySelector('.xh-panel-header, [class*="panel__header"]');
        const btn = h?.querySelector('.xh-button:not(.xh-button--as-input)');
        const hb = h?.getBoundingClientRect();
        headers[id] = h && {
            h: Math.round(hb.height * 100) / 100,
            bg: getComputedStyle(h).backgroundColor,
            padding: getComputedStyle(h).padding,
            btn: btn && {
                h: Math.round(btn.getBoundingClientRect().height * 100) / 100,
                color: getComputedStyle(btn).color
            },
            // Each input box against the header: overflow above/below in px (positive = sticks out).
            fit: Object.fromEntries(
                [...h.querySelectorAll('[data-testid^="il:"]')].map(el => {
                    const b = el.getBoundingClientRect();
                    return [
                        el.getAttribute('data-testid').slice(3),
                        {
                            top: Math.round((hb.top - b.top) * 100) / 100,
                            bottom: Math.round((b.bottom - hb.bottom) * 100) / 100,
                            h: Math.round(b.height * 100) / 100
                        }
                    ];
                })
            )
        };
    }
    return {headers, rest: {meta: all.meta, inputs}};
};
