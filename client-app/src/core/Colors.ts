import {Colors} from '@xh/hoist/core';

/**
 * App colors used across Toolbox, registered with Hoist's `Colors.register()`. Imported by
 * `Bootstrap.ts`, so a `color` prop or a stored row style can name them from the start.
 */

/** A desk color, defined in `Toolbox.scss` with Hoist's `color-family` mixin. */
Colors.register({name: 'rates', cssVar: '--tbox-rates'});

/** A client's brand color, as an app would read it from config at startup. */
Colors.register({name: 'client', color: '#c8102e', darkColor: '#ff5a6e'});
