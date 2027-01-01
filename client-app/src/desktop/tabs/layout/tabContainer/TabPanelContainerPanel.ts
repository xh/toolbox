import {placeholder} from '@xh/hoist/cmp/layout';
import {tabContainer, TabContainerModel} from '@xh/hoist/cmp/tab';
import type {HoistProps} from '@xh/hoist/core';
import {creates, hoistCmp, HoistModel, managed} from '@xh/hoist/core';
import {switchInput} from '@xh/hoist/cmp/input';
import {panel} from '@xh/hoist/desktop/cmp/panel';
import {bindable} from '@xh/hoist/mobx';
import {Icon} from '@xh/hoist/icon';
import {wrapper, wrapperOption} from '../../../common/Wrapper';
import {customExample} from './tabs/CustomExample';
import {dynamicExample} from './tabs/DynamicExample';
import {errorExample} from './tabs/ErrorExample';
import {asyncExample} from './tabs/AsyncExample';
import {routingExample} from './tabs/RoutingExample';
import {EXAMPLE_ROUTE, simpleExample} from './tabs/SimpleExample';
import {tabStateExample} from './tabs/TabStateExample';

export const tabPanelContainerPanel = hoistCmp.factory({
    model: creates(() => TabPanelContainerPanelModel),

    render({model}) {
        return wrapper({
            title: 'Tabs',
            icon: Icon.tab(),
            description: [
                '`TabContainer` is configured and managed via a `TabContainerModel` and',
                'supports route-based navigation, managed mounting/unmounting of inactive',
                'tabs, automatic refreshing of a newly activated tab, and a built-in',
                '`ErrorBoundary` to prevent an unhandled error in one tab from crashing the',
                'entire app.',
                '',
                'The controls for switching tabs can be placed on any side of the container,',
                "or omitted, via the model's switcher config. Vertical switchers can also group",
                'tabs under headers - see the Left and Right examples.'
            ],
            links: [
                {
                    url: '$TB/client-app/src/desktop/tabs/layout/tabContainer/TabPanelContainerPanel.ts',
                    notes: 'This example.'
                },
                {
                    url: '$HR/cmp/tab/README.md#tabcontainermodel',
                    text: 'Tabs docs',
                    notes: 'Tabbed interface guide.'
                },
                {
                    url: '$TB/client-app/src/desktop/AppModel.ts',
                    notes: 'Toolbox AppModel with top-level TabContainerModel.'
                },
                {url: '$HR/cmp/tab/TabContainer.ts', notes: 'Hoist container component.'},
                {
                    url: '$HR/cmp/asynccontent/AsyncContent.ts',
                    notes: 'Wraps tab content so its code loads when the tab is first shown.'
                },
                {
                    url: '$HR/cmp/tab/TabContainerModel.ts',
                    notes: 'Hoist container model - primary API and configuration point for tabs.'
                },
                {
                    url: '$HR/cmp/tab/TabModel.ts',
                    notes: 'Hoist tab model - created by TabContainerModel in its ctor from provided configs.'
                }
            ],
            children: panel({
                title: 'TabContainer',
                icon: Icon.tab(),
                className: 'tb-layout-tabs',
                height: '60vh',
                width: '90%',
                children: tabContainer({
                    testId: 'tabs-demo',
                    switcher: {orientation: 'top', enableOverflow: true, animate: model.animate}
                })
            }),
            options: wrapperOption({
                label: 'Animate',
                propName: 'TabSwitcherProps.animate',
                info: 'Slide the active tab indicator between tabs, in every switcher here.',
                control: switchInput({bind: 'animate'})
            })
        });
    }
});

class TabPanelContainerPanelModel extends HoistModel {
    @bindable accessor animate = false;

    @managed
    tabModel = new TabContainerModel({
        route: EXAMPLE_ROUTE,
        tabs: [
            {
                id: 'top',
                title: 'Top',
                content: () =>
                    exampleTab({
                        summary:
                            'The outer container is a standard TabContainer, with its switcher in ' +
                            'the default top position.',
                        children: placeholder(
                            Icon.arrowUp(),
                            'Select a tab above to see another configuration.'
                        )
                    })
            },
            {
                id: 'bottom',
                title: 'Bottom',
                content: () =>
                    exampleTab({
                        summary:
                            "Set the switcher's orientation to 'bottom' to place the tabs below their content.",
                        children: simpleExample({
                            orientation: 'bottom',
                            animate: this.animate,
                            testId: 'bottom-example'
                        })
                    })
            },
            {
                id: 'left',
                title: 'Left',
                content: () =>
                    exampleTab({
                        summary:
                            'A vertical switcher. Tabs that share a group sit together under a header.',
                        children: simpleExample({
                            orientation: 'left',
                            animate: this.animate,
                            testId: 'left-example'
                        })
                    })
            },
            {
                id: 'right',
                title: 'Right',
                content: () =>
                    exampleTab({
                        summary: 'The same grouped tabs, with the switcher on the right.',
                        children: simpleExample({
                            orientation: 'right',
                            animate: this.animate,
                            testId: 'right-example'
                        })
                    })
            },
            {
                id: 'custom',
                title: 'Custom Switchers',
                content: () =>
                    exampleTab({
                        summary:
                            'A segmented control bound to activeTabId replaces the switcher. The ' +
                            'arrows call activatePrevTab() and activateNextTab().',
                        children: customExample({testId: 'custom-example'})
                    })
            },
            {
                id: 'state',
                title: 'State',
                content: () =>
                    exampleTab({
                        summary:
                            'Disable, hide or retitle tabs at runtime with the controls below.',
                        children: tabStateExample({animate: this.animate, testId: 'state-example'})
                    })
            },
            {
                id: 'dynamic',
                title: 'Dynamic',
                content: () =>
                    exampleTab({
                        summary:
                            'Add and remove tabs at runtime with the buttons below, or with the ' +
                            'close button on each tab.',
                        children: dynamicExample({animate: this.animate, testId: 'dynamic-example'})
                    })
            },
            {
                id: 'routing',
                title: 'Routing',
                content: () =>
                    exampleTab({
                        summary:
                            'This nested container routes each tab, and each tab keeps its own ' +
                            'route params.',
                        children: routingExample({animate: this.animate, testId: 'routing-example'})
                    })
            },
            {
                id: 'error',
                title: 'Error Boundary',
                content: () =>
                    exampleTab({
                        summary:
                            'Hoist wraps each tab in an ErrorBoundary, so an error while rendering ' +
                            'replaces only that tab.',
                        children: errorExample({testId: 'error-example'})
                    })
            },
            {
                id: 'async',
                title: 'Async',
                content: () =>
                    exampleTab({
                        summary:
                            'Each tab sets its content to a loadFn config, which loads its code when ' +
                            'the tab is first shown. Slow the load to see the mask, or fail it to ' +
                            'see the error and Retry.',
                        children: asyncExample({animate: this.animate})
                    })
            }
        ]
    });
}

interface ExampleTabProps extends HoistProps {
    /** One-sentence summary of the example, shown in a banner above it. */
    summary: string;
}

/**
 * One tab of the outer example container - a banner summarizing the example, over a shaded tray
 * that holds the example itself.
 */
const exampleTab = hoistCmp.factory<ExampleTabProps>(({summary, children}) =>
    panel({
        banner: {message: summary, intent: 'primary'},
        contentBoxProps: {className: 'tb-layout-tabs__tray'},
        children
    })
);
