#!/usr/bin/env node
/* global console, process */
// Coverage and "looks off" checks for one run.   node summary.mjs <run> [--out file.md]
// Writes runs/<run>/summary.md and prints it.
import {existsSync, readdirSync, readFileSync, statSync, writeFileSync} from 'node:fs';
import {basename, dirname, join, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
// Run folders: $IL_RUNS_DIR, else ./runs beside this file.
const RUNS = process.env.IL_RUNS_DIR ?? join(here, 'runs');
const arg = process.argv[2];
if (!arg) {
    console.error('usage: node summary.mjs <run>');
    process.exit(2);
}
const dir = existsSync(arg) && statSync(arg).isDirectory() ? resolve(arg) : join(RUNS, arg);
const outI = process.argv.indexOf('--out');
const out = outI > 0 ? resolve(process.argv[outI + 1]) : join(dir, 'summary.md');

const files = readdirSync(dir)
    .filter(f => f.endsWith('.json') && !f.startsWith('compare-'))
    .sort();
const blocksOf = j =>
    j.inputs ? {main: j} : Object.fromEntries(Object.entries(j).filter(([, v]) => v?.inputs));
const md = [`# Run summary: ${basename(dir)}`, ''];
const issues = {};
const add = (cat, line) => (issues[cat] = issues[cat] || []).push(line);
const paintKey = b => (b ? [b.background, b.boxShadow, b.border, b.outline].join(' ; ') : 'none');
const r1 = v => Math.round(v * 10) / 10;

md.push('## Coverage', '', '| File | Block | Inputs | Errors | No box |', '|---|---|---|---|---|');
for (const f of files) {
    const blocks = blocksOf(JSON.parse(readFileSync(join(dir, f), 'utf8')));
    for (const [bk, b] of Object.entries(blocks)) {
        const vals = Object.values(b.inputs);
        const errs = vals.filter(v => v.error);
        const nobox = vals.filter(v => !v.error && v.mode !== 'control' && !v.box && !v.unpainted);
        md.push(`| ${f} | ${bk} | ${vals.length} | ${errs.length} | ${nobox.length} |`);
        errs.slice(0, 5).forEach(v => add('Errors', `${f}/${bk} ${v.id}: ${v.error}`));
        nobox.slice(0, 5).forEach(v => add('No box found', `${f}/${bk} ${v.id} (${v.cls})`));

        for (const v of vals) {
            if (v.error || v.mode === 'control') continue;
            const where = `${f.replace('.json', '')}/${bk} ${v.id}`;
            const bx = v.box;
            if (bx && /^[1-9]/.test(bx.border) && !/disabled/.test(v.id))
                add(
                    'Box draws a border (shifts layout, per the plan no state should)',
                    `${where}: ${bx.border.split(' | ')[0]}`
                );
            const e = v.edges;
            if (
                e?.leftEdgeToIcon != null &&
                e?.rightEdgeToIcon != null &&
                Math.abs(e.leftEdgeToIcon - e.rightEdgeToIcon) > 0.5
            )
                add(
                    'Edge insets differ left vs right',
                    `${where}: left ${e.leftEdgeToIcon} / right ${e.rightEdgeToIcon}`
                );
            for (const it of [...(e?.left || []), ...(e?.right || [])])
                if (Math.abs(it.dyCenter) > 0.5)
                    add(
                        'Edge item off vertical center (>0.5px)',
                        `${where}: ${it.cls || it.kind} dy ${it.dyCenter}`
                    );
            if (
                e?.left?.length &&
                v.text?.mode === 'field' &&
                e.iconToText != null &&
                Math.abs(e.iconToText - (e.leftEdgeToIcon ?? 0)) > 3 &&
                bk === 'rest'
            )
                add(
                    'Icon-to-text gap vs edge inset (info)',
                    `${where}: edge ${e.leftEdgeToIcon}, icon-to-text ${e.iconToText}`
                );
        }
    }
}
md.push('');

// Lab-specific state checks, from d-lab-* / m-lab-* rest blocks.
for (const f of files.filter(f => /-lab-(dark|light)\.json$/.test(f))) {
    const j = JSON.parse(readFileSync(join(dir, f), 'utf8'));
    const rest = j.rest?.inputs || {};
    const focus = j.focus?.inputs || {};
    const theme = f.match(/(dark|light)/)[1];
    for (const [id, v] of Object.entries(rest)) {
        const [row, dens, state] = id.split('.');
        const base = rest[`${row}.${dens}.rest`];
        if (!base || v.error || base.error) continue;
        if (['invalid', 'warning', 'info'].includes(state) && v.box && base.box) {
            if (paintKey(v.box) === paintKey(base.box))
                add(`Validation state not shown on the box (${theme})`, `${f} ${id}`);
            if (Math.abs(v.box.w - base.box.w) > 0.5)
                add(
                    `Width differs from rest (${theme})`,
                    `${f} ${id}: ${base.box.w} -> ${v.box.w}`
                );
            if (Math.abs(v.box.h - base.box.h) > 0.1)
                add(
                    `Height differs from rest (${theme})`,
                    `${f} ${id}: ${base.box.h} -> ${v.box.h}`
                );
            if (v.text && base.text && Math.abs(v.text.insetStart - base.text.insetStart) > 0.1)
                add(
                    `Text inset differs from rest (${theme})`,
                    `${f} ${id}: ${base.text.insetStart} -> ${v.text.insetStart}`
                );
        }
        if (
            state === 'rest' &&
            focus[id] &&
            v.box &&
            focus[id].box &&
            paintKey(v.box) === paintKey(focus[id].box)
        )
            add(`No focus change on the box (${theme})`, `${f} ${id}`);
        if (
            state === 'rest' &&
            dens === 'compact' &&
            v.box &&
            v.text &&
            v.edges?.leftEdgeToIcon != null &&
            Math.abs(v.edges.leftEdgeToIcon - (v.text.insetStart ?? 0)) > 0.5 &&
            !v.edges.left.length
        )
            add(`Compact: icon inset vs text inset (${theme})`, `${f} ${id}`);
    }
    // Same row across densities: text inset and icon inset at a glance.
    const rows = [...new Set(Object.keys(rest).map(k => k.split('.')[0]))];
    const lines = [
        '| Row | std h | tbar h | compact h | std text in L/R | compact text in L/R | std icon in L/R | compact icon in L/R |',
        '|---|---|---|---|---|---|---|---|'
    ];
    for (const r of rows) {
        const g = d => rest[`${r}.${d}.rest`];
        const s = g('std'),
            t = g('tbar'),
            c = g('compact');
        if (!s || s.mode === 'control') continue;
        const ti = v => (v?.text ? `${r1(v.text.insetStart)} / ${r1(v.text.insetEnd)}` : '-');
        const ii = v =>
            v?.edges ? `${v.edges.leftEdgeToIcon ?? '-'} / ${v.edges.rightEdgeToIcon ?? '-'}` : '-';
        lines.push(
            `| ${r} | ${s.box?.h ?? '-'} | ${t?.box?.h ?? '-'} | ${c?.box?.h ?? '-'} | ${ti(s)} | ${ti(c)} | ${ii(s)} | ${ii(c)} |`
        );
    }
    md.push(`## Lab at rest: ${f}`, '', ...lines, '');
}

// Interact files: hover/open with no visible change.
for (const f of files.filter(f => /-interact\.json$|retint/.test(f))) {
    const j = JSON.parse(readFileSync(join(dir, f), 'utf8'));
    const labF = f.replace(/-interact|retint/, m => (m === 'retint' ? 'lab' : ''));
    const lab = existsSync(join(dir, labF))
        ? JSON.parse(readFileSync(join(dir, labF), 'utf8')).rest?.inputs || {}
        : {};
    const inputs = j.inputs || {};
    const notHovered = Object.entries(inputs)
        .filter(([k, v]) => k.endsWith('@hover') && !v.hoverMatches)
        .map(([k]) => k);
    if (notHovered.length) add(`Hover did not land (${f})`, notHovered.join(', '));
    const noPop = Object.entries(inputs)
        .filter(([k, v]) => /@open/.test(k) && !v.popover)
        .map(([k]) => k);
    if (noPop.length) add(`Open found no popover (${f})`, noPop.join(', '));
    if (/retint/.test(f)) continue;
    for (const [k, v] of Object.entries(inputs)) {
        const [id, st] = k.split('@');
        const base = lab[id];
        if (!base?.box || !v.box) continue;
        if (st === 'hover' && paintKey(base.box) === paintKey(v.box))
            add(`No hover change on the box (${f})`, id);
        if (st === 'open-parked' && paintKey(base.box) === paintKey(v.box))
            add(`Open looks the same as rest (${f})`, id);
    }
}

md.push('## Checks', '');
if (!Object.keys(issues).length) md.push('No issues flagged.');
for (const [cat, lines] of Object.entries(issues)) {
    md.push(`### ${cat} (${lines.length})`, '');
    for (const l of lines.slice(0, 60)) md.push(`- ${l}`);
    if (lines.length > 60) md.push(`- ... ${lines.length - 60} more`);
    md.push('');
}
writeFileSync(out, md.join('\n') + '\n');
console.log(md.join('\n'));
