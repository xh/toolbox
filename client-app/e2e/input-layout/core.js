/* eslint-disable */
/**
 * Input-layout measurement harness - browser side.
 *
 * Core of the harness - not loaded directly. `node build.mjs` wraps it into dist/*.js task files,
 * each a function for evaluate_script({sourcePath}). Every task first defines `window.IL`. Then call helpers with short inline snippets, e.g.
 *   evaluate_script({function: '() => IL.measure({page: "lab"})', filePath: 'runs/x/lab.json'})
 *
 * Every number is in CSS px, rounded to 0.01.
 */
const r2 = v => Math.round(v * 100) / 100;
const cs = el => getComputedStyle(el);
const rectOf = el => {
    const b = el.getBoundingClientRect();
    return {x: r2(b.left), y: r2(b.top), w: r2(b.width), h: r2(b.height)};
};
const isVisible = el => {
    if (!el.isConnected) return false;
    const b = el.getBoundingClientRect();
    if (b.width === 0 || b.height === 0) return false;
    const s = cs(el);
    return s.visibility !== 'hidden' && s.display !== 'none' && Number(s.opacity) > 0;
};
const clsOf = el => {
    const c = typeof el.className === 'string' ? el.className : el.className?.baseVal || '';
    return c
        .split(/\s+/)
        .filter(it => it.startsWith('xh-') || it.startsWith('bp6-') || it.startsWith('fa-'))
        .join(' ');
};
const isTransparent = c =>
    !c || c === 'transparent' || /rgba\(.*,\s*0\)$/.test(c) || /\/\s*0\)$/.test(c);
const borderOf = s =>
    ['Top', 'Right', 'Bottom', 'Left']
        .map(
            side =>
                `${s[`border${side}Width`]} ${s[`border${side}Style`]} ${s[`border${side}Color`]}`
        )
        .join(' | ');
const hasBorder = s =>
    ['Top', 'Right', 'Bottom', 'Left'].some(
        side => parseFloat(s[`border${side}Width`]) > 0 && s[`border${side}Style`] !== 'none'
    );
const paints = el => {
    const s = cs(el);
    return (
        !isTransparent(s.backgroundColor) || (s.boxShadow && s.boxShadow !== 'none') || hasBorder(s)
    );
};
const paintOf = el => {
    const s = cs(el);
    return {
        background: s.backgroundColor,
        backgroundImage: s.backgroundImage === 'none' ? undefined : s.backgroundImage,
        boxShadow: s.boxShadow,
        border: borderOf(s),
        outline:
            s.outlineStyle === 'none'
                ? 'none'
                : `${s.outlineWidth} ${s.outlineStyle} ${s.outlineColor} ${s.outlineOffset}`,
        radius: [
            s.borderTopLeftRadius,
            s.borderTopRightRadius,
            s.borderBottomRightRadius,
            s.borderBottomLeftRadius
        ].join(' '),
        opacity: s.opacity,
        cursor: s.cursor
    };
};

// Union rect of the visible text nodes under `el`, skipping svg and form fields.
const textRect = el => {
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, {
        acceptNode: n => {
            if (!n.textContent.trim()) return NodeFilter.FILTER_REJECT;
            const p = n.parentElement;
            if (!p || p.closest('svg') || !isVisible(p)) return NodeFilter.FILTER_REJECT;
            if (p.closest('[class*="a11yText"]')) return NodeFilter.FILTER_REJECT;
            // Text inside a button within the element (eg. "Cc" toggles in an input) is edge content.
            const btn = p.closest('button');
            if (btn && btn !== el && el.contains(btn)) return NodeFilter.FILTER_REJECT;
            return NodeFilter.FILTER_ACCEPT;
        }
    });
    let l = Infinity,
        t = Infinity,
        rr = -Infinity,
        b = -Infinity,
        text = '',
        el0 = null;
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
        const range = document.createRange();
        range.selectNodeContents(n);
        for (const q of range.getClientRects()) {
            if (!q.width) continue;
            l = Math.min(l, q.left);
            t = Math.min(t, q.top);
            rr = Math.max(rr, q.right);
            b = Math.max(b, q.bottom);
        }
        text += n.textContent;
        el0 = el0 || n.parentElement;
    }
    if (l === Infinity) return null;
    return {x: l, y: t, r: rr, b, text: text.trim().slice(0, 60), el: el0};
};

// Checkbox, switch and radio roots - not NumberInput's `xh-control-group`.
const isControl = el =>
    el.classList.contains('xh-control') ||
    /(^|\s)xh-(check-box|checkbox|switch-input|radio-input)(\s|$)/.test(clsOf(el));

// Pick the element that draws the input box: the largest painted element at least 18px
// tall within the root (ties go to the outermost). Returns null when nothing paints.
const findBox = root => {
    const cands = [root, ...root.querySelectorAll('*')].filter(el => {
        if (el.closest('svg') && el.tagName !== 'svg') return false;
        if (!isVisible(el) || !paints(el)) return false;
        const b = el.getBoundingClientRect();
        return b.height >= 18 && b.width >= 30;
    });
    let best = null,
        bestArea = 0;
    for (const el of cands) {
        const b = el.getBoundingClientRect(),
            a = b.width * b.height;
        if (a > bestArea + 1) {
            best = el;
            bestArea = a;
        }
    }
    return best;
};

