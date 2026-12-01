/* eslint-disable */
// Any page: every button in a panel header or toolbar, plus each button tagged 'il-btn:<id>', with
// its box, font, padding and icon, and its clearance in its bar. Each bar records its height and
// text font. Triggers count when drawn as buttons. Edge buttons inside an input do not.
// Keys: '[dash-|dock-]<compact|std>:<header title>', 'tbar-<compact|std>:<context>' or 'btn:<id>', then
// '.bar' or '.btn<n>.<icon>'. Runs in the page after core.js, which defines window.IL.
async () => {
    await IL.ready('body');
    await IL.settle();
    const r2 = v => Math.round(v * 100) / 100;
    const inputs = {},
        seen = {};
    const isRowButton = b =>
        !b.classList.contains('xh-button--as-input') &&
        (!b.closest('.xh-input') || /__trigger/.test(b.className));
    const measureBtn = (b, bar) => {
        const cs = getComputedStyle(b),
            rb = b.getBoundingClientRect(),
            svg = b.querySelector('svg'),
            out = {
                rect: {w: r2(rb.width), h: r2(rb.height)},
                fontSize: cs.fontSize,
                padding: cs.padding,
                iconH: r2(svg?.getBoundingClientRect().height ?? 0)
            };
        // Icon to text gap, for buttons with both.
        const txt = [...b.querySelectorAll('span, .xh-button__text')].find(
            e => e.textContent.trim() && !e.querySelector('svg')
        );
        if (svg && txt)
            out.iconGap = r2(txt.getBoundingClientRect().left - svg.getBoundingClientRect().right);
        if (bar) {
            const hb = bar.getBoundingClientRect();
            out.top = r2(rb.top - hb.top);
            out.bottom = r2(hb.bottom - rb.bottom);
            out.left = r2(rb.left - hb.left);
            out.right = r2(hb.right - rb.right);
        }
        return out;
    };
    const iconOf = b => b.querySelector('svg')?.getAttribute('data-icon') ?? 'text';
    const addBar = (bar, base) => {
        seen[base] = (seen[base] ?? 0) + 1;
        const key = seen[base] > 1 ? `${base} #${seen[base]}` : base;
        const hb = bar.getBoundingClientRect();
        inputs[`${key}.bar`] = {h: r2(hb.height), fontSize: getComputedStyle(bar).fontSize};
        [...bar.querySelectorAll('.xh-button')].filter(isRowButton).forEach((b, i) => {
            inputs[`${key}.btn${i}.${iconOf(b)}`] = measureBtn(b, bar);
        });
    };
    for (const h of document.querySelectorAll('.xh-panel-header')) {
        if (!h.getBoundingClientRect().height) continue;
        const kind = h.classList.contains('xh-panel-header--compact') ? 'compact' : 'std',
            title = h.querySelector('.xh-panel-header__title')?.textContent.trim() || '(untitled)',
            // DashCanvas widget headers get their own prefix.
            pre = h.closest('.xh-dash-canvas') ? 'dash-' : '';
        addBar(h, `${pre}${kind}:${title}`);
    }
    for (const h of document.querySelectorAll('.xh-dock-view__header')) {
        if (!h.getBoundingClientRect().height) continue;
        const kind = h.classList.contains('xh-dock-view__header--compact') ? 'compact' : 'std',
            title =
                h.querySelector('.xh-dock-view__header__title')?.textContent.trim() || '(untitled)';
        addBar(h, `dock-${kind}:${title}`);
    }
    for (const t of document.querySelectorAll('.xh-toolbar')) {
        if (!t.getBoundingClientRect().height || t.closest('.xh-panel-header')) continue;
        const kind = t.classList.contains('xh-toolbar--compact') ? 'compact' : 'std',
            ctx =
                t.getAttribute('data-testid') ||
                t.querySelector('[data-testid^="il:"]')?.getAttribute('data-testid') ||
                t.querySelector('[data-il-id]')?.getAttribute('data-il-id') ||
                t.closest('.tb-input-lab__row')?.querySelector('.tb-input-lab__row-title')
                    ?.textContent ||
                'toolbar';
        addBar(t, `tbar-${kind}:${ctx}`);
    }
    for (const b of document.querySelectorAll('[data-testid^="il-btn:button-"]')) {
        inputs[`btn:${b.getAttribute('data-testid').slice(7)}`] = measureBtn(b, null);
    }
    return {buttons: {meta: {page: location.pathname, variant: 'row buttons'}, inputs}};
};
