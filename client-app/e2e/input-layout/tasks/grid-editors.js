/* eslint-disable */
// Grid editor lab (/app/forms/inputLabGrid): for each sizing mode, every open editor in row 0
// against its cell, and its text against the same column's cell text in row 1. Runs in the page
// after core.js. The harness passes the mode list as MODES.
async () => {
    const r2 = v => Math.round(v * 100) / 100;
    const px = v => parseFloat(v) || 0;
    const canvas = document.createElement('canvas').getContext('2d');
    const textRect = el => {
        const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
        let n;
        while ((n = w.nextNode())) {
            if (!n.textContent.trim()) continue;
            const r = document.createRange();
            r.selectNodeContents(n);
            const b = r.getBoundingClientRect();
            if (b.width)
                return {
                    left: b.left,
                    right: b.right,
                    cy: (b.top + b.bottom) / 2,
                    el: n.parentElement
                };
        }
        return null;
    };
    const out = {};
    for (const mode of ['tiny', 'compact', 'standard', 'large']) {
        window.ilGridMode(mode);
        await wait(400);
        for (let i = 0; i < 60; i++) {
            if (
                document.querySelectorAll('.ag-row[row-index="0"] .ag-cell-inline-editing')
                    .length >= 8
            )
                break;
            await wait(250);
        }
        await wait(300);
        const row0 = document.querySelector('.ag-row[row-index="0"]'),
            row1 = document.querySelector('.ag-row[row-index="1"]');
        if (!row0 || !row1) continue;
        // Park focus in the Number editor, so the Text editor (the reference) is measured at rest.
        row0.querySelector('.ag-cell[col-id="amount"] input')?.focus();
        await wait(200);
        for (const cell of row0.querySelectorAll('.ag-cell')) {
            const col = cell.getAttribute('col-id');
            const root = findRoots(cell)[0];
            if (!root) continue;
            const C = cell.getBoundingClientRect();
            const boxEl = findBox(root) || root,
                B = boxEl.getBoundingClientRect(),
                bcs = getComputedStyle(boxEl);
            const isControl = root.classList.contains('xh-control');
            const rec = {
                mode,
                col,
                rowH: r2(row0.getBoundingClientRect().height),
                cellH: r2(C.height),
                box: {
                    el: `${boxEl.tagName.toLowerCase()}.${clsOf(boxEl).split(' ')[0]}`,
                    topGap: r2(B.top - C.top),
                    bottomGap: r2(C.bottom - B.bottom),
                    leftGap: r2(B.left - C.left),
                    rightGap: r2(C.right - B.right),
                    h: r2(B.height),
                    boxShadow: bcs.boxShadow,
                    outline:
                        `${bcs.outlineWidth} ${bcs.outlineStyle} ${bcs.outlineColor} ${bcs.outlineOffset}`.replace(
                            /^0px none .*$/,
                            'none'
                        ),
                    border: bcs.border,
                    radius: bcs.borderRadius
                },
                control: isControl || undefined,
                focused: root.contains(document.activeElement) || undefined,
                // The grid's focused cell: its editor fills the cell, the others sit inset.
                cellFocused: cell.classList.contains('ag-cell-focus') || undefined
            };
            if (!isControl) {
                // Editor text: a native field's value, else the first text node (Select).
                const field = boxEl.matches('input')
                    ? boxEl
                    : boxEl.querySelector('input:not([type=hidden])');
                let t = null;
                if (field && field.value && field.getBoundingClientRect().width > 4) {
                    const fs = getComputedStyle(field),
                        F = field.getBoundingClientRect();
                    canvas.font = `${fs.fontStyle} ${fs.fontWeight} ${fs.fontSize} ${fs.fontFamily}`;
                    const tw = canvas.measureText(field.value).width;
                    const cl = F.left + px(fs.borderLeftWidth) + px(fs.paddingLeft),
                        cr = F.right - px(fs.borderRightWidth) - px(fs.paddingRight);
                    const right = fs.textAlign === 'right' || fs.textAlign === 'end';
                    const ct = F.top + px(fs.borderTopWidth) + px(fs.paddingTop),
                        cb = F.bottom - px(fs.borderBottomWidth) - px(fs.paddingBottom);
                    t = {
                        left: right ? cr - tw : cl,
                        right: right ? cr : cl + tw,
                        cy: (ct + cb) / 2,
                        align: fs.textAlign,
                        fontSize: fs.fontSize
                    };
                    rec.clip =
                        tw > cr - cl + 0.5
                            ? {need: r2(tw), have: r2(cr - cl), value: field.value}
                            : undefined;
                } else {
                    const tr = textRect(boxEl);
                    if (tr) {
                        t = {
                            left: tr.left,
                            right: tr.right,
                            cy: tr.cy,
                            align: getComputedStyle(tr.el).textAlign,
                            fontSize: getComputedStyle(tr.el).fontSize
                        };
                        rec.clip =
                            tr.el.scrollWidth > tr.el.clientWidth + 1
                                ? {
                                      need: tr.el.scrollWidth,
                                      have: tr.el.clientWidth,
                                      value: tr.el.textContent.trim()
                                  }
                                : undefined;
                    }
                }
                const refCell = row1.querySelector(`.ag-cell[col-id="${col}"]`),
                    rc = refCell && refCell.getBoundingClientRect(),
                    rt = refCell && textRect(refCell);
                if (t)
                    rec.text = {
                        x: r2(t.left - C.left),
                        endX: r2(C.right - t.right),
                        cy: r2(t.cy - C.top),
                        align: t.align,
                        fontSize: t.fontSize
                    };
                if (rt)
                    rec.ref = {
                        x: r2(rt.left - rc.left),
                        endX: r2(rc.right - rt.right),
                        cy: r2(rt.cy - rc.top),
                        align: getComputedStyle(refCell).textAlign,
                        fontSize: getComputedStyle(rt.el).fontSize
                    };
            }
            out[`${mode}.${col}`] = rec;
        }
    }
    window.ilGridMode('standard');
    return {meta: {page: location.pathname, variant: 'gridEditors'}, inputs: out};
};