const iconItems = (scope, box) => {
    // Icons: visible svgs and imgs. Buttons other than the box itself: their rect too.
    const boxB = box.getBoundingClientRect();
    const items = [];
    for (const el of scope.querySelectorAll('svg, img')) {
        if (el.parentElement?.closest('svg') || !isVisible(el)) continue;
        const b = el.getBoundingClientRect();
        const btn = el.closest('button, [role="button"], .xh-select__indicator');
        const inside = b.left >= boxB.left - 0.5 && b.right <= boxB.right + 0.5;
        // A button around the icon: inside the box (clear, edge buttons) or beside it (step buttons).
        const inBtn =
            btn && btn !== box && !btn.contains(box) && (box.contains(btn) || !inside) ? btn : null;
        items.push({
            kind: inBtn ? 'button' : 'icon',
            cls: clsOf(el),
            btnCls: inBtn ? clsOf(inBtn) : undefined,
            inside,
            x: r2(b.left - boxB.left),
            w: r2(b.width),
            h: r2(b.height),
            dyCenter: r2(b.top + b.height / 2 - (boxB.top + boxB.height / 2)),
            color: cs(el).color,
            btn: inBtn
                ? (() => {
                      const q = inBtn.getBoundingClientRect();
                      return {
                          x: r2(q.left - boxB.left),
                          w: r2(q.width),
                          h: r2(q.height),
                          dy: r2(q.top - boxB.top),
                          ...paintOf(inBtn)
                      };
                  })()
                : undefined,
            _l: b.left,
            _r: b.right
        });
    }
    // Text-only buttons inside the box (eg. "Cc" and ".*" toggles) - no svg, so not caught above.
    for (const btn of scope.querySelectorAll('button')) {
        if (btn === box || btn.contains(box) || !isVisible(btn) || btn.querySelector('svg'))
            continue;
        const b = btn.getBoundingClientRect();
        // Inside the box by rect - before phase 2 the box is the <input>, so not by DOM.
        if (
            b.left < boxB.left - 0.5 ||
            b.right > boxB.right + 0.5 ||
            b.top < boxB.top - 0.5 ||
            b.bottom > boxB.bottom + 0.5
        )
            continue;
        const t = textRect(btn);
        items.push({
            kind: 'textButton',
            cls: clsOf(btn),
            inside: true,
            text: btn.textContent.trim().slice(0, 10),
            x: r2(b.left - boxB.left),
            w: r2(b.width),
            h: r2(b.height),
            dyCenter: r2(b.top + b.height / 2 - (boxB.top + boxB.height / 2)),
            topInset: r2(b.top - boxB.top),
            bottomInset: r2(boxB.bottom - b.bottom),
            color: cs(btn).color,
            fontSize: cs(btn).fontSize,
            textInset: t ? r2(t.x - b.left) : undefined,
            btn: {x: r2(b.left - boxB.left), w: r2(b.width), h: r2(b.height), ...paintOf(btn)},
            _l: b.left,
            _r: b.right
        });
    }
    // react-select separators count as edge items too.
    for (const el of scope.querySelectorAll('.xh-select__indicator-separator')) {
        if (!isVisible(el)) continue;
        const b = el.getBoundingClientRect();
        items.push({
            kind: 'separator',
            cls: clsOf(el),
            inside: true,
            x: r2(b.left - boxB.left),
            w: r2(b.width),
            h: r2(b.height),
            dyCenter: r2(b.top + b.height / 2 - (boxB.top + boxB.height / 2)),
            color: cs(el).backgroundColor,
            _l: b.left,
            _r: b.right
        });
    }
    return items.sort((a, b) => a._l - b._l);
};

const measureControl = (root, id) => {
    const indicators = [
        ...root.querySelectorAll(
            '.xh-control__indicator, .xh-check-box__checkmark, .xh-switch-input__toggle, .xh-switch-input__handle, .xh-radio-input__indicator'
        )
    ].filter(isVisible);
    const rootB = root.getBoundingClientRect();
    const t = textRect(root);
    const out = {
        id,
        mode: 'control',
        cls: clsOf(root),
        rect: rectOf(root),
        indicators: indicators.map(el => {
            const b = el.getBoundingClientRect();
            const s = cs(el);
            const after = getComputedStyle(el, '::after'),
                before = getComputedStyle(el, '::before');
            return {
                cls: clsOf(el),
                x: r2(b.left - rootB.left),
                y: r2(b.top - rootB.top),
                w: r2(b.width),
                h: r2(b.height),
                ...paintOf(el),
                color: s.color,
                before:
                    before.content !== 'none'
                        ? {
                              bg: before.backgroundColor,
                              w: before.width,
                              h: before.height,
                              shadow: before.boxShadow,
                              left: before.left,
                              transform: before.transform
                          }
                        : undefined,
                after:
                    after.content !== 'none'
                        ? {
                              bg: after.backgroundColor,
                              w: after.width,
                              h: after.height,
                              shadow: after.boxShadow,
                              left: after.left,
                              transform: after.transform
                          }
                        : undefined
            };
        })
    };
    if (t) {
        out.text = {
            x: r2(t.x - rootB.left),
            w: r2(t.r - t.x),
            text: t.text,
            fontSize: cs(t.el).fontSize,
            color: cs(t.el).color,
            gapFromIndicator: indicators.length
                ? r2(t.x - indicators[0].getBoundingClientRect().right)
                : undefined
        };
    }
    return out;
};

