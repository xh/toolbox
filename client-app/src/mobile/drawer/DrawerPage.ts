import {button} from '@xh/hoist/cmp/button';
import type {DrawerProps} from '@xh/hoist/cmp/drawer';
import {drawer} from '@xh/hoist/cmp/drawer';
import {form, FormModel} from '@xh/hoist/cmp/form';
import {select, switchInput, textArea, textInput} from '@xh/hoist/cmp/input';
import {div, filler, hbox, vbox} from '@xh/hoist/cmp/layout';
import type {HoistProps, Side} from '@xh/hoist/core';
import {creates, hoistCmp, HoistModel, managed, uses, XH} from '@xh/hoist/core';
import {required} from '@xh/hoist/data';
import {Icon} from '@xh/hoist/icon';
import {action, bindable} from '@xh/hoist/mobx';
import {formField} from '@xh/hoist/mobile/cmp/form';
import {segmentedControl} from '@xh/hoist/mobile/cmp/input';
import {panel} from '@xh/hoist/mobile/cmp/panel';
import type {ReactElement} from 'react';
import {sidebarIcon} from '../../core/Icons';
import {exampleOption, exampleScreen} from '../cmp/example/ExampleScreen';
import './DrawerPage.scss';

class DrawerPageModel extends HoistModel {
    /** Edge to dock to, or 'auto' for each drawer's own default. */
    @bindable accessor side: Side | 'auto' = 'auto';
    @bindable accessor animate = true;

    @bindable accessor menuOpen = false;
    @bindable accessor formOpen = false;

    @managed formModel = new FormModel({
        fields: [
            {name: 'name', rules: [required]},
            {name: 'region', rules: [required]},
            {name: 'notes'}
        ]
    });

    /** Edge a drawer docks to, given its own default. */
    sideFor(naturalSide: Side): Side {
        return this.side === 'auto' ? naturalSide : this.side;
    }

    drawerProps(naturalSide: Side): DrawerProps {
        return {side: this.sideFor(naturalSide), animate: this.animate};
    }

    @action
    openMenu() {
        this.formOpen = false;
        this.menuOpen = true;
    }

    @action
    openForm() {
        this.menuOpen = false;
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

export const drawerPage = hoistCmp.factory({
    displayName: 'DrawerPage',
    model: creates(() => DrawerPageModel),

    render({model}) {
        return exampleScreen({
            title: 'Drawer',
            icon: sidebarIcon(),
            description: [
                'A `Drawer` is a modal container docked to an edge of the screen. Use it for a menu',
                'blade, a filter or detail panel, or a short form that should not cover the page.',
                '',
                'It shows over the whole app with a backdrop and holds focus while open. It asks to',
                'close on a tap outside, the close button in its title bar, or a change of route.',
                'Set `animate` to slide it in from its side.',
                '',
                'The mobile navigation blade, opened from the app bar, is built on `Drawer`.'
            ],
            links: [
                {url: '$TB/client-app/src/mobile/drawer/DrawerPage.ts', notes: 'This example.'},
                {url: '$HR/cmp/drawer/Drawer.ts', notes: 'Hoist Drawer component.'},
                {
                    url: '$TB/client-app/src/mobile/cmp/navBlade/NavBlade.ts',
                    notes: 'Mobile navigation blade, built on Drawer.'
                }
            ],
            options: [
                exampleOption({
                    label: 'Side',
                    control: segmentedControl({
                        model,
                        bind: 'side',
                        fill: false,
                        options: [
                            {value: 'auto', label: 'Auto'},
                            {value: 'left', label: 'Left'},
                            {value: 'right', label: 'Right'},
                            {value: 'bottom', label: 'Bottom'}
                        ]
                    }),
                    info: 'Auto docks the menu left and the form right.'
                }),
                exampleOption({
                    label: 'Animate',
                    control: switchInput({model, bind: 'animate'})
                })
            ],
            children: panel({
                className: 'tb-page xh-tiled-bg',
                scrollable: true,
                children: [
                    drawerCard({
                        title: 'Menu Blade',
                        subtitle: 'Navigation and actions, docked left.',
                        side: model.sideFor('left'),
                        icon: Icon.bars(),
                        onClick: () => model.openMenu()
                    }),
                    drawerCard({
                        title: 'Form Drawer',
                        subtitle: 'A short form with Cancel and Save, docked right.',
                        side: model.sideFor('right'),
                        icon: Icon.edit(),
                        onClick: () => model.openForm()
                    }),
                    menuDrawer(),
                    formDrawer()
                ]
            })
        });
    }
});

//------------------------
// Cards
//------------------------
interface DrawerCardProps extends HoistProps {
    title: string;
    subtitle: string;
    side: Side;
    icon: ReactElement;
    onClick: () => void;
}

const drawerCard = hoistCmp.factory<DrawerCardProps>({
    model: false,
    render({title, subtitle, side, icon, onClick}) {
        return div({
            className: 'tb-card tb-drawer-card',
            children: [
                // Schematic: a phone screen with the drawer docked to one edge, over a dimmed page.
                div({
                    className: 'tb-drawer-card__screen',
                    children: [
                        div({className: 'tb-drawer-card__scrim'}),
                        div({
                            className: `tb-drawer-card__drawer tb-drawer-card__drawer--${side}`
                        })
                    ]
                }),
                div({className: 'tb-card__title', children: title}),
                div({className: 'tb-drawer-card__subtitle', children: subtitle}),
                button({
                    text: `Open ${title}`,
                    icon,
                    size: 'large',
                    outlined: true,
                    width: '100%',
                    onClick
                })
            ]
        });
    }
});

//------------------------
// Menu blade
//------------------------
const menuDrawer = hoistCmp.factory<DrawerPageModel>({
    model: uses(DrawerPageModel),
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
                            onClick: () => XH.navigate('default')
                        }),
                        menuRow({
                            icon: Icon.grid(),
                            text: 'Grid',
                            onClick: () => XH.navigate('default.grid')
                        }),
                        menuRow({
                            icon: Icon.edit(),
                            text: 'Form',
                            onClick: () => XH.navigate('default.form')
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
        return hbox({
            className: 'tb-drawer-menu__row',
            onClick,
            children: [div({className: 'tb-drawer-menu__row-icon', children: icon}), text]
        });
    }
});

//------------------------
// Form drawer
//------------------------
const formDrawer = hoistCmp.factory<DrawerPageModel>({
    model: uses(DrawerPageModel),
    render({model}) {
        return drawer({
            ...model.drawerProps('right'),
            title: 'New Contact',
            icon: Icon.user(),
            isOpen: model.formOpen,
            onClose: () => (model.formOpen = false),
            children: panel({
                scrollable: true,
                children: form({
                    fieldDefaults: {inline: false},
                    children: vbox({
                        className: 'tb-drawer-form',
                        children: [
                            formField({field: 'name', children: textInput()}),
                            formField({
                                field: 'region',
                                children: select({options: ['Americas', 'EMEA', 'APAC']})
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
