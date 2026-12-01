#!/usr/bin/env node
/* global console, process */
// Merge a targeted re-measure into a run file: node merge.mjs <target.json> <patch.json>
// Replaces the target's inputs with the patch's, key by key, for {meta, inputs} files or matching blocks.
import {readFileSync, writeFileSync} from 'node:fs';
const [target, patch] = process.argv.slice(2);
const t = JSON.parse(readFileSync(target, 'utf8')),
    p = JSON.parse(readFileSync(patch, 'utf8'));
const blocks = j =>
    j.inputs ? {main: j} : Object.fromEntries(Object.entries(j).filter(([, v]) => v?.inputs));
const tb = blocks(t);
let n = 0;
for (const [k, b] of Object.entries(blocks(p))) {
    const dest = tb[k] || tb.main;
    for (const [id, m] of Object.entries(b.inputs)) {
        dest.inputs[id] = m;
        n++;
    }
}
writeFileSync(target, JSON.stringify(t));
console.log(`merged ${n} inputs into ${target}`);