const measureInput = (root, id) => {
    if (isControl(root) || root.querySelector(':scope .xh-control'))
        return measureControl(isControl(root) ? root : root.querySelector('.xh-control'), id);
    const box = findBox(root);
    const out = {id, cls: clsOf(root), rect: rectOf(root)};
    if (!box) {
        // Unpainted root, eg. a FormField readonly display: record its own rect, paint and text.
        const ro = root.querySelector('.xh-form-field__readonly-display') || root;
        const q = ro.getBoundingClientRect();
        out.box = null;
        out.unpainted = {
            el: `${ro.tagName.toLowerCase()}.${clsOf(ro)}`,
            ...rectOf(ro),
            ...paintOf(ro),
            padding: cs(ro).padding
        };
        const t = textRect(ro);
        if (t)
            out.glyphs = {
                insetStart: r2(t.x - q.left),
                insetEnd: r2(q.right - t.r),
                w: r2(t.r - t.x),
                text: t.text,
                fontSize: cs(t.el).fontSize,
                color: cs(t.el).color
            };
        return out;
    }
    const b = box.getBoundingClientRect();
    out.box = {el: `${box.tagName.toLowerCase()}.${clsOf(box)}`, ...rectOf(box), ...paintOf(box)};
    // Other painted layers sharing the box rect (eg. a container behind the input).
    out.layers = [root, ...root.querySelectorAll('*')]
        .filter(el => el !== box && isVisible(el) && paints(el))
        .filter(el => {
            const q = el.getBoundingClientRect();
            return (
                Math.abs(q.left - b.left) < 2 &&
                Math.abs(q.right - b.right) < 2 &&
                Math.abs(q.height - b.height) < 4
            );
        })
        .map(el => ({el: `${el.tagName.toLowerCase()}.${clsOf(el)}`, ...paintOf(el)}));

    // Text: a native field's content box, else the glyph extent of the text nodes.
    const field = box.matches('input, textarea')
        ? box
        : box.querySelector('input:not([type=hidden]):not([type=checkbox]), textarea');
    const fieldUsable = field && isVisible(field) && field.getBoundingClientRect().width > 20;
    const items = iconItems(root, box);
    if (fieldUsable) {
        const s = cs(field),
            q = field.getBoundingClientRect();
        const cl = q.left + parseFloat(s.borderLeftWidth) + parseFloat(s.paddingLeft);
        const cr = q.right - parseFloat(s.borderRightWidth) - parseFloat(s.paddingRight);
        const ph = getComputedStyle(field, '::placeholder');
        out.text = {
            mode: 'field',
            insetStart: r2(cl - b.left),
            insetEnd: r2(b.right - cr),
            fieldRect: {x: r2(q.left - b.left), w: r2(q.width), h: r2(q.height)},
            padding: `${s.paddingTop} ${s.paddingRight} ${s.paddingBottom} ${s.paddingLeft}`,
            fontSize: s.fontSize,
            fontFamily: s.fontFamily.split(',')[0],
            fontWeight: s.fontWeight,
            lineHeight: s.lineHeight,
            textAlign: s.textAlign,
            color: s.color,
            placeholderColor: field.placeholder ? ph.color : undefined,
            hasValue: !!field.value,
            value: field.value?.slice(0, 40),
            placeholder: field.placeholder || undefined
        };
        out.text._l = cl;
        out.text._r = cr;
    }
    // Glyph text (select value, trigger label) - also recorded for fields' siblings.
    const t = textRect(box);
    if (t) {
        const s = cs(t.el);
        out.glyphs = {
            insetStart: r2(t.x - b.left),
            insetEnd: r2(b.right - t.r),
            w: r2(t.r - t.x),
            dyCenter: r2((t.y + t.b) / 2 - (b.top + b.height / 2)),
            text: t.text,
            fontSize: s.fontSize,
            fontWeight: s.fontWeight,
            color: s.color
        };
        if (!out.text) {
            out.text = {
                mode: 'glyphs',
                insetStart: out.glyphs.insetStart,
                insetEnd: out.glyphs.insetEnd,
                fontSize: s.fontSize,
                color: s.color
            };
            out.text._l = t.x;
            out.text._r = t.r;
        }
    }

    // Edge layout: left items sit before the text start, right items after the text end.
    const tl = out.text?._l ?? b.left + b.width / 2,
        tr = out.text?._r ?? tl;
    const left = items.filter(it => it.inside && it._r <= tl + 0.5);
    const right = items.filter(it => it.inside && it._l >= tr - 0.5 && !left.includes(it));
    const mid = items.filter(it => it.inside && !left.includes(it) && !right.includes(it));
    const outside = items.filter(it => !it.inside);
    const gaps = arr => arr.slice(1).map((it, i) => r2(it._l - arr[i]._r));
    out.edges = {
        left: left.map(({_l, _r, ...it}) => it),
        right: right.map(({_l, _r, ...it}) => it),
        mid: mid.length ? mid.map(({_l, _r, ...it}) => it) : undefined,
        outside: outside.length
            ? outside.map(({_l, _r, ...it}) => ({...it, xFromBoxRight: r2(it.x - b.width)}))
            : undefined,
        leftEdgeToIcon: left.length ? r2(left[0]._l - b.left) : null,
        rightEdgeToIcon: right.length ? r2(b.right - right[right.length - 1]._r) : null,
        leftGaps: gaps(left),
        rightGaps: gaps(right),
        iconToText: left.length && out.text ? r2(tl - left[left.length - 1]._r) : null,
        textToIcon: right.length && out.text ? r2(right[0]._l - tr) : null,
        // Glyph-based icon-to-text, which differs from the field content box when the field pads.
        iconToGlyph: left.length && out.glyphs ? r2(t.x - left[left.length - 1]._r) : null
    };
    if (out.text) {
        delete out.text._l;
        delete out.text._r;
    }
    // Root-level state classes, useful when reading a diff.
    out.state = clsOf(root)
        .split(' ')
        .filter(c => /--|invalid|warning|info|disabled|focus|open|active|intent/.test(c));
    out.boxState = clsOf(box)
        .split(' ')
        .filter(c => /--/.test(c));
    return out;
};

