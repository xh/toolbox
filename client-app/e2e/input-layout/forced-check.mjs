#!/usr/bin/env node
/* global console, process */
/**
 * Forced-colors check for a run with the `forced` suite. For each input it reports:
 * - no edge: nothing paints its outline at rest (no border, outline or shadow)
 * - no focus: focusing it changes no border, outline or shadow
 * - checked = unchecked: a Checkbox/Switch/Radio indicator looks the same either way
 *
 *   node forced-check.mjs <run>
 */
import {existsSync, readdirSync, readFileSync} from 'node:fs';
import {dirname, join} from 'node:path';
import {fileURLToPath} from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const RUNS = process.env.IL_RUNS_DIR ?? join(here, 'runs');
const run = process.argv[2];
if (!run) {
    console.error('usage: node forced-check.mjs <run>');
    process.exit(2);
}
const dir = join(RUNS, run);
const files = readdirSync(dir).filter(f => /^f-.*\.json$/.test(f));
if (!files.length) throw new Error(`no f-*.json files in ${dir} - run the forced suite first`);

const borderOn = b =>
    String(b ?? '')
        .split('|')
        .some(s => !/^\s*0px/.test(s) && !/\bnone\b/.test(s));
const on = v => v && v !== 'none';
const edgeOf = x => (x ? {border: x.border, outline: x.outline, boxShadow: x.boxShadow} : null);
const visible = e => e && (borderOn(e.border) || on(e.outline) || on(e.boxShadow));
// The painted part: the box for box inputs, the first indicator for controls.
const part = m => (m?.mode === 'control' ? m.indicators?.[0] : m?.box);
const look = i => i && JSON.stringify([i.background, i.before, i.after, i.color]);

const out = [];
for (const f of files) {
    const d = JSON.parse(readFileSync(join(dir, f), 'utf8'));
    const rest = d.rest?.inputs ?? {},
        focus = d.focus?.inputs ?? d.focus ?? {};
    const noEdge = [],
        noFocus = [],
        sameChecked = [];
    for (const [id, m] of Object.entries(rest)) {
        const p = part(m);
        if (!p) continue;
        if (!/disabled/.test(id) && !visible(edgeOf(p))) noEdge.push(id);
        const fm = focus[id];
        if (
            fm &&
            !/disabled/i.test(id) &&
            JSON.stringify(edgeOf(part(fm))) === JSON.stringify(edgeOf(p))
        )
            noFocus.push(id);
        const un = id.replace(/\.rest$/, '.unchecked');
        if (un !== id && rest[un] && look(part(rest[un])) === look(p)) sameChecked.push(id);
    }
    out.push(
        `## ${f} (${Object.keys(rest).length} inputs, ${Object.keys(focus).length} focused)`,
        `- no edge at rest (${noEdge.length}): ${noEdge.join(', ') || '-'}`,
        `- no focus change (${noFocus.length}): ${noFocus.join(', ') || '-'}`,
        `- checked looks like unchecked (${sameChecked.length}): ${sameChecked.join(', ') || '-'}`,
        ''
    );
}
console.log(out.join('\n'));
if (!existsSync(join(dir, 'shots'))) console.log('(no shots folder)');
