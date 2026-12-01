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

    const labMeasures = async () => {
        const rest = await IL.measure({page: location.pathname});
        // Rest and validation-state cells: a state focus ring is checked against its edge.
        const ids = Object.keys(rest.inputs).filter(
            id => /\.(rest|invalid|warning|info)$/.test(id) && rest.inputs[id].box
        );
        const focus = await IL.measureFocus(ids, {page: location.pathname});
        return {rest, focus};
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
        const ccls = clsOf(ctl);
        controls.push({
            id: idOf(ctl),
            inline: /xh-control--inline/.test(ccls),
            alignRight: /xh-control--align-right/.test(ccls),
            kind: (clsOf(ctl).match(/xh-control--(checkbox|switch|radio)/) || [])[1] || 'control',
            labelled: !!own,
            side: leftSide ? 'left' : 'right',
            text: next.text,
            gap: r2(leftSide ? I.left - next.rect.right : next.rect.left - I.right),
            want: r2(gapPx(ctl))
        });
    }

    // 4. Font: every element with its own text inside an input uses the app font family.
    const appFont = getComputedStyle(document.body)
        .fontFamily.split(',')[0]
        .replace(/["']/g, '')
        .trim();
    const fonts = [];
    for (const root of roots) {
        if (scaled(root)) continue;
        for (const el of [root, ...root.querySelectorAll('*')]) {
            const own = [...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim());
            const field = el.matches('input, textarea');
            if (!own && !field) continue;
            if (!isVisible(el) || el.closest('.xh-code-input, .CodeMirror, .cm-editor')) continue;
            const fam = getComputedStyle(el).fontFamily.split(',')[0].replace(/["']/g, '').trim();
            if (fam !== appFont)
                fonts.push({
                    id: idOf(el),
                    el: `${el.tagName.toLowerCase()}.${clsOf(el).split(' ')[0]}`,
                    family: fam
                });
        }
    }

    // 5. Toolbars: input box heights and text centers beside button heights and text centers.
    const textCenter = el => {
        const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
        let n;
        while ((n = w.nextNode())) {
            if (!n.textContent.trim()) continue;
            const r = document.createRange();
            r.selectNodeContents(n);
            const b = r.getBoundingClientRect();
            if (b.height)
                return {
                    c: r2((b.top + b.bottom) / 2),
                    fs: getComputedStyle(n.parentElement).fontSize
                };
        }
        const f = el.querySelector('input');
        if (f && f.value) {
            const b = f.getBoundingClientRect();
            return {c: r2((b.top + b.bottom) / 2), fs: getComputedStyle(f).fontSize};
        }
        return null;
    };
    const toolbars = [];
    for (const tb of document.querySelectorAll('.xh-toolbar')) {
        if (!isVisible(tb) || scaled(tb)) continue;
        const items = [];
        for (const root of findRoots(tb)) {
            if (root.closest('.xh-toolbar') !== tb || root.classList.contains('xh-control'))
                continue;
            const box = root.querySelector('.xh-input-group, .xh-select__control, button') || root;
            const b = box.getBoundingClientRect();
            items.push({kind: 'input', id: idOf(root), h: r2(b.height), text: textCenter(box)});
        }
        for (const btn of tb.querySelectorAll('.xh-button')) {
            if (btn.closest(ROOT_SEL) || btn.closest('.xh-toolbar') !== tb || !isVisible(btn))
                continue;
            const b = btn.getBoundingClientRect();
            items.push({
                kind: 'button',
                id: (
                    btn.textContent.trim() || clsOf(btn.querySelector('svg') || btn).split(' ')[0]
                ).slice(0, 20),
                h: r2(b.height),
                text: textCenter(btn)
            });
        }
        if (items.some(i => i.kind === 'input') && items.some(i => i.kind === 'button'))
            toolbars.push({
                id: contextId(tb) || location.pathname,
                compact: tb.matches('.xh-toolbar--compact'),
                items
            });
    }

    // 6. Lab disabled and placeholder text: effective color, alpha and opacity of the shown text.
    const texts = {};
    for (const cell of document.querySelectorAll(
        '[data-il-id$=".disabled"], [data-il-id$=".empty"]'
    )) {
        const id = cell.getAttribute('data-il-id');
        const root = cell.querySelector(ROOT_SEL);
        if (!root || root.classList.contains('xh-control')) continue;
        const field = root.querySelector('input:not([type=hidden]), textarea');
        let el = null,
            color = null;
        if (field && (field.value || (id.endsWith('.empty') && field.placeholder))) {
            el = field;
            color = field.value
                ? getComputedStyle(field).color
                : getComputedStyle(field, '::placeholder').color;
        } else {
            const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
            let n;
            while ((n = w.nextNode())) if (n.textContent.trim()) break;
            if (n) {
                el = n.parentElement;
                color = getComputedStyle(el).color;
            }
        }
        if (!el) continue;
        let opacity = 1;
        for (let a = el; a && a !== cell; a = a.parentElement)
            opacity *= +getComputedStyle(a).opacity;
        texts[id] = {color, opacity: r2(opacity)};
    }

    const isLab = /inputLab$/.test(location.pathname);
    return {
        page: location.pathname,
        icons,
        controls,
        fonts,
        toolbars,
        texts,
        ...(isLab ? await labMeasures() : {})
    };
};
