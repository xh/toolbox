import {hoistCmp, XH} from '@xh/hoist/core';
import {Icon} from '@xh/hoist/icon';
import {panel} from '@xh/hoist/mobile/cmp/panel';
import {exampleList, exampleRow} from '../cmp/example/ExampleList';
import {exampleScreen} from '../cmp/example/ExampleScreen';

/** Lists the container examples. A tap on a row opens its example as a page on top of this one. */
export const containersPage = hoistCmp.factory({
    render() {
        return exampleScreen({
            title: 'Containers',
            icon: Icon.layout(),
            description: [
                'Hoist lays out a screen with a few flexbox containers. `HBox` and `VBox` place',
                'their children in a row or a column, and `Toolbar` holds a line of buttons and',
                'inputs.',
                '',
                'Tap a row to open its example.'
            ],
            links: [
                {
                    url: '$TB/client-app/src/mobile/containers/ContainersPage.ts',
                    notes: 'This example.'
                },
                {
                    url: '$HR/cmp/layout/README.md#core-components',
                    text: 'Layout docs',
                    notes: 'Layout containers guide.'
                }
            ],
            children: panel({
                className: 'tb-page xh-tiled-bg',
                scrollable: true,
                children: exampleList({
                    children: [
                        exampleRow({
                            title: 'HBox',
                            subtitle: 'Children in a row, flexed or fixed in width.',
                            icon: Icon.arrowsLeftRight(),
                            onClick: () => XH.appendRoute('hbox')
                        }),
                        exampleRow({
                            title: 'VBox',
                            subtitle: 'Children in a column, flexed or fixed in height.',
                            icon: Icon.arrowsUpDown(),
                            onClick: () => XH.appendRoute('vbox')
                        }),
                        exampleRow({
                            title: 'Toolbars',
                            subtitle: 'Buttons and inputs in a bar, with separators.',
                            icon: Icon.toolbox(),
                            onClick: () => XH.appendRoute('toolbars')
                        })
                    ]
                })
            })
        });
    }
});
