#!/usr/bin/env node
/* global console, process */
/**
 * Invariant checks for one run - properties the input system should hold on its own, whatever the
 * previous run looked like. Reads the i-*.json files the `inv` suite writes (plus the sizing and
 * clip files when present), and writes invariants.md in the run folder.
 *
 * Each section is a gate (a failure is a regression), a check (a finding), or advisory. KNOWN
 * lists accepted failures with their reason. They are reported apart and never counted.
 *
 *   node invariants.mjs <run>
 */
import {existsSync, readdirSync, readFileSync, writeFileSync} from 'node:fs';
import {dirname, join} from 'node:path';
import {fileURLToPath} from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const RUNS = process.env.IL_RUNS_DIR ?? join(here, 'runs');
const run = process.argv[2];
if (!run) {
    console.error('usage: node invariants.mjs <run>');
    process.exit(2);
}
const dir = join(RUNS, run);
const has = f => existsSync(join(dir, f));
const load = f => JSON.parse(readFileSync(join(dir, f), 'utf8'));
const iFiles = readdirSync(dir).filter(f => /^i-.*\.json$/.test(f));
const TOL = 0.5;
const near = (a, b, tol = TOL) =>
    typeof a === 'number' && typeof b === 'number' && Math.abs(a - b) <= tol;

/** Accepted failures: [section number, pattern on the failure line, reason]. */
const KNOWN = [
    ['1a', /svg @ [\d.]+px: content 14x14/, 'react-select chip remove icon, predates the stack'],
    [
        '13b',
        / tiny\.amount(Narrow)?: text end \+2px/,
        'Number editor text sits 2px in from the cell text in tiny, for focus ring clearance'
    ],
    [
        '14a',
        / tiny\.\w+\.amount(Narrow)?: text end \+2px/,
        'Number editor text sits 2px in from the cell text in tiny, for focus ring clearance'
    ],
    [
        '13b',
        / compact\.(fullRow\.)?amountNarrow: text end \+1(\.\d+)?px/,
        "Narrow Number cell: the cell's own text overflows its padding, so the editor is right and the cell is off"
    ],
    [
        '14a',
        / compact\.(fullRow\.)?amountNarrow: text end \+1(\.\d+)?px/,
        "Narrow Number cell: the cell's own text overflows its padding, so the editor is right and the cell is off"
    ],
    [
        '14c',
        /dateCalendar: calendar opens to the/,
        'Date calendar opens beside the cell, with Anselm'
    ],
    [
        '14c',
        /dateCalendar: arrow keys stay in the text field/,
        'no calendar keyboard path, with Anselm'
    ],
    [
        '14d',
        /edit\.category: after typing and Escape the cell shows ""/,
        'Select cell blank after Escape, with Anselm'
    ],
    [
        '14d',
        /an invalid cell shows no flag after validateAsync/,
        'invalid flag waits for a re-render, with Anselm'
    ]
];

/** Accepted exceptions to the box metrics, as [row pattern, metric, reason]. */
const ALLOW = [
    [/textArea/, 'h', 'TextArea is multi-line'],
    [/selectMulti/, 'insetStart', 'tags carry their own padding'],
    [/textInputTextBtns/, 'rightEdgeToIcon', 'text buttons take the button inset (phase 4 N1)']
];
const allowed = (row, metric) => ALLOW.find(([re, m]) => m === metric && re.test(row))?.[2];

const md = [];
const totals = {gate: 0, check: 0, advisory: 0, known: 0};
const knownLines = [];
/** Report a section: kind is 'gate', 'check' or 'advisory'. Known failures move to their own list. */
const section = (num, kind, title, rows) => {
    const open = [];
    for (const r of rows) {
        const k = KNOWN.find(([n, re]) => n === num && re.test(r));
        if (k) knownLines.push(`${num}. ${r} - known: ${k[2]}`);
        else open.push(r);
    }
    totals[kind] += open.length;
    const label = kind === 'gate' ? 'GATE' : kind === 'advisory' ? 'advisory' : 'check';
    md.push(`## ${num}. ${title} [${label}] - ${open.length ? `${open.length} FAIL` : 'pass'}`, '');
    open.slice(0, 60).forEach(r => md.push(`- ${r}`));
    if (open.length > 60) md.push(`- ... ${open.length - 60} more`);
    md.push('');
};
const group = (items, keyFn, idFn) => {
    const m = new Map();
    for (const i of items) {
        const k = keyFn(i);
        if (!m.has(k)) m.set(k, []);
        m.get(k).push(idFn(i));
    }
    return [...m].map(([k, ids]) => `${k} - ${ids.length}x, eg. ${ids.slice(0, 2).join(', ')}`);
};
// The dark lab pass only feeds the per-theme edge check (6), so it is left out here.
const fromFiles = key =>
    iFiles
        .filter(f => f !== 'i-d-inputLab-dark.json' && !/^i-d-grid-/.test(f))
        .flatMap(f => (load(f)[key] ?? []).map(x => ({...x, file: f.slice(2, -5)})));
