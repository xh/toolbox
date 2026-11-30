#!/usr/bin/env node
/* global console, process */
// Sort a compare report's diffs into expected-change buckets, leaving the rest as unexpected.
//   node classify.mjs <run> <rules.mjs> [base]   (reads runs/<run>/compare-vs-<base>.json, base defaults to baseline)
// A rules module default-exports [{name, test(d) -> boolean}], where d = {variant, id, state,
// row, density, cell, path, a, b}. The first matching rule wins.
import {readFileSync, writeFileSync} from 'node:fs';
import {dirname, join, resolve} from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
// Run folders: $IL_RUNS_DIR, else ./runs beside this file.
const RUNS = process.env.IL_RUNS_DIR ?? join(here, 'runs');
const [run, rulesArg, base = 'baseline'] = process.argv.slice(2);
const report = JSON.parse(readFileSync(join(RUNS, run, `compare-vs-${base}.json`), 'utf8'));
const rules = (await import(pathToFileURL(resolve(here, rulesArg)).href)).default;

const buckets = new Map(rules.map(r => [r.name, []]));
const unexpected = [];
for (const g of report.groups) {
    const [rawId, state = 'rest'] = g.id.split('@');
    const [row, density, cell] = rawId.split('.');
    for (const diff of g.diffs) {
        const d = {
            variant: g.variant || `${g.file} / ${g.block}`,
            id: g.id,
            rawId,
            state,
            row,
            density,
            cell,
            ...diff
        };
        const r = rules.find(r => r.test(d));
        (r ? buckets.get(r.name) : unexpected).push(d);
    }
}

const fmt = v => String(v).replace(/\s+/g, ' ').slice(0, 90);
const md = [`# ${run}: diffs by expected change`, ''];
for (const [name, list] of buckets) {
    const ids = new Set(list.map(d => `${d.variant} :: ${d.id}`));
    md.push(`## ${name} - ${list.length} values, ${ids.size} inputs`, '');
    const paths = {};
    for (const d of list)
        paths[d.path.replace(/\[\d+\]/g, '[]')] =
            (paths[d.path.replace(/\[\d+\]/g, '[]')] || 0) + 1;
    md.push(
        Object.entries(paths)
            .sort((a, b) => b[1] - a[1])
            .map(([p, n]) => `${p} (${n})`)
            .join(', ') || '(none)',
        ''
    );
}
md.push(`## Unexpected - ${unexpected.length} values`, '');
let last;
for (const d of unexpected) {
    const key = `${d.variant} :: ${d.id}`;
    if (key !== last) {
        md.push(`- **${key}**`);
        last = key;
    }
    md.push(`  - ${d.path}: \`${fmt(d.a)}\` -> \`${fmt(d.b)}\``);
}
const out = join(RUNS, run, `classified-vs-${base}.md`);
writeFileSync(out, md.join('\n') + '\n');
console.log(md.slice(0, 2 + buckets.size * 4).join('\n'));
console.log(
    `unexpected: ${unexpected.length} values in ${new Set(unexpected.map(d => d.variant + d.id)).size} inputs -> ${out}`
);
