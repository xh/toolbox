import {box, hbox, vbox} from '@xh/hoist/cmp/layout';
import {hoistCmp} from '@xh/hoist/core';
import {panel} from '@xh/hoist/desktop/cmp/panel';
import {Icon} from '@xh/hoist/icon';
import {wrapper} from '../../common/Wrapper';

export const boxContainerPanel = hoistCmp.factory(() =>
    wrapper({
        title: 'Box',
        icon: Icon.box(),
        description: [
            "`Box` is Hoist's basic flexbox container. It exposes flexbox and Hoist layout",
            'properties such as `flex`, `width`, `height`, `gap`, and `alignItems` directly as',
            'component props.',
            '',
            '`HBox` lays out its children in a horizontal row and `VBox` in a vertical column.',
            'Each is a thin wrapper over `Box` (`flexDirection: row` or `column`). The panels',
            'below show a mix of flexed and fixed-size boxes in each.'
        ],
        links: [
            {
                url: '$TB/client-app/src/desktop/tabs/layout/BoxContainerPanel.ts',
                notes: 'This example.'
            },
            {
                url: '$HR/cmp/layout/README.md#core-components',
                text: 'Layout docs',
                notes: 'Layout containers guide.'
            },
            {url: '$HR/cmp/layout/Box.ts', notes: 'The Box component and its layout props.'}
        ],
        children: hbox({
            gap: 20,
            alignItems: 'flex-start',
            children: [
                panel({
                    title: 'HBox',
                    icon: Icon.box(),
                    height: 400,
                    width: 440,
                    children: hbox({
                        flex: 1,
                        children: [
                            renderBox({flex: 1, children: 'flex: 1'}),
                            renderBox({width: 100, children: 'width: 100'}),
                            renderBox({flex: 2, children: 'flex: 2'})
                        ]
                    })
                }),
                panel({
                    title: 'VBox',
                    icon: Icon.box(),
                    height: 400,
                    width: 440,
                    children: vbox({
                        flex: 1,
                        children: [
                            renderBox({flex: 1, children: 'flex: 1'}),
                            renderBox({height: 50, children: 'height: 50'}),
                            renderBox({flex: 2, children: 'flex: 2'})
                        ]
                    })
                })
            ]
        })
    })
);

function renderBox(args) {
    return box({
        className: 'tb-layout-box',
        ...args
    });
}