const labFile = p => (has(`i-${p}-inputLab.json`) ? load(`i-${p}-inputLab.json`) : null);

// 1. Edge icons
const icons = fromFiles('icons');
section(
    '1a',
    'check',
    `Edge icon content box is 1em tall (${icons.length} icons)`,
    group(
        icons.filter(i => !near(i.content.h, i.fontSize)),
        i =>
            `${i.glyph} @ ${i.fontSize}px: content ${i.content.w}x${i.content.h}, padding ${i.padding}`,
        i => `${i.file} :: ${i.id}`
    )
);
const byGlyph = new Map();
for (const i of icons) {
    const k = `${i.glyph} @ ${i.fontSize}px`,
        size = `${Math.round(i.glyphBox.w * 2) / 2}x${Math.round(i.glyphBox.h * 2) / 2}`;
    if (!byGlyph.has(k)) byGlyph.set(k, new Map());
    const sizes = byGlyph.get(k);
    if (!sizes.has(size)) sizes.set(size, []);
    sizes.get(size).push(`${i.file} :: ${i.id}`);
}
section(
    '1b',
    'check',
    'Same glyph, same font size, same rendered size',
    [...byGlyph]
        .filter(([, sizes]) => sizes.size > 1)
        .map(
            ([k, sizes]) =>
                `${k}: ${[...sizes].map(([s, ids]) => `${s} (${ids.length}, eg. ${ids[0]})`).join('; ')}`
        )
);

// 2. Control gaps.
const controls = fromFiles('controls');
// A block-level control aligned right puts its indicator at the far edge, so stacked options line
// up in a column - by design (Anselm), so it is skipped.
const farEdge = c => c.inline === false && c.alignRight;
section(
    '2',
    'check',
    `Control indicator to text is --xh-control-label-gap (${controls.length} controls)`,
    controls
        .filter(c => !farEdge(c) && !near(c.gap, c.want))
        .map(
            c =>
                `${c.file} :: ${c.id} (${c.kind}, ${c.labelled ? 'label' : 'sibling text'} "${c.text}" on the ${c.side}): gap ${c.gap}, want ${c.want}`
        )
);

// 3. Shared box metrics, per platform and density, against TextInput.
const boxRows = [];
for (const p of ['d', 'm']) {
    const inputs = labFile(p)?.rest?.inputs ?? {};
    for (const d of new Set(Object.keys(inputs).map(k => k.split('.')[1]))) {
        const ref = inputs[`textInput.${d}.rest`],
            refIcons = inputs[`textInputIcons.${d}.rest`];
        if (!ref) continue;
        const want = {
            h: ref.box?.h,
            insetStart: ref.text?.insetStart,
            leftEdgeToIcon: refIcons?.edges?.leftEdgeToIcon,
            iconToText: refIcons?.edges?.iconToText,
            rightEdgeToIcon: refIcons?.edges?.rightEdgeToIcon
        };
        for (const [id, m] of Object.entries(inputs)) {
            const [row, dd, state] = id.split('.');
            if (dd !== d || state !== 'rest' || m.mode === 'control' || !m.box) continue;
            const e = m.edges ?? {};
            const haveIt = {
                h: m.box.h,
                insetStart: e.left?.length ? undefined : m.text?.insetStart,
                leftEdgeToIcon: e.left?.length ? e.leftEdgeToIcon : undefined,
                iconToText: e.left?.length ? e.iconToText : undefined,
                rightEdgeToIcon: e.right?.length ? e.rightEdgeToIcon : undefined
            };
            for (const [metric, v] of Object.entries(haveIt)) {
                if (v == null || want[metric] == null || near(v, want[metric])) continue;
                const key = `${p}:${row}.${d}`;
                if (!allowed(key, metric))
                    boxRows.push(`${key} ${metric}: ${v}, TextInput ${want[metric]}`);
            }
        }
    }
}
section('3', 'check', 'Box metrics match TextInput at each density (lab, rest)', boxRows);

// 4. Vertical centering: shown text and edge icons centered in the box (lab, rest).
const centerRows = [];
for (const p of ['d', 'm']) {
    for (const [id, m] of Object.entries(labFile(p)?.rest?.inputs ?? {})) {
        if (!/\.rest$/.test(id) || m.mode === 'control' || !m.box || /textArea/.test(id)) continue;
        if (m.glyphs && !near(m.glyphs.dyCenter, 0))
            centerRows.push(`${p}:${id} text dyCenter ${m.glyphs.dyCenter}`);
        for (const side of ['left', 'right'])
            for (const it of m.edges?.[side] ?? [])
                if (!near(it.dyCenter, 0))
                    centerRows.push(
                        `${p}:${id} ${side} ${it.cls?.split(' ')[0]} dyCenter ${it.dyCenter}`
                    );
    }
}
section('4', 'check', 'Text and edge icons are vertically centered (lab, rest)', centerRows);

