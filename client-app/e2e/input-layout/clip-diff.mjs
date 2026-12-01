#!/usr/bin/env node
/* global console, process */
/**
 * Clipped-text diff between two runs with the `clip` suite: text that clips in B but not in A,
 * text that no longer clips, and clipping whose shortfall grew by more than 1px.
 *
 *   node clip-diff.mjs <runA> <runB>
 */
import {existsSync, readdirSync, readFileSync} from 'node:fs';
import {dirname, join} from 'node:path';
import {fileURLToPath} from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const RUNS = process.env.IL_RUNS_DIR ?? join(here, 'runs');
const [a, b] = process.argv.slice(2);
if (!a || !b) {
    console.error('usage: node clip-diff.mjs <runA> <runB>');
    process.exit(2);
}
const load = run => {
    const dir = join(RUNS, run),
        ret = {};
    for (const f of readdirSync(dir).filter(f => /^c-.*\.json$/.test(f))) {
        const {clipped} = JSON.parse(readFileSync(join(dir, f), 'utf8'));
        for (const [k, v] of Object.entries(clipped)) ret[`${f.slice(2, -5)} :: ${k}`] = v;
    }
    return ret;
};
if (!existsSync(join(RUNS, a)) || !existsSync(join(RUNS, b))) throw new Error('run not found');
const A = load(a),
    B = load(b);
const short = v => (v ? Math.round((v.need - v.have) * 10) / 10 : 0);
const added = Object.keys(B).filter(k => !A[k]),
    gone = Object.keys(A).filter(k => !B[k]),
    grew = Object.keys(B).filter(k => A[k] && short(B[k]) > short(A[k]) + 1);
const line = (k, v) => `- ${k}: "${v.text}" needs ${v.need}px, has ${v.have}px (${v.kind})`;
console.log(`# Clipping ${a} -> ${b}`);
console.log(`${Object.keys(A).length} clipped in ${a}, ${Object.keys(B).length} in ${b}.\n`);
console.log(`## Newly clipped (${added.length})`);
added.forEach(k => console.log(line(k, B[k])));
console.log(`\n## Clipping grew by more than 1px (${grew.length})`);
grew.forEach(k => console.log(`${line(k, B[k])} - was ${short(A[k])}px short`));
console.log(`\n## No longer clipped (${gone.length})`);
gone.forEach(k => console.log(line(k, A[k])));
