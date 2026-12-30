/**
 * Toolbox setup for every spec file, run after hoist-react's own test setup (see vitest.config.mts).
 * Seeds the fake hoist-core with Toolbox's server state before any spec boots, and registers
 * Toolbox's format presets, as `Bootstrap.ts` does in the app.
 */
import {hoistCore} from '@xh/hoist/test-support';
import '../core/Formats';
import {installToolboxFake} from './toolboxFake';

installToolboxFake(hoistCore);