// 5. Toolbars: inputs and buttons share height and text center.
const tbRows = [];
for (const tb of fromFiles('toolbars')) {
    const ref =
        tb.items.find(i => i.kind === 'button' && i.text) ||
        tb.items.find(i => i.kind === 'button');
    // Multi-line inputs (TextArea, CodeInput) are taller by design.
    for (const it of tb.items.filter(
        i => i !== ref && !/textArea|codeInput|text-area|code-input/i.test(i.id)
    )) {
        const tag = `${tb.file} :: ${tb.id}${tb.compact ? ' (compact)' : ''}: ${it.kind} ${it.id}`;
        if (!near(it.h, ref.h)) tbRows.push(`${tag} height ${it.h}, button ${ref.id} ${ref.h}`);
        if (it.text && ref.text && it.text.fs === ref.text.fs && !near(it.text.c, ref.text.c))
            tbRows.push(`${tag} text center ${it.text.c}, button ${ref.id} ${ref.text.c}`);
    }
}
section('5', 'check', 'Inputs and buttons in a toolbar share height and text center', tbRows);

// 6. Focus ring and rest edge match TextInput, per theme and density (lab).
const edgeRows = [];
/**
 * The visible ring of a box: an inset outline (`Wpx solid C -Wpx`) draws above any shadow, else
 * the widest inset box-shadow, else a border. Triggers ring with an outline, other inputs with a
 * shadow - the same look, so only width, color and radius are compared.
 */
const ringOf = b => {
    if (!b) return null;
    const o = String(b.outline).match(/^([\d.]+)px solid (.+) (-?[\d.]+)px$/);
    if (o && +o[3] === -o[1]) return `${o[1]}px ${o[2]}`;
    // An outline drawn outside the box (positive offset) is a different ring.
    if (o) return `${o[1]}px ${o[2]} outside +${o[3]}px`;
    let best = null;
    for (const sh of String(b.boxShadow).split(/,(?![^(]*\))/)) {
        const m = sh.trim().match(/^(.+?) 0px 0px 0px ([\d.]+)px inset$/);
        if (m && (!best || +m[2] > best.w)) best = {w: +m[2], c: m[1]};
    }
    if (best) return `${best.w}px ${best.c}`;
    const bd = String(b.border)
        .split('|')[0]
        .trim()
        .match(/^([\d.]+)px solid (.+)$/);
    return bd && +bd[1] > 0 ? `${bd[1]}px ${bd[2]}` : 'none';
};
const edgeOf = b => b && `${ringOf(b)}, radius ${b.radius}`;
for (const [tag, f] of [
    ['d light', 'i-d-inputLab.json'],
    ['d dark', 'i-d-inputLab-dark.json'],
    ['m light', 'i-m-inputLab.json']
]) {
    if (!has(f)) continue;
    const {rest, focus} = load(f);
    const ri = rest?.inputs ?? {},
        fi = focus?.inputs ?? {};
    for (const d of new Set(Object.keys(ri).map(k => k.split('.')[1]))) {
        const ref = `textInput.${d}.rest`;
        if (!ri[ref]) continue;
        for (const [id, m] of Object.entries(ri)) {
            const [, dd, state] = id.split('.');
            if (dd !== d || state !== 'rest' || m.mode === 'control' || !m.box) continue;
            if (edgeOf(m.box) !== edgeOf(ri[ref].box))
                edgeRows.push(
                    `${tag} ${id} rest edge ${edgeOf(m.box)}, TextInput ${edgeOf(ri[ref].box)}`
                );
            if (fi[id] && fi[ref] && edgeOf(fi[id].box) !== edgeOf(fi[ref].box))
                edgeRows.push(
                    `${tag} ${id} focus ${edgeOf(fi[id].box)}, TextInput ${edgeOf(fi[ref].box)}`
                );
        }
    }
}
section(
    '6',
    'check',
    'Rest edge and focus ring match TextInput, per theme and density (lab)',
    edgeRows
);

// 7. Disabled and placeholder text: effective color matches TextInput's (lab).
const alphaOf = c => {
    const m = String(c).match(/\/\s*([\d.]+)\)$/) || String(c).match(/^rgba\([^)]*,\s*([\d.]+)\)$/);
    return m ? +m[1] : 1;
};
const baseOf = c =>
    String(c)
        .replace(/\s*\/\s*[\d.]+\)$/, ')')
        .replace(/^rgba\(([^,]+,[^,]+,[^,]+),\s*[\d.]+\)$/, 'rgb($1)');
const textRows = [];
for (const [p, f] of [
    ['d', 'i-d-inputLab.json'],
    ['m', 'i-m-inputLab.json']
]) {
    if (!has(f)) continue;
    const texts = load(f).texts ?? {};
    for (const [id, t] of Object.entries(texts)) {
        const [row, d, state] = id.split('.'),
            ref = texts[`textInput.${d}.${state}`];
        if (!ref || /radioInput|checkbox|switchInput/.test(row)) continue;
        const eff = x =>
            `${baseOf(x.color)} @ ${Math.round(alphaOf(x.color) * x.opacity * 100) / 100}`;
        if (eff(t) !== eff(ref)) textRows.push(`${p}:${id} ${eff(t)}, TextInput ${eff(ref)}`);
    }
}
section(
    '7',
    'check',
    'Disabled and placeholder text match TextInput (lab, effective color)',
    textRows
);

