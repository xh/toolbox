import {button} from '@xh/hoist/cmp/button';
import type {DrawerProps} from '@xh/hoist/cmp/drawer';
import {drawer} from '@xh/hoist/cmp/drawer';
import {form, FormModel} from '@xh/hoist/cmp/form';
import {select, switchInput, textArea, textInput} from '@xh/hoist/cmp/input';
import {div, filler, hbox, vbox} from '@xh/hoist/cmp/layout';
import type {HoistProps, Side} from '@xh/hoist/core';
import {creates, hoistCmp, HoistModel, managed, uses, XH} from '@xh/hoist/core';
import {required} from '@xh/hoist/data';
import {formField} from '@xh/hoist/desktop/cmp/form';
import {panel} from '@xh/hoist/desktop/cmp/panel';
import {Icon} from '@xh/hoist/icon';
import {action, bindable, observable} from '@xh/hoist/mobx';
import type {ReactElement} from 'react';
import {sidebarIcon} from '../../../core/Icons';
import {wrapper, wrapperOption} from '../../common/Wrapper';
import './DrawerPanel.scss';

class DrawerPanelModel extends HoistModel {
    @bindable accessor side: Side = null;
    @bindable accessor size: string = '';
    @bindable accessor animate = true;

    @bindable accessor menuOpen = false;
    @bindable accessor formOpen = false;

    /** True when the open drawer covers only the demo panel, false when it covers the viewport. */
    @observable accessor inline = false;

    @managed formModel = new FormModel({
        fields: [
            {name: 'name', rules: [required]},
            {name: 'region', rules: [required]},
            {name: 'notes'}
        ]
    });

    /** Shared props for both drawers, from the toolbar, with each drawer's own default side. */
    drawerProps(naturalSide: Side): DrawerProps {
        const {side, size, animate, inline} = this,
            ret: DrawerProps = {side: side ?? naturalSide, animate, inline};

        // Leave size out when blank, so the drawer applies its default.
        const trimmed = size.trim();
        if (trimmed) ret.size = /^\d+$/.test(trimmed) ? parseInt(trimmed) : trimmed;
        return ret;
    }

    @action
    openMenu(inline: boolean) {
        this.formOpen = false;
        this.inline = inline;
        this.menuOpen = true;
    }

    @action
    openForm(inline: boolean) {
        this.menuOpen = false;
        this.inline = inline;
        this.formModel.init();
        this.formOpen = true;
    }

    async saveFormAsync() {
        const {formModel} = this;
        if (!(await formModel.validateAsync({display: true}))) return;
        const {name, region} = formModel.getData();
        this.formOpen = false;
        XH.successToast(`Saved ${name} (${region}).`);
    }

    async confirmClearAsync() {
        const confirmed = await XH.confirm({
            title: 'Clear Recent Items',
            message: 'Clear your recent items? The menu stays open behind this dialog.',
            confirmProps: {text: 'Clear', intent: 'danger', outlined: true}
        });
        if (confirmed) XH.successToast('Recent items cleared.');
    }
}

