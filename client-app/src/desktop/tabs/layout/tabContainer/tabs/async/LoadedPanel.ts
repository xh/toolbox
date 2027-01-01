import {placeholder} from '@xh/hoist/cmp/layout';
import {hoistCmp} from '@xh/hoist/core';
import {fmtTime} from '@xh/hoist/format';
import {Icon} from '@xh/hoist/icon';

// Only the dynamic import() in AsyncExample loads this module, so the build gives it its own chunk.
// The time is set once, when the browser first runs the module.
const loadedAt = new Date();

export const loadedPanel = hoistCmp.factory(() =>
    placeholder(
        Icon.checkCircle(),
        `Loaded from its own chunk at ${fmtTime(loadedAt, {fmt: 'HH:mm:ss'})}.`
    )
);
