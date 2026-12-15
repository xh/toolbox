import type {ColorName} from '@xh/hoist/core';

/** Chip color for each Hoist repo, shared by the mobile Releases and Recent Commits widgets. */
export const REPO_COLORS: Record<string, ColorName> = {
    'hoist-react': 'orange',
    'hoist-core': 'blue',
    'hoist-dev-utils': 'red',
    toolbox: 'green'
};