export const drawerPanel = hoistCmp.factory({
    displayName: 'DrawerPanel',
    model: creates(() => DrawerPanelModel),

    render({model}) {
        return wrapper({
            title: 'Drawer',
            icon: sidebarIcon(),
            description: [
                'A `Drawer` is a modal container docked to an edge of the window. Use it for a menu',
                'blade, a filter or detail panel, or a short form that should not cover the page.',
                '',
                'By default it shows over the whole app with a backdrop, and holds keyboard focus',
                'while open. It asks to close on Escape, a click outside, the close button in its',
                'title bar, or a change of route. Set `animate` to slide it in from its side.',
                '',
                'Set `inline` to cover only its parent, such as a panel. An inline drawer is not',
                'modal - the rest of the app stays usable. Open either mode from the cards below.',
                '',
                'The same component works on desktop and mobile - the mobile app uses one for its',
                'navigation blade.'
            ],
            links: [
                {
                    url: '$TB/client-app/src/desktop/tabs/layout/DrawerPanel.ts',
                    notes: 'This example.'
                },
                {url: '$HR/cmp/drawer/Drawer.ts', notes: 'Hoist Drawer component.'},
                {
                    url: '$TB/client-app/src/mobile/cmp/navBlade/NavBlade.ts',
                    notes: 'Mobile navigation blade, built on Drawer.'
                }
            ],
            options: [
                wrapperOption({
                    label: 'Side',
                    propName: 'DrawerProps.side',
                    control: select({
                        model,
                        bind: 'side',
                        width: 130,
                        placeholder: 'Natural',
                        enableClear: true,
                        options: ['left', 'right', 'top', 'bottom']
                    }),
                    info: 'With no side set, the menu docks left and the form docks right.'
                }),
                wrapperOption({
                    label: 'Size',
                    propName: 'DrawerProps.size',
                    control: textInput({
                        model,
                        bind: 'size',
                        width: 130,
                        placeholder: 'min(320px, 85%)',
                        commitOnChange: true
                    }),
                    info: 'Pixels, or any CSS length.'
                }),
                wrapperOption({
                    label: 'Animate',
                    propName: 'DrawerProps.animate',
                    control: switchInput({model, bind: 'animate'})
                })
            ],
            children: panel({
                title: 'Drawer Modes',
                icon: sidebarIcon(),
                className: 'tb-drawer-panel',
                height: 450,
                width: 760,
                maxWidth: '100%',
                children: [
                    hbox({
                        className: 'tb-drawer-panel__body',
                        children: [
                            modeCard({
                                mode: 'inline',
                                title: 'Inline',
                                tagline: 'Covers only this panel.',
                                facts: [
                                    'Docks inside its parent, no backdrop',
                                    'Not modal - the rest of the app stays usable',
                                    'Good for a detail or filter pane'
                                ],
                                side: model.side ?? 'left',
                                onMenu: () => model.openMenu(true),
                                onForm: () => model.openForm(true)
                            }),
                            modeCard({
                                mode: 'viewport',
                                title: 'Viewport',
                                tagline: 'Covers the whole app.',
                                facts: [
                                    'Docks to the window, over a dimmed backdrop',
                                    'Modal - holds focus until closed',
                                    'Good for navigation or a short form'
                                ],
                                side: model.side ?? 'left',
                                onMenu: () => model.openMenu(false),
                                onForm: () => model.openForm(false)
                            })
                        ]
                    }),
                    menuDrawer(),
                    formDrawer()
                ]
            })
        });
    }
});

//------------------------
// Mode cards
//------------------------
interface ModeCardProps extends HoistProps {
    mode: 'inline' | 'viewport';
    title: string;
    tagline: string;
    facts: string[];
    side: Side;
    onMenu: () => void;
    onForm: () => void;
}

const modeCard = hoistCmp.factory<ModeCardProps>({
    model: false,
    render({mode, title, tagline, facts, side, onMenu, onForm}) {
        const drawerEl = div({className: `tb-drawer-mode__drawer tb-drawer-mode__drawer--${side}`});
        return vbox({
            className: `tb-drawer-mode tb-drawer-mode--${mode}`,
            children: [
                // Schematic: an app window holding a panel, with the drawer docked to one or the other.
                div({
                    className: 'tb-drawer-mode__window',
                    children:
                        mode === 'inline'
                            ? [div({className: 'tb-drawer-mode__host', children: drawerEl})]
                            : [
                                  div({className: 'tb-drawer-mode__host'}),
                                  div({className: 'tb-drawer-mode__scrim'}),
                                  drawerEl
                              ]
                }),
                div({className: 'tb-drawer-mode__title', children: title}),
                div({className: 'tb-drawer-mode__tagline', children: tagline}),
                vbox({
                    className: 'tb-drawer-mode__facts',
                    children: facts.map(f => div({className: 'tb-drawer-mode__fact', children: f}))
                }),
                hbox({
                    className: 'tb-drawer-mode__buttons',
                    children: [
                        button({
                            text: 'Menu Blade',
                            className: 'tb-drawer-mode__button',
                            size: 'large',
                            flex: 1,
                            icon: Icon.bars(),
                            outlined: true,
                            onClick: onMenu
                        }),
                        button({
                            text: 'Form Drawer',
                            className: 'tb-drawer-mode__button',
                            size: 'large',
                            flex: 1,
                            icon: Icon.edit(),
                            outlined: true,
                            onClick: onForm
                        })
                    ]
                })
            ]
        });
    }
});

