import {button} from '@xh/hoist/cmp/button';
import {select, switchInput} from '@xh/hoist/cmp/input';
import {div, filler, hbox, vbox} from '@xh/hoist/cmp/layout';
import {popover} from '@xh/hoist/cmp/popover';
import {creates, hoistCmp, HoistModel} from '@xh/hoist/core';
import {fmtNumber} from '@xh/hoist/format';
import {Icon} from '@xh/hoist/icon';
import {panel} from '@xh/hoist/mobile/cmp/panel';
import {bindable} from '@xh/hoist/mobx';
import {pluralize} from '@xh/hoist/utils/js';
import classNames from 'classnames';
import {sumBy} from 'lodash';
import {exampleOption, exampleScreen} from '../cmp/example/ExampleScreen';
import './PopoverPage.scss';

type PopoverPosition = 'auto' | 'top' | 'bottom' | 'left' | 'right';

export const popoverPage = hoistCmp.factory({
    model: creates(() => PopoverPageModel),
    render({model}) {
        return exampleScreen({
            title: 'Popover',
            icon: Icon.openExternal(),
            description: [
                '`Popover` floats content beside a target element. Use it for a few settings, a',
                'filter or a short form that should not take over the screen. A tap outside closes',
                'it.',
                '',
                'Tap "Settings" on this page to open one. Its switches change the list of funds. The',
                'Position and Backdrop options change how it opens.',
                '',
                'For a menu of actions, use `MenuButton` - see Buttons. For content that needs a',
                'decision before the user goes on, use a `Dialog`.'
            ],
            options: [
                exampleOption({
                    label: 'Position',
                    info: 'Where the popover opens relative to its target.',
                    control: select({
                        width: 130,
                        model,
                        bind: 'position',
                        enableFilter: false,
                        hideSelectedOptionCheck: true,
                        options: [
                            {value: 'auto', label: 'Auto'},
                            {value: 'top', label: 'Top'},
                            {value: 'bottom', label: 'Bottom'},
                            {value: 'left', label: 'Left'},
                            {value: 'right', label: 'Right'}
                        ]
                    })
                }),
                exampleOption({
                    label: 'Backdrop',
                    control: switchInput({model, bind: 'backdrop'}),
                    info: 'Dim the rest of the screen behind the popover.'
                }),
                exampleOption({
                    label: 'Arrow',
                    control: switchInput({model, bind: 'arrow'}),
                    info: 'Draw an arrow that points at the target.'
                })
            ],
            links: [
                {url: '$TB/client-app/src/mobile/popover/PopoverPage.ts', notes: 'This example.'},
                {url: '$HR/cmp/popover/Popover.ts', text: 'Popover source'},
                {url: '$TB/client-app/src/mobile/buttons/ButtonPage.ts', notes: 'MenuButton.'},
                {url: '$TB/client-app/src/mobile/dialog/DialogPage.ts', notes: 'Dialog.'}
            ],
            children: panel({
                className: 'tb-page xh-tiled-bg',
                children: [
                    filler(),
                    div({
                        className: 'tb-card tb-popover-card',
                        children: [
                            div({className: 'tb-card__title', children: 'Orders by fund'}),
                            orderList(),
                            popover({
                                className: classNames(
                                    'tb-popover-trigger',
                                    `tb-popover-trigger--${model.targetAlign}`
                                ),
                                isOpen: model.isOpen,
                                onInteraction: next => (model.isOpen = next),
                                position: model.position,
                                backdrop: model.backdrop,
                                minimal: !model.arrow,
                                children: button({text: 'Settings', icon: Icon.gear()}),
                                content: settingsOptions()
                            })
                        ]
                    }),
                    filler()
                ]
            })
        });
    }
});

// Fund names match the Toolbox portfolio data. The counts and values are fixed samples.
const ORDERS = [
    {name: 'Oak Mount', qty: 12, amount: 4800},
    {name: 'Black Crescent', qty: 3, amount: 1250},
    {name: 'Winter Star', qty: 7, amount: 2975},
    {name: 'Red River', qty: 1, amount: 640},
    {name: 'Hudson Bay', qty: 5, amount: 1930}
];

/** A sample list that the popover's settings control. */
const orderList = hoistCmp.factory<PopoverPageModel>(({model}) =>
    vbox({
        className: classNames('tb-popover-orders', model.compact && 'tb-popover-orders--compact'),
        children: [
            ...ORDERS.map(it => orderRow({key: it.name, ...it})),
            orderRow({
                omit: !model.showTotals,
                className: 'tb-popover-orders__row--total',
                name: 'Total',
                qty: sumBy(ORDERS, 'qty'),
                amount: sumBy(ORDERS, 'amount')
            })
        ]
    })
);

const orderRow = hoistCmp.factory(({className, name, qty, amount}) =>
    hbox({
        className: classNames('tb-popover-orders__row', className),
        children: [
            div({className: 'tb-popover-orders__name', children: name}),
            div({className: 'tb-popover-orders__qty', children: pluralize('order', qty, true)}),
            div({
                className: 'tb-popover-orders__amount',
                children: fmtNumber(amount, {precision: 0})
            })
        ]
    })
);

const settingsOptions = hoistCmp.factory<PopoverPageModel>(({model}) =>
    vbox({
        className: 'tb-popover-options',
        children: [
            optionRow({label: 'Compact rows', bind: 'compact'}),
            optionRow({label: 'Show totals', bind: 'showTotals'}),
            button({
                text: 'Done',
                intent: 'primary',
                outlined: true,
                onClick: () => (model.isOpen = false)
            })
        ]
    })
);

const optionRow = hoistCmp.factory<PopoverPageModel>(({model, label, bind}) =>
    hbox({
        className: 'tb-popover-options__row',
        children: [div(label), filler(), switchInput({model, bind})]
    })
);

class PopoverPageModel extends HoistModel {
    @bindable accessor position: PopoverPosition = 'bottom';
    @bindable accessor backdrop = false;
    @bindable accessor arrow = true;
    @bindable accessor isOpen = false;

    /**
     * Where the button sits in its card. A side position puts it at the far edge, as an app
     * would, so the popover has room to open beside it on a phone.
     */
    get targetAlign(): 'left' | 'center' | 'right' {
        const {position} = this;
        return position === 'left' ? 'right' : position === 'right' ? 'left' : 'center';
    }

    // Settings in the popover.
    @bindable accessor compact = false;
    @bindable accessor showTotals = true;
}