// 8. Gate: the inner box fills the root, and roots share one display type (sizing pages).
const fillRows = [];
for (const p of ['d', 'm']) {
    const f = `${p}-sizing-light.json`;
    if (!has(f)) continue;
    for (const [id, s] of Object.entries(load(f).sizing?.inputs ?? {})) {
        if (s.boxFillsRoot === false) fillRows.push(`${p}:${id} box ${s.boxW}, root ${s.root.w}`);
        // An input with a 16px side margin in a block or vbox keeps it on both sides.
        if (/sz\.ff-margin\./.test(id) && s.formField) {
            // In a FormField, the margin keeps the input inside the field's slot.
            if (s.root.w > s.formField.w - 32 + 1)
                fillRows.push(
                    `${p}:${id} root ${s.root.w} with 16px margins in a ${s.formField.w} field`
                );
        }
        if (/sz\.(block|vbox)-margin\./.test(id) && s.host?.w != null) {
            const right = s.host.w - s.root.xInHost - s.root.w,
                // Desktop DateInput keeps its format width in a stacking parent, so it only
                // needs room for its right margin.
                keepsWidth = p === 'd' && /\.dateInput$/.test(id),
                rightOk = keepsWidth ? right >= 16 - 1 : near(right, 16, 1);
            if (!near(s.root.xInHost, 16, 1) || !rightOk)
                fillRows.push(
                    `${p}:${id} margins ${s.root.xInHost} / ${Math.round(right * 10) / 10}, want 16 / 16`
                );
        }
        // An input never overflows its FormField or its host (deliberate minWidth cells aside).
        if (s.formField && s.root.w > s.formField.w + TOL)
            fillRows.push(`${p}:${id} root ${s.root.w} overflows its FormField ${s.formField.w}`);
        else if (
            s.host?.w != null &&
            !/minWidth-300/.test(id) &&
            s.root.xInHost + s.root.w > s.host.w + TOL
        )
            fillRows.push(`${p}:${id} root ends at ${s.root.xInHost + s.root.w}, host ${s.host.w}`);
        const want = 'flex';
        if (s.root.display !== want)
            fillRows.push(`${p}:${id} display ${s.root.display}, want ${want}`);
    }
}
section(
    '8',
    'gate',
    'Inner box fills the root, one display type, no overflow (sizing pages)',
    fillRows
);

// 9. Edge buttons fill the box height on desktop; mobile tap targets are at least box tall.
const btnRows = [];
for (const p of ['d', 'm']) {
    for (const [id, m] of Object.entries(labFile(p)?.rest?.inputs ?? {})) {
        if (!/\.rest$/.test(id) || m.mode === 'control' || !m.box || /textArea/.test(id)) continue;
        for (const side of ['left', 'right'])
            for (const it of m.edges?.[side] ?? []) {
                if (it.kind !== 'button' || !it.btn || !it.cls) continue;
                const ok = p === 'd' ? near(it.btn.h, m.box.h) : it.btn.h >= m.box.h - TOL;
                if (!ok)
                    btnRows.push(
                        `${p}:${id} ${side} ${it.cls?.split(' ')[0]} button ${it.btn.w}x${it.btn.h}, box h ${m.box.h}`
                    );
            }
    }
}
section('9', 'check', 'Edge buttons fill the box height (mobile: at least box tall)', btnRows);

// 10. Select and Picker menus: same gap below the trigger and option height, per density.
const menuRows = [];
if (has('i-d-menus.json')) {
    const {menus} = load('i-d-menus.json');
    for (const d of ['std', 'compact', 'sizeCompact', 'sizeLarge', 'compactStd']) {
        const s = menus[`select.${d}`],
            pk = menus[`picker.${d}`];
        if (s === null || pk === null) continue;
        if (!s?.open || !pk?.open) {
            menuRows.push(`${d}: menu did not open (select ${!!s?.open}, picker ${!!pk?.open})`);
            continue;
        }
        if (!near(s.gap, pk.gap)) menuRows.push(`${d}: gap select ${s.gap}, picker ${pk.gap}`);
        if (!near(s.itemH, pk.itemH))
            menuRows.push(`${d}: option height select ${s.itemH}, picker ${pk.itemH}`);
    }
}
section('10', 'check', 'Select and Picker menus share gap and option height (lab)', menuRows);

// 11. Font family: text inside inputs uses the app font (code editors excepted).
section(
    '11',
    'check',
    'Text inside inputs uses the app font family',
    group(
        fromFiles('fonts'),
        x => `${x.el} in ${x.family}`,
        x => `${x.file} :: ${x.id}`
    )
);

