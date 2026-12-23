import {hoistCmp} from '@xh/hoist/core';
import type {TabContainerConfig} from '@xh/hoist/cmp/tab';
import {tabContainer} from '@xh/hoist/cmp/tab';
import {placeholder} from '@xh/hoist/cmp/layout';
import {Icon} from '@xh/hoist/icon';
import {getTestId} from '@xh/hoist/utils/js';

export const simpleExample = hoistCmp.factory(({orientation, animate, testId}) => {
    const route = `${EXAMPLE_ROUTE}.${orientation}`,
        vertical = orientation === 'left' || orientation === 'right';
    return tabContainer({
        className: 'tb-layout-tabs__child',
        testId: getTestId(testId, 'tabs'),
        switcher: {orientation, animate},
        modelConfig: vertical
            ? createGroupedContainerModelConfig(route)
            : createContainerModelConfig(route)
    });
});

/** Route of the outer example container - nested examples route beneath it. */
export const EXAMPLE_ROUTE = 'default.layout.tabPanel';

/**
 * @param route - route for the container, with a `people`, `places`, and `things` child route
 *      defined for it in the desktop AppModel.
 */
export const createContainerModelConfig = (route: string): TabContainerConfig => {
    return {
        route,
        tabs: [
            {
                id: 'people',
                icon: Icon.user(),
                content: () => placeholder(Icon.user(), 'People')
            },
            {
                id: 'places',
                icon: Icon.location(),
                content: () => placeholder(Icon.location(), 'Places')
            },
            {
                id: 'things',
                icon: Icon.boxFull(),
                content: () => placeholder(Icon.boxFull(), 'Things')
            }
        ]
    };
};

/**
 * Config for a vertical switcher with `TabConfig.group` headers. Grouped tabs are declared
 * contiguously, and `switcher.groups` supplies each header's title and icon.
 *
 * @param route - route for the container, with a child route for each tab defined for it in the
 *      desktop AppModel.
 */
export const createGroupedContainerModelConfig = (route: string): TabContainerConfig => {
    return {
        route,
        switcher: {
            mode: 'static',
            groups: [
                {key: 'people', title: 'People', icon: Icon.user()},
                {key: 'places', title: 'Places', icon: Icon.location()}
            ]
        },
        tabs: [
            {
                id: 'overview',
                icon: Icon.info(),
                content: () => placeholder(Icon.info(), 'Overview')
            },
            {id: 'staff', group: 'people', content: () => placeholder(Icon.user(), 'Staff')},
            {
                id: 'customers',
                group: 'people',
                content: () => placeholder(Icon.users(), 'Customers')
            },
            {id: 'offices', group: 'places', content: () => placeholder(Icon.office(), 'Offices')},
            {
                id: 'warehouses',
                group: 'places',
                content: () => placeholder(Icon.location(), 'Warehouses')
            },
            {id: 'settings', icon: Icon.gear(), content: () => placeholder(Icon.gear(), 'Settings')}
        ]
    };
};
