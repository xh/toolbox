#!/usr/bin/env node
/**
 * Writes the hoist-react, hoist-core and hoist-chat-kit docs the docs viewers read, into
 * `public/hoist-docs/` (served at `/public/hoist-docs/`), using `hoist-docs export-docs` from
 * @xh/hoist-docs.
 *
 * Source, per library:
 *   1. A local checkout listed in `xh-checkouts.local.json` at the repo root, the same file the dev
 *      servers build from: docs are read straight from it, so doc edits can be previewed before
 *      they are committed. With `--watch`, the docs are rewritten on every change - reload the
 *      viewer to see them.
 *   2. Otherwise, the docs of the build Toolbox runs: the index inside its installed @xh/hoist and
 *      @xh/hoist-chat-kit, and hoist-core's `docs-index` Maven artifact for `hoistCoreVersion`.
 *
 * `pnpm build` sets `XH_CHECKOUTS=off`, so a production build always exports the installed docs.
 *
 * Any other installed package that ships a Hoist Docs index (a `hoistDocs` entry in its
 * package.json) is exported from its installed build too. @xh/package-template does, to show how a
 * companion package publishes its docs to the viewers and to agents.
 *
 * Never fails the build or dev server: if docs cannot be written, it warns, and the viewers show
 * that docs are unavailable.
 *
 * Usage: node scripts/export-docs.mjs [--watch]
 */
import {spawnSync} from 'node:child_process';
import {existsSync} from 'node:fs';
import {dirname, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';

const clientApp = resolve(dirname(fileURLToPath(import.meta.url)), '..'),
    out = resolve(clientApp, 'public/hoist-docs'),
    checkouts = await docCheckouts(['@xh/hoist', 'io.xh:hoist-core', '@xh/hoist-chat-kit']),
    watch = process.argv.includes('--watch');

// Libraries without a checkout come from the project's installed builds.
const args = ['export-docs', '--out', out, '--project', resolve(clientApp, '..')];
if (checkouts.length) {
    checkouts.forEach(dir => args.push('--from-checkout', dir));
    if (watch) args.push('--watch');
    console.log(
        `Exporting docs from ${checkouts.join(', ')}, and the installed builds of any other library${watch ? ', watching for changes' : ''}`
    );
} else {
    console.log('Exporting the docs of the Hoist builds Toolbox runs');
}

// The package's own launcher, not `.bin/hoist-docs`: releases of @xh/hoist ship an older CLI of
// the same name, which can take that slot.
const bin = resolve(clientApp, 'node_modules/@xh/hoist-docs/bin/hoist-docs.mjs'),
    res = spawnSync(process.execPath, [bin, ...args], {stdio: 'inherit'});
if (res.status !== 0) {
    console.warn(
        'WARNING: Hoist docs were not exported - the docs viewers will show them as unavailable.'
    );
}

// The checkouts of these libraries that hold docs. A checkouts file that cannot be read warns and
// falls back to the installed builds: the dev server reports the problem itself.
async function docCheckouts(ids) {
    try {
        // The `.js` extension is required: dev-utils has no `exports` map to resolve it from ESM.
        const {checkoutPath} = await import('@xh/hoist-dev-utils/checkouts.js');
        return ids
            .map(id => checkoutPath(id, {start: clientApp}))
            .filter(dir => dir && existsSync(resolve(dir, 'docs/doc-registry.json')));
    } catch (e) {
        console.warn(`WARNING: ${e} Exporting the docs of the installed builds.`);
        return [];
    }
}