// 13. Grid editors, per sizing mode and theme: the box fills the cell height, editor text lines
// up with the cell text below it (x and center, within 1px), and every editor shares the text
// editor's insets and edge.
const gridFill = [],
    gridText = [],
    gridSpec = [],
    gridClip = [];
for (const theme of ['light', 'dark']) {
    const f = `i-d-grid-${theme}.json`;
    if (!has(f)) continue;
    const recs = load(f).inputs ?? {};
    for (const [key, r] of Object.entries(recs)) {
        const tag = `${theme} ${key}`;
        if (r.box.topGap > 1 || r.box.bottomGap > 1)
            gridFill.push(
                `${tag}: box ${r.box.h} in a ${r.cellH} cell, gaps ${r.box.topGap} top / ${r.box.bottomGap} bottom`
            );
        if (r.clip)
            gridClip.push(`${tag}: "${r.clip.value}" needs ${r.clip.need}px, has ${r.clip.have}px`);
        // Clipped values scroll inside their field, so their text position says nothing.
        if (r.control || !r.text || !r.ref || r.clip) continue;
        const right = /right|end/.test(r.ref.align);
        const dx = right ? r.text.endX - r.ref.endX : r.text.x - r.ref.x;
        if (Math.abs(dx) > 1)
            gridText.push(
                `${tag}: text ${right ? 'end' : 'start'} ${dx > 0 ? '+' : ''}${Math.round(dx * 100) / 100}px from the cell text`
            );
        const dy = r.text.cy - r.ref.cy;
        if (Math.abs(dy) > 1)
            gridText.push(
                `${tag}: text center ${dy > 0 ? '+' : ''}${Math.round(dy * 100) / 100}px from the cell text`
            );
    }
    // Shared spec: the most common inset and edge among the editors in each mode, leaving out the
    // focused editor and the grid's focused cell (whose editor fills the cell by design).
    const byMode = new Map();
    for (const [key, r] of Object.entries(recs)) {
        const inFocusedCell = r.cellFocused ?? /\.name$/.test(key);
        if (r.control || r.focused || inFocusedCell) continue;
        const mode = key.split('.')[0];
        if (!byMode.has(mode)) byMode.set(mode, []);
        byMode.get(mode).push([key, r]);
    }
    const specOf = r =>
        `insets ${r.box.topGap}/${r.box.rightGap}/${r.box.bottomGap}/${r.box.leftGap}, ${edgeOf(r.box)}`;
    for (const [, list] of byMode) {
        const counts = new Map();
        list.forEach(([, r]) => counts.set(specOf(r), (counts.get(specOf(r)) ?? 0) + 1));
        const common = [...counts].sort((a, b) => b[1] - a[1])[0][0];
        for (const [key, r] of list)
            if (specOf(r) !== common)
                gridSpec.push(`${theme} ${key}: ${specOf(r)}; most editors: ${common}`);
    }
}
section('13a', 'check', 'Grid editors fill the cell height', gridFill);
section(
    '13b',
    'check',
    'Grid editor text lines up with the cell text (x and center, 1px)',
    gridText
);
section(
    '13c',
    'check',
    'Grid editors share one inset and edge per mode (most common spec; focused cell excluded)',
    gridSpec
);
section('13d', 'advisory', 'Grid editor values fit their column', gridClip);

// 13e. Popup grid editors: anchored to the cell, the cell's width (or the width the app set),
// the editor fills the popup, TextArea keeps its resize handle and grows on a drag, Shift+Enter
// adds a line, and Enter commits.
const popRows = [];
const SET_W = {notesSized: 400, selectWide: 600};
const SET_H = {notesSized: 200, notes: 100};
for (const theme of ['light', 'dark']) {
    const f = `i-d-grid-popups-${theme}.json`;
    if (!has(f)) continue;
    for (const [key, r] of Object.entries(load(f).inputs ?? {})) {
        const col = key.split('.')[1],
            tag = `${theme} ${key}`;
        if (!r.open) {
            popRows.push(`${tag}: popup did not open`);
            continue;
        }
        if (!near(r.popDx, 0, 1) || !(r.popDy >= -1 && r.popDy <= r.cellH + 1))
            popRows.push(`${tag}: popup at ${r.popDx}, ${r.popDy} from the cell`);
        const wantW = SET_W[col] ?? r.cellW;
        if (!near(r.popW, wantW, 1.5)) popRows.push(`${tag}: popup ${r.popW} wide, want ${wantW}`);
        if (SET_H[col] && !near(r.popH, SET_H[col], 1.5))
            popRows.push(`${tag}: popup ${r.popH} tall, want ${SET_H[col]}`);
        if (!near(r.boxW, r.popW, 1.5) || (col !== 'selectWide' && !near(r.boxH, r.popH, 1.5)))
            popRows.push(`${tag}: editor ${r.boxW}x${r.boxH} in a ${r.popW}x${r.popH} popup`);
        if (!r.focusInEditor) popRows.push(`${tag}: focus is not in the editor when it opens`);
        if (/^notes/.test(col)) {
            if (r.resize !== 'vertical') popRows.push(`${tag}: resize ${r.resize}, want vertical`);
            if (!(r.dragGrewBox > 20))
                popRows.push(`${tag}: a 40px drag grew the textarea ${r.dragGrewBox}px`);
            if (!(r.dragGrewPopup > 20))
                popRows.push(`${tag}: a 40px drag grew the popup ${r.dragGrewPopup}px`);
        }
        if (col === 'config' && !r.lintShown)
            popRows.push(`${tag}: no lint marker on invalid JSON`);
        if (col !== 'selectWide') {
            if (r.shiftEnterKeepsEditing !== true)
                popRows.push(`${tag}: Shift+Enter ended the edit`);
            else if (r.shiftEnterNewLine !== true)
                popRows.push(
                    `${tag}: Shift+Enter did not add a line (ends "${r.shiftEnterNewLine}")`
                );
            if (r.enterCommits !== true) popRows.push(`${tag}: Enter did not end the edit`);
        }
    }
}
section('13e', 'check', 'Popup grid editors: anchor, size, fill, resize, keys', popRows);