//------------------------
// Menu blade
//------------------------
const menuDrawer = hoistCmp.factory<DrawerPanelModel>({
    model: uses(DrawerPanelModel),
    render({model}) {
        return drawer({
            ...model.drawerProps('left'),
            className: 'tb-drawer-menu',
            isOpen: model.menuOpen,
            onClose: () => (model.menuOpen = false),
            children: [
                hbox({
                    className: 'tb-drawer-menu__header',
                    children: [
                        Icon.boxFull({
                            prefix: 'fal',
                            size: '2x',
                            className: 'tb-drawer-menu__logo'
                        }),
                        vbox(
                            div({className: 'tb-drawer-menu__title', children: XH.clientAppName}),
                            div({
                                className: 'tb-drawer-menu__subtitle',
                                children: `v${XH.getEnv('clientVersion')}`
                            })
                        )
                    ]
                }),
                div({
                    className: 'tb-drawer-menu__nav',
                    children: [
                        menuRow({
                            icon: Icon.home(),
                            text: 'Home',
                            onClick: () => XH.navigate('default.home')
                        }),
                        menuRow({
                            icon: Icon.grid(),
                            text: 'Grids',
                            onClick: () => XH.navigate('default.grids')
                        }),
                        menuRow({
                            icon: Icon.edit(),
                            text: 'Forms',
                            onClick: () => XH.navigate('default.forms')
                        }),
                        menuRow({
                            icon: Icon.trash(),
                            text: 'Clear Recent Items...',
                            onClick: () => model.confirmClearAsync()
                        })
                    ]
                })
            ]
        });
    }
});

interface MenuRowProps extends HoistProps {
    icon: ReactElement;
    text: string;
    onClick: () => void;
}

const menuRow = hoistCmp.factory<MenuRowProps>({
    model: false,
    render({icon, text, onClick}) {
        return button({
            className: 'tb-drawer-menu__row',
            icon,
            text,
            minimal: true,
            onClick
        });
    }
});

//------------------------
// Form drawer
//------------------------
const formDrawer = hoistCmp.factory<DrawerPanelModel>({
    model: uses(DrawerPanelModel),
    render({model}) {
        return drawer({
            ...model.drawerProps('right'),
            title: 'New Contact',
            icon: Icon.user(),
            isOpen: model.formOpen,
            onClose: () => (model.formOpen = false),
            children: panel({
                children: form({
                    fieldDefaults: {inline: false},
                    children: vbox({
                        className: 'tb-drawer-form',
                        children: [
                            formField({field: 'name', children: textInput({autoFocus: true})}),
                            formField({
                                field: 'region',
                                children: select({
                                    options: ['Americas', 'EMEA', 'APAC'],
                                    enableFilter: true
                                })
                            }),
                            formField({field: 'notes', children: textArea({height: 100})})
                        ]
                    })
                }),
                bbar: [
                    filler(),
                    button({text: 'Cancel', onClick: () => (model.formOpen = false)}),
                    button({
                        text: 'Save',
                        icon: Icon.check(),
                        intent: 'success',
                        outlined: true,
                        onClick: () => model.saveFormAsync()
                    })
                ]
            })
        });
    }
});
