/**
 * Rsbuild (Rspack + SWC) build configuration, driven by `configureRsbuild()` from hoist-dev-utils.
 * Run via `pnpm start` / `pnpm build` (see package.json scripts).
 *
 * Rsbuild's CLI has no `--env key=value` flag, so build-time overrides arrive as `XH_*`
 * environment variables (e.g. `XH_APP_VERSION=1.2.3 rsbuild build --env-mode prod`) via the
 * `readCliEnv()` helper, or through Rsbuild's own `--env-mode` flag as mapped below. Per-developer
 * defaults such as `XH_DEV_LIVE_RELOAD` belong in a gitignored `.env.local`, which Rsbuild loads on
 * every run.
 *
 * The dev server builds each npm package listed in `xh-checkouts.local.json` at the repo root from
 * its local checkout. Production builds ignore that file. See "Local checkouts" in the
 * hoist-dev-utils README.
 *
 * Toolbox demonstrates the use of a custom TS package (@xh/package-template) that is compiled
 * alongside the app and hoist-react code. Like hoist-react, this sample package is published to npm
 * as uncompiled source. Rsbuild compiles TypeScript from node_modules by default, so the package
 * needs no build config here. To run Toolbox against a local checkout of the package, run
 * `xh-checkouts set @xh/package-template <path>` and restart the dev server.
 */
import configureRsbuild, {readCliEnv} from '@xh/hoist-dev-utils/configureRsbuild';
import {createRequire} from 'node:module';

const require = createRequire(import.meta.url),
    // Single source of truth for the app version - keep in sync with `xhAppVersion` in
    // gradle.properties. Release builds override this via `XH_APP_VERSION`.
    pkg = require('./package.json');

export default ({envMode}) => {
    return configureRsbuild({
        appCode: 'toolbox',
        appName: 'Toolbox',
        appVersion: pkg.version,
        favicon: './public/favicon.svg',
        devServerOpenPage: 'app/',
        preloadBackgroundColor: '#f7931c',
        // Let an installed app hide its title bar, so the app bar takes its place.
        manifestConfig: {display_override: ['window-controls-overlay']},
        // Use React prod mode, primarily to avoid console warnings for react 18
        reactProdMode: false,
        // `rsbuild build --env-mode prod`
        prodBuild: envMode === 'prod',
        ...readCliEnv()
    });
};