// Stable id: lab cell id, else testId, else a demo context path. Duplicates get #n.
const contextId = el => {
    const lab = el.closest('[data-il-id]');
    if (lab) return lab.getAttribute('data-il-id');
    // Hosts page: inputs carry testId 'il:<host>.<input>'. A FormField may suffix it ('-input').
    const ilTid = el.closest('[data-testid^="il:"]') || el.querySelector('[data-testid^="il:"]');
    if (ilTid)
        return ilTid
            .getAttribute('data-testid')
            .slice(3)
            .replace(/-input$/, '');
    const tid = el.closest('[data-testid]')?.getAttribute('data-testid');
    const parts = [];
    const txt = (sel, scope) => scope?.querySelector(sel)?.textContent?.trim();
    const sec = el.closest('.tbox-demo-section');
    if (sec) {
        const h = sec.querySelector('.tbox-demo-section__header');
        const title = h
            ? [...h.childNodes]
                  .filter(n => !n.classList?.contains('tbox-demo-section__note'))
                  .map(n => n.textContent)
                  .join('')
                  .trim()
            : '';
        parts.push(title.slice(0, 30));
    }
    const row = el.closest('.tbox-demo-row');
    if (row) parts.push(txt('.tbox-demo-row__label', row));
    const frame = el.closest('.tbox-demo-frame');
    if (frame)
        parts.push(
            txt('.tbox-demo-frame__label', frame) ||
                txt('.tbox-demo-frame__info', frame)?.slice(0, 40)
        );
    // Mobile demo cards: card title, then the row label.
    const card = el.closest('.tb-card');
    if (card) parts.push(txt('.tb-card__title', card));
    const mrow = el.closest('[class*="-page__row"]');
    if (mrow)
        parts.push(
            [...mrow.children]
                .find(
                    c =>
                        /__label$/.test([...c.classList].join(' ')) ||
                        [...c.classList].some(k => k.endsWith('__label'))
                )
                ?.textContent?.trim()
        );
    const tb = el.closest('.xh-toolbar');
    if (tb) parts.push(tb.classList.contains('xh-toolbar--compact') ? 'tbar-compact' : 'tbar');
    const ff = el.closest('.xh-form-field');
    if (ff) parts.push('ff:' + (txt('.xh-form-field__label', ff) || ''));
    const agCell = el.closest('.ag-cell');
    if (agCell) parts.push('col:' + agCell.getAttribute('col-id'));
    if (tid) parts.push('tid:' + tid);
    const KIND_RE =
        /^xh-(text-input|number-input|text-area|date-input|select|picker|icon-picker|grouping-chooser|date-range-picker|search-input|control|check-box|switch-input|radio-input|input-group|segmented|button-group-input|intent-input|code-input|json-input|slider|filter-chooser|store-filter-field|grid-find-field)$/;
    const kindOf = e =>
        clsOf(e)
            .split(' ')
            .find(c => KIND_RE.test(c));
    const kind = kindOf(el) || [...el.querySelectorAll('*')].map(kindOf).find(Boolean) || 'input';
    parts.push(kind);
    return parts.filter(Boolean).join(' / ');
};

const ROOT_SEL =
    '.xh-input, .xh-grouping-chooser, .xh-date-range-picker, .xh-form-field__readonly-display';

const findRoots = (scope = document, includePortals = false) => {
    const all = [...scope.querySelectorAll(ROOT_SEL)].filter(isVisible);
    // Keep outermost roots, skip anything inside an open popover/menu portal.
    return all.filter(el => {
        const p = el.parentElement?.closest(ROOT_SEL);
        if (p && all.includes(p)) return false;
        if (
            !includePortals &&
            el.closest(
                '.xh-popover__content, .xh-popover-content, [role="dialog"]:not(.xh-login-panel *), .bp6-portal, .xh-menu'
            )
        )
            return false;
        // Toolbox chrome: demo option rails and sheets, the app bar.
        if (
            el.closest(
                '.tbox-wrapper__rail, .tb-example-screen__sheet-body, .tb-example-screen__peek, .xh-appbar'
            )
        )
            return false;
        return true;
    });
};

const meta = extra => ({
    url: location.pathname + location.search,
    theme: document.body.classList.contains('xh-dark') ? 'dark' : 'light',
    bodyCls: document.body.className,
    viewport: {w: innerWidth, h: innerHeight, dpr: devicePixelRatio},
    hoist: window.XH?.getEnv?.('hoistReactVersion') ?? window.XH?.appVersion,
    neutral: (() => {
        const s = cs(document.body);
        return {
            hue: s.getPropertyValue('--xh-neutral-hue').trim(),
            tint: s.getPropertyValue('--xh-neutral-tint').trim(),
            depth: s.getPropertyValue('--xh-neutral-depth').trim()
        };
    })(),
    at: new Date().toISOString(),
    ...extra
});

const byId = list => {
    const out = {},
        seen = {};
    for (const m of list) {
        let id = m.id;
        seen[id] = (seen[id] || 0) + 1;
        if (seen[id] > 1) id = `${id} #${seen[id]}`;
        m.id = id;
        out[id] = m;
    }
    return out;
};