// 14. Grid editing harness (the `grid` suite): per theme, editors against their cells in every
// sizing mode, single-cell and full-row; the Select menu and Date calendar; popup editors; and
// how edits start and end, Tab order, states and quickToggle.
const ghLayout = [],
    ghFocus = [],
    ghPop = [],
    ghBeh = [],
    ghClip = [];
for (const theme of ['light', 'dark']) {
    if (!has(`g-${theme}-layout.json`)) continue;
    const recs = load(`g-${theme}-layout.json`).layout.inputs;
    // The focus ring other inputs draw: the lab TextInput, same theme.
    const labFile = theme === 'light' ? 'i-d-inputLab.json' : 'i-d-inputLab-dark.json';
    const labF = has(labFile) ? load(labFile).focus?.inputs?.['textInput.std.rest'] : null;
    const specs = new Map();
    for (const [key, r] of Object.entries(recs)) {
        const [mode, style] = key.split('.'),
            tag = `${theme} ${key}`;
        if (r.control) continue;
        if (r.box.topGap > 1 || r.box.bottomGap > 1)
            ghLayout.push(
                `${tag}: box ${r.box.h} in a ${r.cellH} cell, gaps ${r.box.topGap} / ${r.box.bottomGap}`
            );
        if (r.clip)
            ghClip.push(`${tag}: "${r.clip.value}" needs ${r.clip.need}px, has ${r.clip.have}px`);
        if (r.text && r.ref && !r.clip) {
            const right = /right|end/.test(r.ref.align);
            const dx = right ? r.text.endX - r.ref.endX : r.text.x - r.ref.x,
                dy = r.text.cy - r.ref.cy;
            if (Math.abs(dx) > 1)
                ghLayout.push(
                    `${tag}: text ${right ? 'end' : 'start'} ${dx > 0 ? '+' : ''}${Math.round(dx * 100) / 100}px from the cell text`
                );
            if (Math.abs(dy) > 1)
                ghLayout.push(
                    `${tag}: text center ${dy > 0 ? '+' : ''}${Math.round(dy * 100) / 100}px from the cell text`
                );
        }
        // Focus ring: in single-cell mode the one open editor is focused.
        if (style === 'single' && r.focused && labF && ringOf(r.box) !== ringOf(labF.box))
            ghFocus.push(`${tag}: focus ${ringOf(r.box)}, TextInput ${ringOf(labF.box)}`);
        // Full-row spec: insets and edge of the unfocused editors, outside the focused cell.
        if (style === 'fullRow' && !r.focused && !r.cellFocused) {
            if (!specs.has(mode)) specs.set(mode, []);
            specs
                .get(mode)
                .push([
                    key,
                    `insets ${r.box.topGap}/${r.box.rightGap}/${r.box.bottomGap}/${r.box.leftGap}, ${edgeOf(r.box)}`
                ]);
        }
    }
    for (const [, list] of specs) {
        const counts = new Map();
        list.forEach(([, sp]) => counts.set(sp, (counts.get(sp) ?? 0) + 1));
        const common = [...counts].sort((a, b) => b[1] - a[1])[0][0];
        list.filter(([, sp]) => sp !== common).forEach(([k, sp]) =>
            ghLayout.push(`${theme} ${k}: ${sp}; most editors: ${common}`)
        );
    }
    for (const [key, p] of Object.entries(load(`g-${theme}-popovers.json`).popovers.inputs)) {
        const tag = `${theme} ${key}`;
        if (!p.open) {
            ghPop.push(`${tag}: did not open`);
            continue;
        }
        if (p.inViewport === false) ghPop.push(`${tag}: outside the viewport`);
        if (/selectMenu/.test(key)) {
            if (!near(p.dx, 0, 1) || p.gapBelow < -1 || p.gapBelow > 8)
                ghPop.push(`${tag}: menu at ${p.dx}, ${p.gapBelow} below the cell`);
            if (p.menuW < p.cellW - 1)
                ghPop.push(`${tag}: menu ${p.menuW} narrower than the column ${p.cellW}`);
            if (!p.arrowMovesActive)
                ghPop.push(`${tag}: ArrowDown does not move the active option`);
            if (p.filterOptions !== 'Charlie|Charlotte')
                ghPop.push(`${tag}: typing "Cha" leaves ${p.filterOptions}`);
            if (p.enterPicked !== 'Charlie') ghPop.push(`${tag}: Enter picked ${p.enterPicked}`);
        }
        if (/dateCalendar/.test(key)) {
            if (p.placement !== 'bottom')
                ghPop.push(
                    `${tag}: calendar opens to the ${p.placement} (dx ${p.dx}, dy ${p.dy}), not below the cell`
                );
            if (!p.arrowMovedDay)
                ghPop.push(
                    `${tag}: arrow keys stay in the text field (${p.arrowKeyFocus}), not the calendar`
                );
            if (p.escapeClosesCalendarOnly === false)
                ghPop.push(`${tag}: Escape closes the calendar and cancels the edit in one press`);
        }
        if (/popup\./.test(key)) {
            const want = /selectWide/.test(key) ? 600 : p.cellW - 1;
            if (!near(p.popW, want, 1.5)) ghPop.push(`${tag}: popup ${p.popW} wide, want ${want}`);
            if (!near(p.dy, 0, 1)) ghPop.push(`${tag}: popup ${p.dy} below the cell top`);
            if (!p.focusInEditor) ghPop.push(`${tag}: focus not in the editor`);
        }
    }
    const beh = load(`g-${theme}-behavior.json`).behavior.inputs;
    for (const [key, b] of Object.entries(beh)) {
        const tag = `${theme} ${key}`;
        if (/^edit\./.test(key)) {
            for (const k of [
                'dblclick',
                'enter',
                'f2',
                'typeToStart',
                'blurEnds',
                'singleClick',
                'escapeRestoresValue'
            ])
                if (b[k] !== true) ghBeh.push(`${tag}: ${k} ${b[k]}`);
            if (b.escapeRestoresText !== true)
                ghBeh.push(
                    `${tag}: after typing and Escape the cell shows "${b.escapeRestoresText}" (value restored: ${b.escapeRestoresValue})`
                );
            if (!/category/.test(key) && !b.blurCommitted)
                ghBeh.push(`${tag}: a click on another row did not commit the edit`);
        }
        if (key === 'enterDown' && (b.editing || b.focusRow !== '1'))
            ghBeh.push(`${tag}: Enter left focus on row ${b.focusRow}, editing ${b.editing}`);
        if (key === 'state.invalid' && !/danger/.test(b.flagAfterValidate))
            ghBeh.push(
                `${tag}: an invalid cell shows no flag after validateAsync (flag after an edit: ${b.flagAfterEdit})`
            );
        if (/^state\.(readonly|disabled)/.test(key) && (b.dblclick || b.f2 || b.enter))
            ghBeh.push(`${tag}: an edit started (${JSON.stringify(b)})`);
        if (key === 'quickToggle.clicks1' && !b.singleClickToggled)
            ghBeh.push(`${tag}: a single click did not toggle`);
        if (key === 'quickToggle.clicks2' && b.afterDblclick === b.startedValue)
            ghBeh.push(`${tag}: a double-click did not toggle`);
    }
}
section(
    '14a',
    'check',
    'Grid harness: editor box, text and spec against the cell, every mode',
    ghLayout
);
section('14b', 'check', 'Grid harness: focused editors draw the input focus ring', ghFocus);
section('14c', 'check', 'Grid harness: Select menu, Date calendar and popup editors', ghPop);
section(
    '14d',
    'check',
    'Grid harness: starting and ending edits, Enter down, states, quickToggle',
    ghBeh
);
section('14e', 'advisory', 'Grid harness: values fit their column', ghClip);

