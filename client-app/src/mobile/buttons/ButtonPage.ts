import {div, hbox} from '@xh/hoist/cmp/layout';
import {creates, hoistCmp, XH} from '@xh/hoist/core';
import {Icon} from '@xh/hoist/icon';
import {button, menuButton, splitButton} from '@xh/hoist/cmp/button';
import {buttonGroupInput} from '@xh/hoist/mobile/cmp/input';
import {switchInput} from '@xh/hoist/cmp/input';
import {panel} from '@xh/hoist/mobile/cmp/panel';
import classNames from 'classnames';
import {exampleOption, exampleScreen} from '../cmp/example/ExampleScreen';
import './ButtonPage.scss';
import {ButtonPageModel} from './ButtonPageModel';

export const buttonPage = hoistCmp.factory({
    model: creates(ButtonPageModel),

    render({model}) {
        return exampleScreen({
            title: 'Buttons',
            icon: Icon.pointerUp(),
            description: [
                'Hoist `button` triggers actions on tap, with intents, minimal / outlined variants,',
                'and `buttonGroupInput` for segmented selection. `menuButton` opens a menu of actions,',
                'and `splitButton` joins a main action to one. Toggle the states here to see how each',
                'variant responds.'
            ],
            options: [
                exampleOption({label: 'Disabled', control: switchInput({model, bind: 'disabled'})}),
                exampleOption({label: 'Active', control: switchInput({model, bind: 'active'})}),
                exampleOption({label: 'Toolbar', control: switchInput({model, bind: 'toolbar'})})
            ],
            links: [
                {url: '$TB/client-app/src/mobile/buttons/ButtonPage.ts', notes: 'This example.'},
                {url: '$HR/cmp/button/Button.ts', text: 'Button source - shared with desktop'},
                {url: '$HR/cmp/button/MenuButton.ts', text: 'MenuButton source'},
                {url: '$HR/cmp/button/SplitButton.ts', text: 'SplitButton source'}
            ],
            children: panel({
                scrollable: true,
                className: 'tb-page tb-button-page xh-tiled-bg',
                children: [
                    featurePanel(),
                    buttonPanel(),
                    buttonPanel({intent: 'primary'}),
                    buttonPanel({intent: 'success'}),
                    buttonPanel({intent: 'warning'}),
                    buttonPanel({intent: 'danger'})
                ]
            })
        });
    }
});

/** Sizes, the loading state, a MenuButton and a SplitButton - each shared with desktop. */
const featurePanel = hoistCmp.factory<ButtonPageModel>(({model}) => {
    const {disabled, active} = model;
    return div({
        className: 'tb-card tb-button-page__panel',
        children: [
            div({className: 'tb-card__title', children: 'Sizes, loading and menus'}),
            hbox({
                className: 'tb-button-page__row',
                children: [
                    button({text: 'Compact', size: 'compact', disabled, active}),
                    button({text: 'Standard', disabled, active}),
                    button({text: 'Large', size: 'large', disabled, active})
                ]
            }),
            hbox({
                className: 'tb-button-page__row',
                children: [
                    button({
                        text: 'Save',
                        icon: Icon.check(),
                        intent: 'primary',
                        loading: model.saveTask,
                        disabled,
                        onClick: () => model.saveAsync()
                    }),
                    menuButton({
                        text: 'Actions',
                        icon: Icon.ellipsisVertical(),
                        disabled,
                        menuItems: [
                            {
                                text: 'Edit',
                                icon: Icon.edit(),
                                actionFn: () => XH.toast({message: 'Edit selected'})
                            },
                            {
                                text: 'Duplicate',
                                icon: Icon.copy(),
                                actionFn: () => XH.toast({message: 'Duplicate selected'})
                            },
                            '-',
                            {
                                text: 'Delete',
                                icon: Icon.delete(),
                                intent: 'danger',
                                actionFn: () => XH.toast({message: 'Delete selected'})
                            }
                        ]
                    }),
                    splitButton({
                        text: 'Save',
                        intent: 'primary',
                        loading: model.saveTask,
                        disabled,
                        onClick: () => model.saveAsync(),
                        menuItems: [
                            {text: 'Save As...', actionFn: () => XH.toast({message: 'Save As...'})},
                            {
                                text: 'Save a Copy',
                                actionFn: () => XH.toast({message: 'Saved a copy'})
                            }
                        ]
                    })
                ]
            })
        ]
    });
});

const buttonPanel = hoistCmp.factory<ButtonPageModel>(({model, intent}) => {
    const {disabled, active, toolbar} = model;
    return div({
        className: classNames(
            'tb-card tb-button-page__panel',
            toolbar ? 'tb-button-page__panel--toolbar' : null
        ),
        children: [
            div({
                className: 'tb-card__title',
                children: `Intent: ${intent ?? 'none (default)'}`
            }),
            hbox({
                className: 'tb-button-page__row',
                children: [
                    button({
                        text: 'Default',
                        intent,
                        disabled,
                        active
                    }),
                    button({
                        icon: Icon.checkCircle(),
                        intent,
                        disabled,
                        active
                    }),
                    button({
                        text: 'Default',
                        icon: Icon.checkCircle(),
                        intent,
                        disabled,
                        active
                    })
                ]
            }),
            hbox({
                className: 'tb-button-page__row',
                children: [
                    button({
                        text: 'Minimal',
                        minimal: true,
                        intent,
                        disabled,
                        active
                    }),
                    button({
                        icon: Icon.checkCircle(),
                        minimal: true,
                        intent,
                        disabled,
                        active
                    }),
                    button({
                        text: 'Minimal',
                        icon: Icon.checkCircle(),
                        minimal: true,
                        intent,
                        disabled,
                        active
                    })
                ]
            }),
            hbox({
                className: 'tb-button-page__row',
                children: [
                    button({
                        text: 'Outlined',
                        outlined: true,
                        intent,
                        disabled,
                        active
                    }),
                    button({
                        icon: Icon.checkCircle(),
                        outlined: true,
                        intent,
                        disabled,
                        active
                    }),
                    button({
                        text: 'Outlined',
                        icon: Icon.checkCircle(),
                        outlined: true,
                        intent,
                        disabled,
                        active
                    })
                ]
            }),
            hbox({
                className: 'tb-button-page__row',
                children: buttonGroupInput({
                    bind: 'activeButton',
                    intent,
                    disabled,
                    children: [
                        button({text: 'v1', icon: Icon.checkCircle(), value: 'v1'}),
                        button({text: 'v2', icon: Icon.xCircle(), value: 'v2'}),
                        button({text: 'v3', icon: Icon.users(), value: 'v3'})
                    ]
                })
            }),
            hbox({
                className: 'tb-button-page__row',
                children: buttonGroupInput({
                    bind: 'activeButton',
                    minimal: true,
                    intent,
                    disabled,
                    children: [
                        button({text: 'v1', icon: Icon.checkCircle(), value: 'v1'}),
                        button({text: 'v2', icon: Icon.xCircle(), value: 'v2'}),
                        button({text: 'v3', icon: Icon.users(), value: 'v3'})
                    ]
                })
            }),
            hbox({
                className: 'tb-button-page__row',
                children: buttonGroupInput({
                    bind: 'activeButton',
                    outlined: true,
                    intent,
                    disabled,
                    children: [
                        button({text: 'v1', icon: Icon.checkCircle(), value: 'v1'}),
                        button({text: 'v2', icon: Icon.xCircle(), value: 'v2'}),
                        button({text: 'v3', icon: Icon.users(), value: 'v3'})
                    ]
                })
            })
        ]
    });
});
