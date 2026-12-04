import {button} from '@xh/hoist/cmp/button';
import type {DrawerProps} from '@xh/hoist/cmp/drawer';
import {drawer} from '@xh/hoist/cmp/drawer';
import {form, FormModel} from '@xh/hoist/cmp/form';
import {select, switchInput, textArea, textInput} from '@xh/hoist/cmp/input';
import {div, filler, hbox, p, span, vbox} from '@xh/hoist/cmp/layout';
import type {HoistProps, Side} from '@xh/hoist/core';
import {creates, hoistCmp, HoistModel, managed, uses, XH} from '@xh/hoist/core';
import {required} from '@xh/hoist/data';
import {formField} from '@xh/hoist/desktop/cmp/form';
import {panel} from '@xh/hoist/desktop/cmp/panel';
import {toolbar} from '@xh/hoist/desktop/cmp/toolbar';
import {Icon} from '@xh/hoist/icon';
import {action, bindable} from '@xh/hoist/mobx';
import type {ReactElement} from 'react';
import {wrapper} from '../../common/Wrapper';
import './DrawerPanel.scss';

class DrawerPanelModel extends HoistModel {
    @bindable accessor side: Side = null;
    @bindable accessor size: string = '';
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

    /** Shared props for both drawers, from the toolbar, with each drawer's own default side. */
    drawerProps(naturalSide: Side): DrawerProps {
        const {side, size, animate} = this,
            ret: DrawerProps = {side: side ?? naturalSide, animate};

        // Leave size out when blank, so the drawer applies its default.
        const trimmed = size.trim();
        if (trimmed) ret.size = /^\d+$/.test(trimmed) ? parseInt(trimmed) : trimmed;
        return ret;
    }

    @action
    openForm() {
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
            icon: Icon.arrowToRight(),
            description: [
                'A `Drawer` is a modal panel docked to an edge of the window. Use it for a menu',
                'blade, a filter or detail panel, or a short form that should not cover the page.',
                '',
                'It shows over the app with a backdrop and holds keyboard focus while open. It asks',
                'to close on Escape, a click outside, the close button in its title bar, or a change',
                'of route. Set `animate` to slide it in from its side.',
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
            children: panel({
                title: 'Drawers',
                icon: Icon.arrowToRight(),
                className: 'tb-drawer-panel',
                width: 700,
                height: 400,
                tbar: playgroundToolbar(),
                children: [
                    vbox({
                        className: 'tb-drawer-panel__body',
                        children: [
                            p(
                                'Open a drawer with the buttons below. The toolbar sets its side, size and slide. With no side set, the menu docks left and the form docks right.'
                            ),
                            hbox({
                                className: 'tb-drawer-panel__buttons',
                                children: [
                                    button({
                                        text: 'Open Menu Blade',
                                        icon: Icon.bars(),
                                        outlined: true,
                                        onClick: () => (model.menuOpen = true)
                                    }),
                                    button({
                                        text: 'Open Form Drawer',
                                        icon: Icon.edit(),
                                        outlined: true,
                                        onClick: () => model.openForm()
                                    })
                                ]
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

const playgroundToolbar = hoistCmp.factory<DrawerPanelModel>({
    model: uses(DrawerPanelModel),
    render({model}) {
        return toolbar(
            span('Side'),
            select({
                bind: 'side',
                width: 130,
                placeholder: 'Natural',
                enableClear: true,
                options: ['left', 'right', 'top', 'bottom']
            }),
            '-',
            span('Size'),
            textInput({
                bind: 'size',
                width: 150,
                placeholder: 'min(320px, 85%)',
                commitOnChange: true
            }),
            '-',
            switchInput({bind: 'animate', label: 'Animate'})
        );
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
