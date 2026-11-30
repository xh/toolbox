/* eslint-disable */
// Invariant capture for the current page: every svg icon inside an input, and every Checkbox,
// Switch or Radio indicator with the text that follows it. invariants.mjs checks the results.
// Also measures the page's inputs at rest when the page is a lab, for the shared box metrics.
// Runs in the page after core.js.
async () => {
    await IL.ready();
    // The desktop sizing page opens its grid editors once the grid is ready.
    if (location.pathname === '/app/forms/inputLabSizing')
        await IL.ready('[data-testid="il:sz.grid-editor.textArea"]');
    await wait(300);
    const r2 = v => Math.round(v * 100) / 100;
    const px = v => parseFloat(v) || 0;
    const idOf = el => {
        const root = el.closest(ROOT_SEL) || el.closest('.ag-cell') || el;
        return contextId(root) || location.pathname;
    };

    // 1. Edge icons: svg content box (inside padding and border) and rendered glyph bounds.
    const icons = [];
    const roots = findRoots(document);
    // A transformed ancestor (eg. the Hosts page's scale(0.9)) scales rendered sizes, so skip it.
    const scaled = el => {
        for (let a = el; a && a !== document.body; a = a.parentElement) {
            // Only a scale matters, not a translate (mobile pages sit in translated frames).
            const m = getComputedStyle(a).transform.match(/^matrix\(([^,]+),[^,]+,[^,]+,([^,]+),/);
            if (m && (Math.abs(+m[1] - 1) > 0.001 || Math.abs(+m[2] - 1) > 0.001)) return true;
        }
        return false;
    };
    for (const root of roots) {
        if (scaled(root)) continue;
        for (const svg of root.querySelectorAll('svg')) {
            if (!isVisible(svg)) continue;
            const cs = getComputedStyle(svg),
                b = svg.getBoundingClientRect();
            const cw =
                    b.width -
                    px(cs.paddingLeft) -
                    px(cs.paddingRight) -
                    px(cs.borderLeftWidth) -
                    px(cs.borderRightWidth),
                ch =
                    b.height -
                    px(cs.paddingTop) -
                    px(cs.paddingBottom) -
                    px(cs.borderTopWidth) -
                    px(cs.borderBottomWidth);
            const shapes = [...svg.querySelectorAll('path, line, polyline, polygon, circle, rect')]
                .map(p => p.getBoundingClientRect())
                .filter(r => r.width || r.height);
            const g = shapes.length
                ? {
                      w:
                          Math.max(...shapes.map(r => r.right)) -
                          Math.min(...shapes.map(r => r.left)),
                      h:
                          Math.max(...shapes.map(r => r.bottom)) -
                          Math.min(...shapes.map(r => r.top))
                  }
                : {w: 0, h: 0};
            const cls = clsOf(svg);
            icons.push({
                id: idOf(svg),
                glyph:
                    svg.getAttribute('data-icon') ||
                    (cls.match(/fa-[\w-]+/g) || []).filter(
                        c => !/^fa-(fw|w-|lg|sm|xs)/.test(c)
                    )[0] ||
                    (svg.closest('[class*="indicator"]') ? 'indicator-svg' : 'svg'),
                where: clsOf(
                    svg.closest(
                        'button, [class*="indicator"], [class*="__icon"], .xh-input-group__edge, span, div'
                    )
                ).split(' ')[0],
                fontSize: px(cs.fontSize),
                content: {w: r2(cw), h: r2(ch)},
                padding: cs.padding,
                glyphBox: {w: r2(g.w), h: r2(g.h)}
            });
        }
    }

    // 2. Control gaps: indicator to the text after it, inside the control (its label) or after
    // it (a label-less control followed by sibling text, as in a tree grid cell).
    const controls = [];
    const gapPx = el => {
        const probe = document.createElement('div');
        probe.style.cssText =
            'position:absolute;visibility:hidden;width:var(--xh-control-label-gap)';
        el.appendChild(probe);
        const w = probe.getBoundingClientRect().width;
        probe.remove();
        return w;
    };
    const firstTextAfter = (start, within) => {
        const walker = document.createTreeWalker(within, NodeFilter.SHOW_TEXT);
        let n;
        while ((n = walker.nextNode())) {
            if (!n.textContent.trim()) continue;
            if (start.contains(n)) continue;
            if (start.compareDocumentPosition(n) & Node.DOCUMENT_POSITION_FOLLOWING) {
                const r = document.createRange();
                r.selectNodeContents(n);
                const rects = [...r.getClientRects()].filter(x => x.width);
                if (rects.length) return {rect: rects[0], text: n.textContent.trim().slice(0, 30)};
            }
        }
        return null;
    };
    for (const ctl of document.querySelectorAll('.xh-control')) {
        if (!isVisible(ctl) || scaled(ctl)) continue;
        const ind = ctl.querySelector('.xh-control__indicator');
        if (!ind) continue;
        const I = ind.getBoundingClientRect();
        const own = firstTextAfter(ind, ctl);
        const scope =
            ctl.closest('.ag-cell, .tb-input-lab__cell, td, .xh-form-field') || ctl.parentElement;
        const next = own || firstTextAfter(ctl, scope);
        if (!next) continue;
        // Only text on the indicator's line.
        if (next.rect.top > I.bottom || next.rect.bottom < I.top) continue;
        const rtl = getComputedStyle(ctl).direction === 'rtl';
        const leftSide = next.rect.right <= I.left + 0.5;
        controls.push({
            id: idOf(ctl),
            kind: (clsOf(ctl).match(/xh-control--(checkbox|switch|radio)/) || [])[1] || 'control',
            labelled: !!own,
            side: leftSide ? 'left' : 'right',
            text: next.text,
            gap: r2(leftSide ? I.left - next.rect.right : next.rect.left - I.right),
            want: r2(gapPx(ctl))
        });
    }

    const isLab = /inputLab$/.test(location.pathname);
    return {
        page: location.pathname,
        icons,
        controls,
        rest: isLab ? await IL.measure({page: location.pathname}) : undefined
    };
};