const rootForId = id => {
    const cell = document.querySelector(`[data-il-id="${id}"]`);
    if (cell) return findRoots(cell)[0];
    return findRoots(document, true).find(
        r => contextId(r) === id || contextId(r) === id.replace(/ #\d+$/, '')
    );
};

const wait = ms => new Promise(r => setTimeout(r, ms));
// A lab cell id or Hosts testId, or null for a CSS selector (which may contain quotes).
const byIlId = id =>
    /^[\w.-]+$/.test(id)
        ? document.querySelector(`[data-il-id="${id}"], [data-testid="il:${id}"]`)
        : null;
// Popover content: the first option row or icon cell, the filter input and the footer.
const popoverContent = pop => {
    const box = (sel, extra = {}) => {
        const el = [...pop.querySelectorAll(sel)].find(isVisible);
        if (!el) return undefined;
        const s = cs(el),
            b = el.getBoundingClientRect();
        const t = textRect(el);
        return {
            cls: clsOf(el),
            w: r2(b.width),
            h: r2(b.height),
            fontSize: s.fontSize,
            lineHeight: s.lineHeight,
            padding: s.padding,
            textFontSize: t ? cs(t.el).fontSize : undefined,
            ...extra
        };
    };
    const out = {
        row: box('.xh-picker__option'),
        iconRow: box('.xh-icon-picker__row'),
        iconCell: box('[class*="xh-icon-picker__cell"], .xh-icon-picker__row > *'),
        filter: box(
            '.xh-picker__filter input, .xh-icon-picker__filter input, [class*="__filter"] input'
        ),
        footer: box('.xh-picker__footer, .xh-icon-picker__footer')
    };
    return Object.values(out).some(Boolean) ? out : undefined;
};
// Wait for running CSS transitions/animations under `el` (spinners excluded), max 1.5s.
const settle = async (el = document.body, max = 1500) => {
    await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
    const anims = (el.getAnimations ? el.getAnimations({subtree: true}) : []).filter(
        a => a.effect?.getTiming?.().iterations !== Infinity
    );
    if (anims.length)
        await Promise.race([Promise.allSettled(anims.map(a => a.finished)), wait(max)]);
    return anims.length;
};

window.IL = {
    /**
     * Measure every input root on the page (or within `scope`), keyed by stable id.
     * opts: {page, variant, state, scope (css), ids (array - limit to these)}
     */
    async measure(opts = {}) {
        await settle();
        const scope = opts.scope ? document.querySelector(opts.scope) : document;
        let roots = findRoots(scope, !!opts.includePortals);
        const list = roots.map(r => {
            const id = contextId(r);
            try {
                return measureInput(r, id);
            } catch (e) {
                return {id, error: String(e)};
            }
        });
        let inputs = byId(list);
        if (opts.ids)
            inputs = Object.fromEntries(
                Object.entries(inputs).filter(([k]) => opts.ids.includes(k))
            );
        return {
            meta: meta({page: opts.page, variant: opts.variant, state: opts.state || 'rest'}),
            inputs
        };
    },

    /** List ids on the page (for planning hover/open passes). */
    ids(filter) {
        const ids = Object.keys(byId(findRoots().map(r => ({id: contextId(r)}))));
        return filter ? ids.filter(id => new RegExp(filter).test(id)) : ids;
    },

    /** Focus each id's input in turn and measure it. Returns {meta, inputs} with state 'focus'. */
    async measureFocus(ids, opts = {}) {
        const inputs = {};
        for (const id of ids) {
            const root = rootForId(id);
            if (!root) {
                inputs[id] = {id, error: 'not found'};
                continue;
            }
            // Focus what a user tabs to: the field in the box, else the box itself if focusable.
            const box = findBox(root);
            const target =
                box?.querySelector('input:not([type=hidden]), textarea') ||
                (box?.matches('input, textarea, button, [tabindex]') ? box : null) ||
                root.querySelector('input:not([type=hidden]), textarea, button, [tabindex]') ||
                root;
            target.focus();
            await settle(root);
            try {
                inputs[id] = {
                    ...measureInput(root, id),
                    focusTarget: `${target.tagName.toLowerCase()}.${clsOf(target)}`,
                    activeIsTarget: document.activeElement === target
                };
            } catch (e) {
                inputs[id] = {id, error: String(e)};
            }
            target.blur();
        }
        await settle();
        return {meta: meta({page: opts.page, variant: opts.variant, state: 'focus'}), inputs};
    },

    /**
     * Hover/click probe. A single fixed, pointer-transparent element with a known accessible
     * name. MCP `hover`/`click` on it moves the real mouse to its center, which hits whatever
     * sits underneath - so we position it over the target first.
     */
    probe(id, where = 'center') {
        let p = document.getElementById('il-probe');
        if (!p) {
            p = document.createElement('button');
            p.id = 'il-probe';
            p.setAttribute('aria-label', 'il-probe');
            Object.assign(p.style, {
                position: 'fixed',
                width: '4px',
                height: '4px',
                padding: 0,
                border: 0,
                margin: 0,
                opacity: '0.01',
                pointerEvents: 'none',
                zIndex: 2147483647
            });
            document.body.appendChild(p);
        }
        if (id === 'park') {
            Object.assign(p.style, {left: '2px', top: innerHeight - 6 + 'px'});
            return 'parked';
        }
        const root = id.startsWith('css:') ? document.querySelector(id.slice(4)) : rootForId(id);
        if (!root) return 'not found: ' + id;
        const box = id.startsWith('css:') ? root : findBox(root) || root;
        box.scrollIntoView({block: 'center', inline: 'nearest'});
        const b = box.getBoundingClientRect();
        // Aim at the text area of the box, clear of edge buttons: 40% across, or the center.
        const x = where === 'center' ? b.left + b.width / 2 : b.left + Math.min(b.width * 0.4, 60);
        Object.assign(p.style, {left: x - 2 + 'px', top: b.top + b.height / 2 - 2 + 'px'});
        return {
            id,
            x: r2(x),
            y: r2(b.top + b.height / 2),
            under: (() => {
                const el = document.elementFromPoint(x, b.top + b.height / 2);
                return el ? `${el.tagName.toLowerCase()}.${clsOf(el)}` : null;
            })()
        };
    },

    /** Measure one id in its current (hover/open) state, plus any open popover's surface. */
    async measureOne(id, opts = {}) {
        const root = rootForId(id);
        if (!root) return {id, error: 'not found'};
        const settled = await settle(document.body);
        const m = measureInput(root, id);
        m.settledAnims = settled;
        const pop = document.querySelector('.xh-popover__content, .xh-popover-content');
        if (opts.popover && pop && isVisible(pop))
            m.popover = {rect: rectOf(pop), ...paintOf(pop), content: popoverContent(pop)};
        return {
            ...m,
            measuredState: opts.state,
            hoverMatches: root.matches(':hover') || !!root.querySelector(':hover')
        };
    },

    settle,

    /**
     * One step of a hover/open pass: measure `id` in its current state into the page-side
     * buffer, then aim the probe at `nextId` (or park it). Returns a short status only.
     */
    async step(id, state, nextId, opts = {}) {
        window.__ilBuf = window.__ilBuf || {};
        if (id)
            window.__ilBuf[`${id}@${state}`] = await this.measureOne(id, {
                state,
                popover: state.startsWith('open')
            });
        if (opts.escape) await this.escape();
        const p = nextId ? this.probe(nextId, opts.where || 'text') : this.probe('park');
        const m = id && window.__ilBuf[`${id}@${state}`];
        return {done: id, hover: m?.hoverMatches, pop: !!m?.popover, next: p?.under ?? p};
    },

    /**
     * Plan driver for hover/open passes. `planStart(ops)` takes [{op: 'hover'|'open'|'openParked', id}]
     * and aims the probe at the first target. Then the caller alternates: do the returned
     * `action` with MCP (hover or click the probe), then call `next()`, until `done`.
     * Results gather in the page buffer; save them with `flush()`.
     */
    planStart(ops, label) {
        window.__ilPlan = {ops, i: 0, sub: 0, label};
        window.__ilBuf = {};
        const op = ops[0];
        const p = this.probe(op.id, 'text');
        return {
            action: op.op === 'hover' ? 'hover' : 'click',
            i: 0,
            n: ops.length,
            id: op.id,
            under: p?.under ?? p
        };
    },

    async next() {
        const plan = window.__ilPlan;
        if (!plan) return {error: 'no plan'};
        const op = plan.ops[plan.i];
        const buf = window.__ilBuf;
        if (op.op === 'hover') {
            buf[`${op.id}@hover`] = await this.measureOne(op.id, {state: 'hover'});
        } else if (plan.sub === 0) {
            buf[`${op.id}@open`] = await this.measureOne(op.id, {state: 'open', popover: true});
            if (op.op === 'openParked') {
                plan.sub = 1;
                this.probe('park');
                return {
                    action: 'hover',
                    i: plan.i,
                    n: plan.ops.length,
                    id: op.id,
                    sub: 'park',
                    pop: !!buf[`${op.id}@open`].popover
                };
            }
            await this.escape();
        } else {
            buf[`${op.id}@open-parked`] = await this.measureOne(op.id, {
                state: 'open-parked',
                popover: true
            });
            plan.sub = 0;
            await this.escape();
        }
        const m =
            buf[
                `${op.id}@${op.op === 'hover' ? 'hover' : plan.sub ? 'open' : op.op === 'openParked' ? 'open-parked' : 'open'}`
            ];
        const status = {hover: m?.hoverMatches, pop: m?.popover ? true : undefined, err: m?.error};
        plan.i++;
        if (plan.i >= plan.ops.length) {
            this.probe('park');
            return {done: true, n: plan.ops.length, last: status};
        }
        const nop = plan.ops[plan.i];
        const p = this.probe(nop.id, 'text');
        return {
            action: nop.op === 'hover' ? 'hover' : 'click',
            i: plan.i,
            n: plan.ops.length,
            id: nop.id,
            under: p?.under ?? p,
            last: status
        };
    },

    /** Drain the page-side buffer, as {meta, inputs}, for saving with evaluate_script filePath. */
    flush(opts = {}) {
        const inputs = window.__ilBuf || {};
        window.__ilBuf = {};
        return {
            meta: meta({page: opts.page, variant: opts.variant, state: opts.state || 'mixed'}),
            inputs
        };
    },

    /** The checkbox input of a demo rail option (desktop Wrapper or mobile ExampleScreen), by label. */
    railSwitch(label) {
        const rows = [
            ...document.querySelectorAll('.tbox-wrapper__option, .tb-example-screen__option')
        ];
        const row = rows.find(
            r =>
                r
                    .querySelector(
                        '.tbox-wrapper__option-label-text, .tb-example-screen__option-label'
                    )
                    ?.textContent.trim() === label
        );
        return row?.querySelector('input[type=checkbox]') ?? null;
    },

    /**
     * Grid editors vs cell text. For each column of the editing row (default row 0) and a
     * reference row (default row 1): the cell's left padding, the editor's text start and the
     * reference cell's text start, both relative to the cell's left edge.
     */
    gridText(editRow = 0, refRow = 1) {
        const inputs = {};
        const cellsOf = i =>
            [...document.querySelectorAll(`.ag-row[row-index="${i}"] .ag-cell`)].filter(isVisible);
        const refCells = Object.fromEntries(
            cellsOf(refRow).map(c => [c.getAttribute('col-id'), c])
        );
        for (const cell of cellsOf(editRow)) {
            const col = cell.getAttribute('col-id');
            const cl = cell.getBoundingClientRect().left;
            const root = findRoots(cell)[0];
            const cr = cell.getBoundingClientRect().right;
            let editorTextX = null,
                editorTextEndX = null,
                mode = null;
            if (root) {
                const box = findBox(root) || root;
                const field = box.matches('input, textarea')
                    ? box
                    : box.querySelector('input:not([type=hidden]):not([type=checkbox]), textarea');
                if (field && isVisible(field) && field.getBoundingClientRect().width > 20) {
                    const fs = cs(field),
                        q = field.getBoundingClientRect();
                    editorTextX = r2(
                        q.left + parseFloat(fs.borderLeftWidth) + parseFloat(fs.paddingLeft) - cl
                    );
                    editorTextEndX = r2(
                        cr -
                            (q.right -
                                parseFloat(fs.borderRightWidth) -
                                parseFloat(fs.paddingRight))
                    );
                    mode = 'field';
                } else {
                    const t = textRect(box);
                    if (t) {
                        editorTextX = r2(t.x - cl);
                        editorTextEndX = r2(cr - t.r);
                        mode = 'glyphs';
                    }
                }
            }
            const ref = refCells[col];
            const rt = ref ? textRect(ref) : null;
            const refTextX = rt ? r2(rt.x - ref.getBoundingClientRect().left) : null;
            const refTextEndX = rt ? r2(ref.getBoundingClientRect().right - rt.r) : null;
            inputs[`col:${col}`] = {
                id: `col:${col}`,
                editor: root ? clsOf(root) : null,
                mode,
                editorTextX,
                refTextX,
                delta: editorTextX != null && refTextX != null ? r2(editorTextX - refTextX) : null,
                // From the cell's right edge, for right-aligned columns. A field's end is its
                // content box, since its value text is not measurable.
                editorTextEndX,
                refTextEndX,
                deltaEnd:
                    editorTextEndX != null && refTextEndX != null
                        ? r2(editorTextEndX - refTextEndX)
                        : null,
                cellPadL: cs(cell).paddingLeft,
                cellW: r2(cell.getBoundingClientRect().width),
                refAlign: ref
                    ? cs(ref.querySelector('.ag-cell-value, .xh-cell-inner') || ref).textAlign
                    : null
            };
        }
        return {meta: meta({page: location.pathname, variant: 'gridText'}), inputs};
    },

    /**
     * Keyboard pass. `kstart(ops)` runs a list of steps; each step may set up in the page
     * (focus an element, aim the probe), then names one real MCP action - `press` a key,
     * `type` text, `click` the probe - or none. Then `knext()` records the outcome under the
     * step's label and prepares the next step. Results gather as {meta, inputs}, so compare
     * can diff them like the visual runs. Op fields:
     *   label (record key), focus (css or lab id: focus it first), probe (css or id: aim the
     *   probe for a click), key, text, click (bool), target (css or id: record its value and
     *   state), tabOrder (n: record n Tab stops as one step each), shift (with tabOrder).
     */
    kstart(ops, label) {
        const expanded = [];
        for (const op of ops) {
            if (op.tabOrder) {
                for (let i = 0; i < op.tabOrder; i++)
                    expanded.push({
                        label: `${op.label}.${String(i + 1).padStart(3, '0')}`,
                        key: op.shift ? 'Shift+Tab' : 'Tab',
                        focus: i === 0 ? op.focus : undefined,
                        tabStep: true
                    });
            } else expanded.push(op);
        }
        window.__ilK = {ops: expanded, i: 0, label};
        window.__ilBuf = {};
        return this._kprep();
    },

    async knext() {
        const k = window.__ilK;
        if (!k) return {error: 'no kbd plan'};
        const op = k.ops[k.i];
        await this.settle(document.body, 800);
        await wait(120);
        window.__ilBuf[op.label] = this.kstate(op);
        k.i++;
        if (k.i >= k.ops.length)
            return {done: true, n: k.ops.length, last: this._kbrief(window.__ilBuf[op.label])};
        return {...this._kprep(), last: this._kbrief(window.__ilBuf[op.label])};
    },

    _kbrief(r) {
        return {
            active: r?.active?.id || r?.active?.desc,
            pop: r?.popoverOpen || undefined,
            menu: r?.selectMenuOpen || undefined
        };
    },

    _kprep() {
        const k = window.__ilK,
            op = k.ops[k.i];
        const el = sel => {
            if (!sel) return null;
            const cell = byIlId(sel);
            if (cell)
                return (
                    cell.querySelector(
                        'input:not([type=hidden]), textarea, button, [tabindex]:not([tabindex="-1"])'
                    ) || cell
                );
            return document.querySelector(sel);
        };
        if (op.focus) {
            const f = el(op.focus);
            if (f) {
                f.scrollIntoView({block: 'center'});
                f.focus();
            }
        }
        if (op.probe) {
            const isId = !op.probe.startsWith('css:') && byIlId(op.probe);
            this.probe(isId || op.probe.startsWith('css:') ? op.probe : 'css:' + op.probe, 'text');
        }
        const action = op.click ? 'click' : op.key ? 'press' : op.text != null ? 'type' : 'none';
        return {action, key: op.key, text: op.text, i: k.i, n: k.ops.length, label: op.label};
    },

    /** Describe the focused element. */
    kactive() {
        const a = document.activeElement;
        if (!a || a === document.body) return {desc: 'body'};
        const lab = a.closest('[data-il-id]')?.getAttribute('data-il-id');
        const tid = a.closest('[data-testid]')?.getAttribute('data-testid');
        const root = a.closest(ROOT_SEL);
        const s = cs(a);
        const box = root ? findBox(root) : null;
        return {
            desc: `${a.tagName.toLowerCase()}.${clsOf(a)}`.slice(0, 120),
            id:
                lab ||
                (tid?.startsWith('il:') ? tid.slice(3) : tid) ||
                (root ? contextId(root) : null),
            role: a.getAttribute('role') || undefined,
            tabIndex: a.tabIndex,
            inPopover: !!a.closest(
                '.xh-popover__content, .xh-popover-content, [role="dialog"], .xh-select__menu'
            ),
            inGrid: !!a.closest('.ag-root'),
            outline:
                s.outlineStyle === 'none'
                    ? 'none'
                    : `${s.outlineWidth} ${s.outlineStyle} ${s.outlineColor}`,
            ownShadow: s.boxShadow,
            boxShadow: box && box !== a ? cs(box).boxShadow : undefined,
            // A focused checkbox, switch or radio draws its ring on the indicator, not the input.
            indicator: (() => {
                const ind = a.closest('.xh-control')?.querySelector('.xh-control__indicator');
                if (!ind) return undefined;
                const st = cs(ind);
                return {
                    boxShadow: st.boxShadow,
                    outline:
                        st.outlineStyle === 'none'
                            ? 'none'
                            : `${st.outlineWidth} ${st.outlineStyle} ${st.outlineColor} ${st.outlineOffset}`
                };
            })(),
            text: (a.value ?? a.textContent ?? '').toString().trim().slice(0, 40)
        };
    },

    /** Record the page state after a step. */
    kstate(op = {}) {
        const out = {
            active: this.kactive(),
            focusDisabled: document.documentElement.classList.contains('xh-focus-disabled'),
            popoverOpen: [
                ...document.querySelectorAll('.xh-popover__content, .xh-popover-content')
            ].some(isVisible),
            selectMenuOpen: [...document.querySelectorAll('.xh-select__menu')].some(isVisible),
            gridEditing: [...document.querySelectorAll('.ag-cell-inline-editing')].map(c =>
                c.getAttribute('col-id')
            ),
            readout: [
                ...document.querySelectorAll(
                    '.tbox-demo-playground__value .tbox-demo-playground__code'
                )
            ].map(e => e.textContent.trim().slice(0, 80))[0]
        };
        if (op.tabStep) delete out.readout;
        if (op.target) {
            const cell = byIlId(op.target) || document.querySelector(op.target);
            if (cell) {
                const f = cell.querySelector('input:not([type=hidden]), textarea');
                const trig = cell.querySelector('.xh-button__text, .xh-select__single-value');
                const chk = cell.querySelector('input[type=checkbox], input[type=radio]:checked');
                out.target = {
                    value: f && f.type !== 'checkbox' && f.type !== 'radio' ? f.value : undefined,
                    checked: chk ? (chk.type === 'radio' ? chk.value : chk.checked) : undefined,
                    label: trig ? trig.textContent.trim().slice(0, 60) : undefined
                };
            }
        }
        return out;
    },

    /**
     * Tab order computed from the DOM: elements a Tab can reach, in sequence, within `scope`.
     * Cheap check of the whole page; the real-Tab steps then spot-check it.
     */
    tabbables(scope = '.xh-panel__content') {
        const root =
            [...document.querySelectorAll(scope)]
                .filter(isVisible)
                .sort((a, b) => b.scrollHeight - a.scrollHeight)[0] || document.body;
        const cand = [
            ...root.querySelectorAll('a[href], button, input, select, textarea, [tabindex]')
        ].filter(e => {
            if (e.disabled || e.tabIndex < 0 || e.type === 'hidden' || e.closest('[inert]'))
                return false;
            if (e.id === 'il-probe') return false;
            return isVisible(e) || (e.matches('input') && isVisible(e.parentElement));
        });
        const pos = cand.filter(e => e.tabIndex > 0).sort((a, b) => a.tabIndex - b.tabIndex),
            zero = cand.filter(e => e.tabIndex === 0);
        const list = [...pos, ...zero].map((e, i) => {
            const lab = e.closest('[data-il-id]')?.getAttribute('data-il-id');
            const tid = e.closest('[data-testid]')?.getAttribute('data-testid');
            return {
                i,
                id: lab || (tid?.startsWith('il:') ? tid.slice(3) : tid) || null,
                desc: `${e.tagName.toLowerCase()}.${clsOf(e)}`.slice(0, 80),
                role: e.getAttribute('role') || undefined
            };
        });
        // Buttons inside inputs that Tab must skip (tabIndex -1), for the record.
        const skipped = [...root.querySelectorAll('.xh-input button, .xh-input [role="button"]')]
            .filter(b => b.tabIndex < 0 && isVisible(b))
            .map(b => b.closest('[data-il-id]')?.getAttribute('data-il-id') || clsOf(b));
        return {
            meta: meta({variant: 'tabbables'}),
            inputs: Object.fromEntries(list.map(t => [`${String(t.i).padStart(4, '0')}`, t])),
            skippedCount: skipped.length,
            skipped: skipped.slice(0, 50)
        };
    },

    /** Close any open popover with an Escape keydown on the active element and document. */
    async escape() {
        const ev = () =>
            new KeyboardEvent('keydown', {
                key: 'Escape',
                code: 'Escape',
                keyCode: 27,
                bubbles: true
            });
        (document.activeElement || document.body).dispatchEvent(ev());
        document.dispatchEvent(ev());
        await wait(250);
        return !document.querySelector('.xh-popover__content, .xh-popover-content');
    },

    async setTheme(theme) {
        const dark = theme === 'dark';
        if (window.XH.darkTheme !== dark) window.XH.setTheme(theme);
        await wait(300);
        return document.body.classList.contains('xh-dark') ? 'dark' : 'light';
    },

    /** Set neutral seeds on body (inline style beats the theme rule). null clears. */
    setSeeds(seeds) {
        for (const k of ['hue', 'tint', 'depth']) {
            const v = seeds?.[k];
            if (v == null) document.body.style.removeProperty(`--xh-neutral-${k}`);
            else document.body.style.setProperty(`--xh-neutral-${k}`, String(v));
        }
        return meta().neutral;
    },

    /** Wait for the page to have input roots (and optional selector), then settle. */
    async ready(sel, timeout = 20000) {
        const t0 = performance.now();
        while (performance.now() - t0 < timeout) {
            if (
                window.XH?.appState === 'RUNNING' &&
                findRoots().length &&
                (!sel || document.querySelector(sel))
            )
                break;
            await wait(200);
        }
        await document.fonts.ready;
        await wait(400);
        return {roots: findRoots().length, ms: performance.now() - t0};
    },

    /** Tall viewport height for a full-content screenshot of the main scroll panel. */
    contentHeight(sel = '.xh-panel__content') {
        const els = [...document.querySelectorAll(sel)].filter(isVisible);
        const el = els.sort((a, b) => b.scrollHeight - a.scrollHeight)[0];
        if (!el) return innerHeight;
        return Math.ceil(innerHeight + (el.scrollHeight - el.clientHeight));
    }
};