// 15. Validation and disabled states (lab), per theme and platform: a state box keeps its rest
// size and text position; every disabled box input shares one fill and one text color; a
// focused state input rings in its state color.
const stSize = [],
    stDisabled = [],
    stFocus = [];
const colorOfRing = r =>
    String(r)
        .replace(/^[\d.]+px /, '')
        .replace(/ outside .*$/, '');
for (const [tag, f] of [
    ['d light', 'i-d-inputLab.json'],
    ['d dark', 'i-d-inputLab-dark.json'],
    ['m light', 'i-m-inputLab.json']
]) {
    if (!has(f)) continue;
    const {rest, focus, texts} = load(f);
    const ri = rest?.inputs ?? {},
        fi = focus?.inputs ?? {};
    const fills = new Map(),
        colors = new Map();
    for (const [id, m] of Object.entries(ri)) {
        const [row, d, state] = id.split('.');
        if (m.mode === 'control' || !m.box) continue;
        if (/^(invalid|warning|info)$/.test(state)) {
            const r = ri[`${row}.${d}.rest`];
            if (r?.box) {
                const ins = x => x.text?.insetStart ?? x.glyphs?.insetStart;
                if (!near(m.box.h, r.box.h))
                    stSize.push(`${tag} ${id}: box h ${m.box.h}, rest ${r.box.h}`);
                if (ins(m) != null && ins(r) != null && !near(ins(m), ins(r)))
                    stSize.push(`${tag} ${id}: text inset ${ins(m)}, rest ${ins(r)}`);
                for (const k of ['leftEdgeToIcon', 'rightEdgeToIcon'])
                    if (
                        m.edges?.[k] != null &&
                        r.edges?.[k] != null &&
                        !near(m.edges[k], r.edges[k])
                    )
                        stSize.push(`${tag} ${id}: ${k} ${m.edges[k]}, rest ${r.edges[k]}`);
            }
            if (fi[id]?.box) {
                const edge = colorOfRing(ringOf(m.box)),
                    ring = colorOfRing(ringOf(fi[id].box));
                if (edge !== ring)
                    stFocus.push(`${tag} ${id}: focus ring ${ring}, state edge ${edge}`);
            }
        }
        if (state === 'disabled') {
            const fill = m.layers?.length ? m.layers[0].background : m.box.background;
            if (!fills.has(fill)) fills.set(fill, []);
            fills.get(fill).push(`${row}.${d}`);
            const t = texts?.[id];
            if (t) {
                const base = String(t.color).replace(/\s*\/\s*[\d.]+\)$/, ')');
                const eff = `${base} @ ${Math.round(alphaOf(t.color) * t.opacity * 100) / 100}`;
                if (!colors.has(eff)) colors.set(eff, []);
                colors.get(eff).push(`${row}.${d}`);
            }
        }
    }
    for (const [label, map] of [
        ['fill', fills],
        ['text color', colors]
    ])
        if (map.size > 1)
            stDisabled.push(
                `${tag} disabled ${label}: ${[...map].map(([v, ids]) => `${v} (${ids.length}, eg. ${ids.slice(0, 3).join(', ')})`).join('; ')}`
            );
}
section('15a', 'check', 'Validation states keep the rest box size and text position (lab)', stSize);
section(
    '15b',
    'check',
    'Disabled inputs share one fill and one text color per theme and platform (lab)',
    stDisabled
);
section('15c', 'check', 'A focused validation-state input rings in its state color (lab)', stFocus);

