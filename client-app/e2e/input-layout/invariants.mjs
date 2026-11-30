#!/usr/bin/env node
/* global console, process */
/**
 * Invariant checks for one run - properties the input system should hold on its own, whatever the
 * previous run looked like. Reads the i-*.json files the `inv` suite writes, and writes
 * invariants.md in the run folder.
 *
 * 1. Edge icons: an svg icon's content box (inside padding) is 1em tall, and the same glyph at the
 *    same font size renders at the same size in every input.
 * 2. Control gaps: the space between a Checkbox, Switch or Radio indicator and the text beside it
 *    (its label, or sibling text after a label-less control) is --xh-control-label-gap.
 * 3. Shared box metrics: at each lab density, every input matches TextInput's box height, text
 *    inset, left edge-to-icon and icon-to-text, and right edge-to-icon. ALLOW lists exceptions.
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
const files = readdirSync(dir).filter(f => /^i-.*\.json$/.test(f));
const load = f => JSON.parse(readFileSync(join(dir, f), 'utf8'));
const TOL = 0.5;
const near = (a, b) => typeof a === 'number' && typeof b === 'number' && Math.abs(a - b) <= TOL;

/**
 * Accepted exceptions to the box metrics, as [row pattern, metric, reason]. A row is
 * `<lab row>.<density>` with a `d:` or `m:` platform prefix.
 */
const ALLOW = [
    [/textArea/, 'h', 'TextArea is multi-line'],
    [/selectMulti/, 'insetStart', 'tags carry their own padding'],
    [/textInputTextBtns/, 'rightEdgeToIcon', 'text buttons take the button inset (phase 4 N1)']
];
const allowed = (row, metric) => ALLOW.find(([re, m]) => m === metric && re.test(row))?.[2];

const md = [`# Invariants - ${run}`, ''];
let failures = 0;
const section = (title, rows) => {
    failures += rows.length;
    md.push(`## ${title} - ${rows.length ? `${rows.length} FAIL` : 'pass'}`, '');
    rows.slice(0, 60).forEach(r => md.push(`- ${r}`));
    if (rows.length > 60) md.push(`- ... ${rows.length - 60} more`);
    md.push('');
};

// 1. Edge icons
const icons = files.flatMap(f => (load(f).icons ?? []).map(i => ({...i, file: f.slice(2, -5)})));
const notEm = icons.filter(i => !near(i.content.h, i.fontSize));
const byGlyph = new Map();
for (const i of icons) {
    const k = `${i.glyph} @ ${i.fontSize}px`;
    const size = `${Math.round(i.glyphBox.w * 2) / 2}x${Math.round(i.glyphBox.h * 2) / 2}`;
    if (!byGlyph.has(k)) byGlyph.set(k, new Map());
    const sizes = byGlyph.get(k);
    if (!sizes.has(size)) sizes.set(size, []);
    sizes.get(size).push(`${i.file} :: ${i.id}`);
}
const glyphRows = [];
for (const [k, sizes] of byGlyph) {
    if (sizes.size < 2) continue;
    const parts = [...sizes].map(([s, ids]) => `${s} (${ids.length}, eg. ${ids[0]})`);
    glyphRows.push(`${k}: ${parts.join('; ')}`);
}
// One line per distinct problem: glyph, font size, content box and padding.
const notEmGroups = new Map();
for (const i of notEm) {
    const k = `${i.glyph} @ ${i.fontSize}px: content ${i.content.w}x${i.content.h}, padding ${i.padding}`;
    if (!notEmGroups.has(k)) notEmGroups.set(k, []);
    notEmGroups.get(k).push(`${i.file} :: ${i.id}`);
}
section(
    `1a. Edge icon content box is 1em tall (${icons.length} icons)`,
    [...notEmGroups].map(([k, ids]) => `${k} - ${ids.length}x, eg. ${ids.slice(0, 2).join(', ')}`)
);
section('1b. Same glyph, same font size, same rendered size', glyphRows);

// 2. Control gaps
const controls = files.flatMap(f =>
    (load(f).controls ?? []).map(c => ({...c, file: f.slice(2, -5)}))
);
section(
    `2. Control indicator to text is --xh-control-label-gap (${controls.length} controls)`,
    controls
        .filter(c => !near(c.gap, c.want))
        .map(
            c =>
                `${c.file} :: ${c.id} (${c.kind}, ${c.labelled ? 'label' : 'sibling text'} "${c.text}" on the ${c.side}): gap ${c.gap}, want ${c.want}`
        )
);

// 3. Shared box metrics, per platform and density, against TextInput.
const boxRows = [];
for (const [p, f] of [
    ['d', 'i-d-inputLab.json'],
    ['m', 'i-m-inputLab.json']
]) {
    if (!existsSync(join(dir, f))) continue;
    const inputs = load(f).rest?.inputs ?? {};
    const densities = new Set(Object.keys(inputs).map(k => k.split('.')[1]));
    for (const d of densities) {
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
            const have = {
                h: m.box.h,
                insetStart: e.left?.length ? undefined : m.text?.insetStart,
                leftEdgeToIcon: e.left?.length ? e.leftEdgeToIcon : undefined,
                iconToText: e.left?.length ? e.iconToText : undefined,
                rightEdgeToIcon: e.right?.length ? e.rightEdgeToIcon : undefined
            };
            for (const [metric, v] of Object.entries(have)) {
                if (v == null || want[metric] == null || near(v, want[metric])) continue;
                const key = `${p}:${row}.${d}`,
                    why = allowed(key, metric);
                if (!why) boxRows.push(`${key} ${metric}: ${v}, TextInput ${want[metric]}`);
            }
        }
    }
}
section('3. Box metrics match TextInput at each density (lab, rest)', boxRows);

md.splice(2, 0, failures ? `**${failures} invariant failures.**` : '**All invariants pass.**', '');
writeFileSync(join(dir, 'invariants.md'), md.join('\n') + '\n');
console.log(md.join('\n'));
