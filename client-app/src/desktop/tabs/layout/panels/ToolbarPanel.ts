import {filler, hbox, hframe, placeholder, span} from '@xh/hoist/cmp/layout';
import {creates, hoistCmp, XH} from '@xh/hoist/core';
import {button, menuButton} from '@xh/hoist/cmp/button';
import {segmentedControl, select} from '@xh/hoist/desktop/cmp/input';
import {switchInput} from '@xh/hoist/cmp/input';
import {panel} from '@xh/hoist/desktop/cmp/panel';
import {toolbar, toolbarSep} from '@xh/hoist/desktop/cmp/toolbar';
import {Icon, xhLogo} from '@xh/hoist/icon';
import {usStates} from '../../../../core/data/USStates';
import {wrapper, wrapperOption} from '../../../common/Wrapper';
import {ToolbarPanelModel} from './ToolbarPanelModel';

export const toolbarPanel = hoistCmp.factory({
    model: creates(ToolbarPanelModel),

    render({model}) {
        return wrapper({
            title: 'Toolbar',
            icon: Icon.window(),
            description: [
                'Toolbars are horizontal or vertical containers with distinct styling and',
                'managed spacing between their items. Top and bottom toolbar support is built',
                'into `Panel` via its `tbar` and `bbar` props, but toolbars can also be used',
                'on their own and rendered vertically. Items that exceed the available space',
                'collapse into an automatic overflow menu.'
            ],
            links: [
                {
                    url: '$TB/client-app/src/desktop/tabs/layout/panels/ToolbarPanel.ts',
                    notes: 'This example.'
                },
                {
                    url: '$HR/desktop/cmp/panel/README.md#toolbars',
                    text: 'Panel docs',
                    notes: 'Desktop panel guide; panels host toolbars via tbar and bbar.'
                },
                {url: '$HR/desktop/cmp/toolbar/Toolbar.ts', notes: 'Hoist component.'}
            ],
            options: wrapperOption({
                label: 'Compact',
                propName: 'ToolbarProps.compact',
                control: switchInput({model, bind: 'compact'})
            }),
            children: panel({
                title: 'Panel with Toolbars',
                icon: Icon.window(),
                height: '60vh',
                width: '90%',
                tbar: topBar(),
                children: hframe(leftBar(), placeholder(xhLogo({width: 200})), rightBar()),
                bbar: bottomBar()
            })
        });
    }
});

const topBar = hoistCmp.factory<ToolbarPanelModel>(({model}) =>
    toolbar({
        compact: model.compact,
        enableOverflowMenu: true,
        children: [
            button({
                icon: Icon.add(),
                text: 'New',
                intent: 'success'
            }),
            toolbarSep(),
            button({
                icon: Icon.edit(),
                text: 'Edit',
                intent: 'primary'
            }),
            toolbarSep(),
            // `{heading}` entries break a longer menu into labelled sections.
            menuButton({
                icon: Icon.gridPanel(),
                text: 'Views',
                rightIcon: Icon.chevronDown(),
                menuItems: [
                    {heading: 'Current View'},
                    {icon: Icon.edit(), text: 'Rename'},
                    {icon: Icon.copy(), text: 'Duplicate'},
                    {heading: 'All Views'},
                    {icon: Icon.gridPanel(), text: 'Manage'},
                    {icon: Icon.reset(), text: 'Reset to Default'}
                ]
            }),
            filler(),
            // One item, so the switch and the button it arms overflow together. A wider gap, not
            // a separator, sets it apart from the buttons after it: a separator would be left
            // dangling when those buttons overflow.
            hbox({
                alignItems: 'center',
                gap: true,
                marginRight: 'var(--xh-spacing-double)',
                children: [
                    switchInput({
                        bind: 'enableTerminate',
                        label: 'Danger mode'
                    }),
                    button({
                        icon: Icon.skull(),
                        text: 'Terminate',
                        intent: 'danger',
                        disabled: !model.enableTerminate,
                        onClick: () =>
                            XH.toast({message: 'Game over!', icon: Icon.skull(), intent: 'danger'})
                    })
                ]
            }),
            // On a narrow screen these move into the overflow menu first, from the end.
            button({
                icon: Icon.refresh(),
                text: 'Refresh'
            }),
            button({
                icon: Icon.download(),
                text: 'Export'
            }),
            button({
                icon: Icon.print(),
                text: 'Print'
            })
        ]
    })
);

const leftBar = hoistCmp.factory<ToolbarPanelModel>(({model}) =>
    toolbar({
        compact: model.compact,
        vertical: true,
        children: [
            filler(),
            button({icon: Icon.contact()}),
            button({icon: Icon.comment()}),
            toolbarSep(),
            button({icon: Icon.add()}),
            button({icon: Icon.delete()}),
            toolbarSep(),
            button({icon: Icon.gears()}),
            filler()
        ]
    })
);

const rightBar = hoistCmp.factory<ToolbarPanelModel>(({model}) =>
    toolbar({
        compact: model.compact,
        vertical: true,
        children: [button({icon: Icon.contact()})]
    })
);

const bottomBar = hoistCmp.factory<ToolbarPanelModel>(({model}) =>
    toolbar({
        compact: model.compact,
        children: [
            segmentedControl({
                bind: 'visible',
                fill: false,
                compact: model.compact,
                options: [
                    {value: true, label: 'Show', icon: Icon.eye()},
                    {value: false, label: 'Hide', icon: Icon.eyeSlash()}
                ]
            }),
            span({
                children: 'Now you see me...',
                omit: !model.visible
            }),
            filler(),
            select({
                bind: 'state',
                options: usStates,
                placeholder: 'Select a State...',
                leftIcon: Icon.globe()
            }),
            toolbarSep(),
            button({
                text: 'Show Toast',
                onClick: () =>
                    XH.toast({message: `Currently selected State: ${model.state || 'None'}`})
            })
        ]
    })
);
