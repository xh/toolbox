/* eslint-disable */
// Forms page (/app/forms/inputLabForms, /mobile/inputLabForms): each FormField's label, slot and
// input widths, overflow past the field or panel, value clipping, and label to text alignment.
// Runs in the page after core.js.
async () => {
    await IL.ready('[data-testid^="il:fm."]');
    await wait(500);
    const r2 = v => Math.round(v * 100) / 100;
    const px = v => parseFloat(v) || 0;
    const canvas = document.createElement('canvas').getContext('2d');
    const textCenter = el => {
        const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
        let n;
        while ((n = w.nextNode())) {
            if (!n.textContent.trim()) continue;
            const r = document.createRange();
            r.selectNodeContents(n);
            const b = r.getBoundingClientRect();
            if (b.height) return (b.top + b.bottom) / 2;
        }
        return null;
    };
    const inputs = {};
    for (const ff of document.querySelectorAll('.xh-form-field[data-testid^="il:fm."]')) {
        const id = ff.getAttribute('data-testid').slice(3);
        const panelEl = ff.closest('.xh-panel[data-testid^="il:fm."]') || ff.closest('.xh-panel');
        const content = panelEl?.querySelector('.xh-panel__content') || panelEl;
        const F = ff.getBoundingClientRect(),
            P = content?.getBoundingClientRect();
        const label = ff.querySelector('.xh-form-field__label'),
            slot = ff.querySelector('.xh-form-field__inner');
        const root = [...(slot || ff).querySelectorAll('.xh-input')].find(
            e => !e.matches('.xh-tooltip-target, .xh-input-label')
        );
        const R = root?.getBoundingClientRect(),
            S = slot?.getBoundingClientRect(),
            L = label?.getBoundingClientRect();
        const rec = {
            ff: {w: r2(F.width), x: r2(F.left - (P?.left ?? 0))},
            label: label
                ? {w: r2(L.width), inline: ff.classList.contains('xh-form-field--inline')}
                : null,
            slot: S ? {w: r2(S.width)} : null,
            root: R
                ? {w: r2(R.width), h: r2(R.height), display: getComputedStyle(root).display}
                : null,
            collapsed: R ? R.width < 40 : undefined,
            overflowsField: R && S ? R.right > S.right + 0.5 : undefined,
            overflowsPanel: P
                ? F.right > P.right + 0.5 || (R && R.right > P.right + 0.5)
                : undefined
        };
        // Value clipping: a native field's value, else the shown text element.
        const field = root?.querySelector('input:not([type=hidden]):not([type=checkbox])');
        if (field && field.value) {
            const fs = getComputedStyle(field);
            canvas.font = `${fs.fontStyle} ${fs.fontWeight} ${fs.fontSize} ${fs.fontFamily}`;
            const need = canvas.measureText(field.value).width,
                have = field.clientWidth - px(fs.paddingLeft) - px(fs.paddingRight);
            if (need > have + 0.5) rec.clip = {need: r2(need), have: r2(have), value: field.value};
        } else if (root) {
            const t = [...root.querySelectorAll('*')].find(
                e =>
                    [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim()) &&
                    e.scrollWidth > e.clientWidth + 1 &&
                    /hidden|clip/.test(getComputedStyle(e).overflowX)
            );
            if (t)
                rec.clip = {
                    need: t.scrollWidth,
                    have: t.clientWidth,
                    value: t.textContent.trim().slice(0, 40)
                };
        }
        // Inline rows: label text center against the input's text center.
        if (rec.label?.inline && root) {
            const lc = textCenter(label);
            const ic = field
                ? (field.getBoundingClientRect().top + field.getBoundingClientRect().bottom) / 2
                : textCenter(root);
            if (lc != null && ic != null) rec.labelToTextCenter = r2(ic - lc);
        }
        inputs[id] = rec;
    }
    return {meta: {page: location.pathname, variant: 'forms'}, inputs};
};
