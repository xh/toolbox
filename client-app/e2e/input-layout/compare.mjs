#!/usr/bin/env node
/* global console, process */
// Compare two harness runs and list every measured value that differs.
//
//   node compare.mjs <runA> <runB> [--tol 0.1] [--out <file.md>] [--include-pos]
//
// <runX> is a run label under ../runs (eg. baseline) or a path to a run directory. Every *.json
// file present in both runs is compared. A file holds one or more blocks of {meta, inputs} (eg.
// rest, focus, disabled), keyed by input id. Numbers match within the tolerance (default 0.1px).
// Absolute page positions (x/y of rect, box, unpainted) are skipped unless --include-pos, since
// any height change above an input moves it. The report goes to <runB>/compare-vs-<runA>.md and
// .json, and a short summary to stdout.
import {existsSync, readdirSync, readFileSync, statSync, writeFileSync} from 'node:fs';
import {basename, dirname, join, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
// Run folders: $IL_RUNS_DIR, else ./runs beside this file.
const RUNS = process.env.IL_RUNS_DIR ?? join(here, 'runs');
const args = process.argv.slice(2);
const flag = (name, dflt) => {
    const i = args.indexOf(name);
    if (i < 0) return dflt;
    const v = args[i + 1];
    args.splice(i, 2);
    return v;
};
const bool = name => {
    const i = args.indexOf(name);
    if (i < 0) return false;
    args.splice(i, 1);
    return true;
};
const tol = Number(flag('--tol', '0.1'));
const outArg = flag('--out');
const includePos = bool('--include-pos');
// Class-name bookkeeping (which element, which state classes) is not visual. Skipped unless asked.
const includeClasses = bool('--include-classes');
const CLASS_KEYS = new Set(['el', 'cls', 'btnCls', 'state', 'boxState', 'focusTarget', 'editor']);
const [aArg, bArg] = args;
if (!aArg || !bArg) {
    console.error(
        'usage: node compare.mjs <runA> <runB> [--tol 0.1] [--out file.md] [--include-pos]'
    );
    process.exit(2);
}
const runDir = a => (existsSync(a) && statSync(a).isDirectory() ? resolve(a) : join(RUNS, a));
const dirA = runDir(aArg),
    dirB = runDir(bArg);

// Leaves skipped: timing, bookkeeping and absolute positions.
const SKIP_KEYS = new Set(['at', 'ready', 'settledAnims', 'ms', 'bodyCls', 'hoist', 'patchedFrom']);
const POS_PARENTS = /(^|\.)(rect|box|unpainted)$/;

const flatten = (obj, prefix = '', out = {}) => {
    if (obj === null || typeof obj !== 'object') {
        out[prefix] = obj;
        return out;
    }
    if (Array.isArray(obj)) {
        out[prefix + '.length'] = obj.length;
        obj.forEach((v, i) => flatten(v, `${prefix}[${i}]`, out));
        return out;
    }
    for (const [k, v] of Object.entries(obj)) {
        if (SKIP_KEYS.has(k)) continue;
        if (!includeClasses && CLASS_KEYS.has(k)) continue;
        // Field values on demo pages come from random demo data.
        if (k === 'value' && prefix === 'text') continue;
        if (!includePos && (k === 'x' || k === 'y') && POS_PARENTS.test(prefix)) continue;
        flatten(v, prefix ? `${prefix}.${k}` : k, out);
    }
    return out;
};

// Normalize a CSS value so equal values written differently compare equal.
const norm = v => {
    if (typeof v !== 'string') return v;
    v = v.replace(/\s+/g, ' ').trim();
    // Timestamp readouts (eg. a DateInput demo value) carry the time of day the run happened.
    v = v.replace(/(\d{4}-\d\d-\d\d)T\d\d:\d\d:\d\d(\.\d+)?Z/g, '$1');
    // A border whose four widths are all 0 draws nothing, whatever its style and color.
    if (/^0px \S+ .+\|/.test(v) && v.split(' | ').every(side => side.startsWith('0px ')))
        return 'none';
    return v;
};
const numEq = (a, b) =>
    typeof a === 'number' && typeof b === 'number' && Math.abs(a - b) <= tol + 1e-9;
// Also compare px numbers inside strings ("13px" vs "13.04px") within the tolerance.
const pxEq = (a, b) => {
    if (typeof a !== 'string' || typeof b !== 'string') return false;
    const re = /-?\d*\.?\d+(?:e-?\d+)?/g;
    const sa = a.replace(re, '#'),
        sb = b.replace(re, '#');
    if (sa !== sb) return false;
    const na = a.match(re) || [],
        nb = b.match(re) || [];
    return (
        na.length === nb.length &&
        na.every((x, i) => Math.abs(Number(x) - Number(nb[i])) <= tol + 1e-9)
    );
};
const same = (a, b) => a === b || norm(a) === norm(b) || numEq(a, b) || pxEq(norm(a), norm(b));

// A file is either one block {meta, inputs} or an object of named blocks.
const blocksOf = json => {
    if (json && json.inputs) return {main: json};
    return Object.fromEntries(
        Object.entries(json).filter(([, v]) => v && typeof v === 'object' && v.inputs)
    );
};
const load = f => JSON.parse(readFileSync(f, 'utf8'));
const jsonFiles = d =>
    existsSync(d)
        ? readdirSync(d).filter(f => f.endsWith('.json') && !f.startsWith('compare-'))
        : [];

const filesA = new Set(jsonFiles(dirA)),
    filesB = new Set(jsonFiles(dirB));
const report = {
    a: dirA,
    b: dirB,
    tol,
    onlyA: [],
    onlyB: [],
    groups: [],
    newCoverage: [],
    newFields: new Set()
};
const patterns = new Map();

for (const f of [...filesA].filter(f => filesB.has(f)).sort()) {
    const ba = blocksOf(load(join(dirA, f))),
        bb = blocksOf(load(join(dirB, f)));
    for (const blk of [...new Set([...Object.keys(ba), ...Object.keys(bb)])].sort()) {
        const A = ba[blk],
            B = bb[blk];
        if (!A) {
            report.newCoverage.push(
                `${f} / ${blk} (whole block, ${Object.keys(B.inputs).length} inputs)`
            );
            continue;
        }
        if (!B) {
            report.groups.push({
                file: f,
                block: blk,
                id: '(block)',
                diffs: [{path: '', a: 'present', b: 'missing'}]
            });
            continue;
        }
        const variant = `${f.replace(/\.json$/, '')} / ${blk}`;
        for (const id of [
            ...new Set([...Object.keys(A.inputs), ...Object.keys(B.inputs)])
        ].sort()) {
            const ia = A.inputs[id],
                ib = B.inputs[id];
            if (!ia && ib) {
                report.newCoverage.push(`${variant} :: ${id}`);
                continue;
            }
            if (!ia || !ib) {
                report.groups.push({
                    file: f,
                    block: blk,
                    variant,
                    id,
                    diffs: [
                        {
                            path: '(input)',
                            a: ia ? 'present' : 'missing',
                            b: ib ? 'present' : 'missing'
                        }
                    ]
                });
                continue;
            }
            const fa = flatten(ia),
                fb = flatten(ib);
            const diffs = [];
            for (const p of [...new Set([...Object.keys(fa), ...Object.keys(fb)])].sort()) {
                if (p === 'id') continue;
                // A field the earlier run never recorded is a harness addition, not a change.
                if (!(p in fa)) {
                    report.newFields.add(p.replace(/\[\d+\]/g, '[]'));
                    continue;
                }
                if (!same(fa[p], fb[p])) {
                    diffs.push({path: p, a: fa[p], b: fb[p]});
                    const key = `${p.replace(/\[\d+\]/g, '[]')}\u0000${norm(fa[p])}\u0000${norm(fb[p])}`;
                    const pat = patterns.get(key) || {
                        path: p.replace(/\[\d+\]/g, '[]'),
                        a: fa[p],
                        b: fb[p],
                        count: 0,
                        ids: []
                    };
                    pat.count++;
                    if (pat.ids.length < 6) pat.ids.push(`${variant} :: ${id}`);
                    patterns.set(key, pat);
                }
            }
            if (diffs.length) report.groups.push({file: f, block: blk, variant, id, diffs});
        }
    }
}
report.newFields = [...report.newFields].sort();
report.onlyA = [...filesA].filter(f => !filesB.has(f));
report.onlyB = [...filesB].filter(f => !filesA.has(f));
report.patterns = [...patterns.values()].sort((x, y) => y.count - x.count);

// Markdown
const fmt = v => (v === undefined ? '-' : '`' + String(v).replace(/`/g, "'") + '`');
const nDiffs = report.groups.reduce((n, g) => n + g.diffs.length, 0);
const md = [];
md.push(`# Compare ${basename(dirA)} -> ${basename(dirB)}`, '');
// Runs record their font in timings.json (runs before the font option recorded none - Plex).
const fontOf = dir => {
    try {
        return JSON.parse(readFileSync(join(dir, 'timings.json'), 'utf8')).font ?? 'IBM Plex Sans';
    } catch {
        return 'unknown';
    }
};
const fontA = fontOf(dirA),
    fontB = fontOf(dirB),
    fontNote =
        fontA === fontB
            ? `Font: ${fontA}.`
            : `FONT DIFFERS: ${fontA} -> ${fontB}. Text widths and font-driven sizes will differ.`;
md.push(fontNote, '');
// The run's invariant results lead the report, as their own section.
if (existsSync(join(dirB, 'invariants.md')))
    md.push(
        ...readFileSync(join(dirB, 'invariants.md'), 'utf8')
            .replace(/^# /, '## ')
            .replace(/\n## /g, '\n### ')
            .trimEnd()
            .split('\n'),
        '',
        '## Compare',
        ''
    );
md.push(
    `Tolerance ${tol}px. ${nDiffs} differing values across ${report.groups.length} input/variant pairs.`,
    ''
);
if (report.onlyA.length) md.push(`Files only in ${basename(dirA)}: ${report.onlyA.join(', ')}`, '');
if (report.onlyB.length) md.push(`Files only in ${basename(dirB)}: ${report.onlyB.join(', ')}`, '');
if (report.patterns.length) {
    md.push(
        '## Repeated changes',
        '',
        'The same change at the same path, with how many inputs show it.',
        ''
    );
    md.push('| Count | Path | From | To | Examples |', '|---|---|---|---|---|');
    for (const p of report.patterns.slice(0, 80))
        md.push(
            `| ${p.count} | ${p.path} | ${fmt(p.a)} | ${fmt(p.b)} | ${p.ids.slice(0, 3).join('<br>')} |`
        );
    md.push('');
}
if (report.newCoverage.length) {
    md.push(
        `## New coverage (${report.newCoverage.length})`,
        '',
        'Measured in this run but absent from the earlier one - not diffs.',
        ''
    );
    for (const n of report.newCoverage.slice(0, 200)) md.push(`- ${n}`);
    md.push('');
}
if (report.newFields.length)
    md.push(`New fields, not compared: ${report.newFields.join(', ')}`, '');
md.push('## By input and variant', '');
let lastVariant;
for (const g of report.groups) {
    if (g.variant !== lastVariant) {
        md.push(`### ${g.variant ?? `${g.file} / ${g.block}`}`, '');
        lastVariant = g.variant;
    }
    md.push(`- **${g.id}**`);
    for (const d of g.diffs) md.push(`  - ${d.path}: ${fmt(d.a)} -> ${fmt(d.b)}`);
}
const outMd = outArg ? resolve(outArg) : join(dirB, `compare-vs-${basename(dirA)}.md`);
writeFileSync(outMd, md.join('\n') + '\n');
writeFileSync(outMd.replace(/\.md$/, '.json'), JSON.stringify(report, null, 1));
console.log(
    `${nDiffs} differing values in ${report.groups.length} input/variant pairs (tol ${tol}px)`
);
console.log(`report: ${outMd}`);
console.log(fontNote);
if (report.newCoverage.length)
    console.log(`new coverage (not diffs): ${report.newCoverage.length} inputs/blocks`);
for (const p of report.patterns.slice(0, 10))
    console.log(`  ${String(p.count).padStart(4)}  ${p.path}: ${p.a} -> ${p.b}`);