// 12. Advisory: value text clipped at the lab's default widths (narrow style cells excluded).
const clipRows = [];
for (const f of ['c-d-lab.json', 'c-m-inputLab.json'].filter(has)) {
    for (const [k, v] of Object.entries(load(f).clipped ?? {}))
        if (!/styleWidth/.test(k))
            clipRows.push(
                `${f.slice(2, -5)} :: ${k}: "${v.text}" needs ${v.need}px, has ${v.have}px`
            );
}
section('12', 'advisory', 'Value text fits at default widths (lab)', clipRows);

// 16. Row items stay in their row: a fill input beside a 30px button in a 120px row (Hosts
// flex-row cases). As the direct flex item, or in a `flex: 1` wrapper with `min-width: 0`, the
// button must stay in the row. In a plain `flex: 1` wrapper the input keeps its natural width and
// pushes the button out, as a native input does: advisory, recorded only.
const rowOf = re => {
    const rows = [];
    if (!has('d-hostsFlexRow-light.json')) return rows;
    for (const [id, r] of Object.entries(load('d-hostsFlexRow-light.json').rows?.inputs ?? {}))
        if (re.test(id) && r.btnOverflow > TOL)
            rows.push(
                `${id}: button sticks out ${r.btnOverflow}px past the ${r.rowW}px row (input ${r.inputW}px)`
            );
    return rows;
};
section(
    '16a',
    'gate',
    'A button beside a fill input stays in its row: direct flex item or min-width 0 wrapper (Hosts)',
    rowOf(/^flex-row-(direct|wrappedMinW0)\./)
);
section(
    '16b',
    'advisory',
    'A plain flex: 1 wrapper keeps its input at natural width, like a native input (Hosts)',
    rowOf(/^flex-row-wrapped\./)
);

// Header, known failures and far-edge controls.
const head = [
    `# Invariants - ${run}`,
    '',
    `**Gates: ${totals.gate} failures. Checks: ${totals.check}. Advisory: ${totals.advisory}. Known: ${knownLines.length}.**`,
    ''
];
const tail = [];
if (knownLines.length) {
    tail.push(`## Known failures - ${knownLines.length}, not counted`, '');
    group(
        knownLines,
        l => l.replace(/^([\d.ab]+)\. .* - known: (.*)$/, '$1: $2'),
        l => l.replace(/ - known: .*$/, '').replace(/^[\d.ab]+\. /, '')
    ).forEach(l => tail.push(`- ${l}`));
    tail.push('');
}
const out = [...head, ...md, ...tail].join('\n') + '\n';
writeFileSync(join(dir, 'invariants.md'), out);
console.log(out);
