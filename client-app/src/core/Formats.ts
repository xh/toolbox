import {Formats} from '@xh/hoist/format';

/**
 * Format presets used across Toolbox, registered with Hoist's `Formats.register()`. Imported by
 * `Bootstrap.ts`, so they exist before any app renders. A grid column, a chart or a Chat Kit
 * component can then name a preset in its `format`, as it names a built-in format.
 *
 * Chat Kit offers each preset to the model in the schema of every format prop. Its catalogs build
 * those schemas when they are created, so a preset must be registered before then.
 */

/** A P&L figure: whole dollars, with negatives in parentheses and colored by sign. */
Formats.register({
    name: 'pnl',
    base: 'number',
    precision: 0,
    prefix: '$',
    ledger: true,
    colorSpec: true
});
