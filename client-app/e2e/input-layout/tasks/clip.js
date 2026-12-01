/* eslint-disable */
// Clipped text on the current page: elements whose text overflows a box that hides it, and input
// fields whose value is wider than the field. Keyed by a context id plus the element's classes.
// Runs in the page after core.js.
async () => {
    await IL.ready();
    await wait(300);
    const out = {};
    const r1 = v => Math.round(v * 10) / 10;
    const ctx = el => {
        const lab = el.closest('[data-il-id]')?.getAttribute('data-il-id');
        const tid = el.closest('[data-testid]')?.getAttribute('data-testid');
        const cls = [...el.classList]
            .filter(c => /^(xh|tb|tbox|bp\d|ag)-/.test(c))
            .slice(0, 2)
            .join('.');
        return `${lab || tid || location.pathname}|${el.tagName.toLowerCase()}${cls ? '.' + cls : ''}`;
    };
    const add = (el, kind, need, have) => {
        let k = ctx(el);
        let n = 1;
        while (out[k]) k = `${ctx(el)} #${++n}`;
        out[k] = {
            kind,
            need: r1(need),
            have: r1(have),
            text: (el.value ?? el.textContent).trim().slice(0, 40)
        };
    };
    const canvas = document.createElement('canvas').getContext('2d');
    for (const el of document.body.querySelectorAll('*')) {
        if (!isVisible(el)) continue;
        const cs = getComputedStyle(el);
        if (
            el.matches('input:not([type=checkbox]):not([type=radio]):not([type=range]), textarea')
        ) {
            if (!el.value || el.matches('textarea')) continue;
            canvas.font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
            const need = canvas.measureText(el.value).width;
            const have = el.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
            if (need > have + 0.5) add(el, 'field', need, have);
            continue;
        }
        // Only elements with their own text node, so a clipped child is not reported twice.
        const ownText = [...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim());
        if (!ownText) continue;
        // Skip screen-reader-only text (1px boxes) and live data (the GitHub commits widget).
        if (el.clientWidth <= 1 || el.closest('.tb-github-widget')) continue;
        const hides = /hidden|clip/.test(cs.overflowX) || cs.textOverflow === 'ellipsis';
        if (hides && el.scrollWidth > el.clientWidth + 1)
            add(
                el,
                cs.textOverflow === 'ellipsis' ? 'ellipsis' : 'overflow',
                el.scrollWidth,
                el.clientWidth
            );
    }
    return {page: location.pathname, clipped: out};
};
