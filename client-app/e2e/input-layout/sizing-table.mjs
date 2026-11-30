#!/usr/bin/env node
/* global console, process */
/**
 * Sizing table for a run with the `sizing` suite: one row per context, one column per input, each
 * cell the root width (and the box width where an inner layer does not fill the root).
 * Flags: `d:<display>` a root that is not block or flex, `h:0` a collapsed root, `ff:` the
 * FormField width, `bl:` root bottom below the running-text baseline, `outer` a wrapper that
 * differs from the root.
 *
 *   node sizing-table.mjs <run> [d|m]
 */
import {readFileSync} from 'node:fs';
import {dirname, join} from 'node:path';
import {fileURLToPath} from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const RUNS = process.env.IL_RUNS_DIR ?? join(here, 'runs');
const [run, platform = 'd'] = process.argv.slice(2);
if (!run) {
    console.error('usage: node sizing-table.mjs <run> [d|m]');
    process.exit(2);
}
const {inputs} = JSON.parse(
    readFileSync(join(RUNS, run, `${platform}-sizing-light.json`), 'utf8')
).sizing;
const rows = new Map(),
    cols = [];
for (const [id, s] of Object.entries(inputs)) {
    const [, ctx, inp] = id.split('.');
    if (!rows.has(ctx)) rows.set(ctx, {});
    if (!cols.includes(inp)) cols.push(inp);
    let cell = `${s.root.w}`;
    if (s.boxFillsRoot === false) cell += ` (box ${s.boxW})`;
    if (s.outer && (Math.abs(s.outer.w - s.root.w) > 0.5 || Math.abs(s.outer.h - s.root.h) > 0.5))
        cell += ` (outer ${s.outer.w}x${s.outer.h}, root h ${s.root.h})`;
    if (s.root.h < 1) cell += ' h:0';
    if (!/^(block|flex)$/.test(s.root.display)) cell += ` d:${s.root.display}`;
    if (s.formField) cell += ` ff:${s.formField.w}`;
    if (s.baseline) cell += ` bl:${s.baseline.rootBottomToBaseline}`;
    rows.get(ctx)[inp] = cell;
}
console.log(`| context (host w) | ${cols.join(' | ')} |`);
console.log(`|---|${cols.map(() => '---').join('|')}|`);
for (const [ctx, cells] of rows) {
    const any = Object.entries(inputs).find(([id]) => id.split('.')[1] === ctx)[1];
    console.log(`| ${ctx} (${any.host?.innerW}) | ${cols.map(c => cells[c] ?? '-').join(' | ')} |`);
}
