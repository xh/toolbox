import {button} from '@xh/hoist/cmp/button';
import type {DialogProps} from '@xh/hoist/cmp/dialog';
import {dialog} from '@xh/hoist/cmp/dialog';
import {form, FormModel} from '@xh/hoist/cmp/form';
import {numberInput, select, switchInput, textInput} from '@xh/hoist/cmp/input';
import {div, filler, p, vbox} from '@xh/hoist/cmp/layout';
import type {HoistProps} from '@xh/hoist/core';
import {creates, hoistCmp, HoistModel, managed, uses, XH} from '@xh/hoist/core';
import {required} from '@xh/hoist/data';
import {Icon} from '@xh/hoist/icon';
import {action, bindable} from '@xh/hoist/mobx';
import {formField} from '@xh/hoist/mobile/cmp/form';
import {dateInput, segmentedControl} from '@xh/hoist/mobile/cmp/input';
import {dialogPanel, panel} from '@xh/hoist/mobile/cmp/panel';
import {range} from 'lodash';
import type {ReactElement} from 'react';
import {exampleAction, exampleOption, exampleScreen} from '../cmp/example/ExampleScreen';
import './DialogPage.scss';

type DialogKind = 'basic' | 'form' | 'tall' | 'panel' | 'maximizable' | 'fullScreen';
type CloseButtonMode = 'auto' | 'show' | 'hide';

class DialogPageModel extends HoistModel {
    /** The dialog showing now, if any. */
    @bindable accessor openKind: DialogKind = null;

    @bindable accessor canOutsideClickClose = true;
    @bindable accessor canEscapeKeyClose = true;
    @bindable accessor closeButton: CloseButtonMode = 'auto';

    /** Lines of text in the tall dialog. */
    @bindable accessor lines = 40;

    @managed formModel = new FormModel({
        fields: [
            {name: 'name', rules: [required]},
            {name: 'region', rules: [required]},
            {name: 'startDate', rules: [required]}
        ]
    });

    /** Props shared by the dialogs that can be dismissed, from the options. */
    dialogPropsFor(kind: DialogKind): DialogProps {
        const {canOutsideClickClose, canEscapeKeyClose, closeButton} = this;
        return {
            isOpen: this.openKind === kind,
            onClose: () => this.close(),
            canOutsideClickClose,
            canEscapeKeyClose,
            // Leave it unset for 'auto', so the dialog shows the button when it has an `onClose`.
            isCloseButtonShown: closeButton === 'auto' ? undefined : closeButton === 'show'
        };
    }

    @action
    open(kind: DialogKind) {
        if (kind === 'form' || kind === 'fullScreen') this.formModel.init();
        this.openKind = kind;
    }

    @action
    close() {
        this.openKind = null;
    }

    async saveFormAsync() {
        const {formModel} = this;
        if (!(await formModel.validateAsync({display: true}))) return;
        const {name, region} = formModel.getData();
        this.close();
        XH.successToast(`Saved ${name} (${region}).`);
    }
}

export const dialogPage = hoistCmp.factory({
    displayName: 'DialogPage',
    model: creates(() => DialogPageModel),

    render({model}) {
        return exampleScreen({
            title: 'Dialog',
            icon: Icon.window(),
            description: [
                'A `Dialog` is a modal card centered over the app, with a backdrop. It holds focus',
                'while open and stops the page behind it from scrolling. One component serves',
                'desktop and mobile.',
                '',
                'The dialog asks to close on a tap outside or its close button, by calling `onClose`.',
                'With no `onClose` it has no close button and cannot be dismissed, so its own buttons',
                'must close it.',
                '',
                'The recommended content is one `panel`. Put buttons in its `bbar`. Pass',
                '`contentBoxProps: {padding: true}` for padding, and `scrollable: true` for tall',
                'content. A tall dialog keeps its title and buttons on screen. Layout props such as',
                '`width` size the dialog.',
                '',
                'A `DialogPanel` is a full-screen dialog for a longer form or task.',
                '',
                'For alerts and confirmations, use `XH.alert()` and `XH.confirm()` - see Popups.'
            ],
            links: [
                {url: '$TB/client-app/src/mobile/dialog/DialogPage.ts', notes: 'This example.'},
                {url: '$HR/cmp/dialog/Dialog.ts', notes: 'Hoist Dialog component.'},
                {url: '$HR/mobile/cmp/panel/DialogPanel.ts', notes: 'Full-screen dialog panel.'},
                {
                    url: '$TB/client-app/src/mobile/popups/PopupsPage.ts',
                    notes: 'Alerts and confirms.'
                },
                {
                    url: '$TB/client-app/src/mobile/popover/PopoverPage.ts',
                    notes: 'Popover and Dialog.'
                }
            ],
            options: [
                exampleOption({
                    label: 'Outside tap',
                    control: switchInput({model, bind: 'canOutsideClickClose'}),
                    info: 'Close on a tap outside the dialog.'
                }),
                exampleOption({
                    label: 'Escape key',
                    control: switchInput({model, bind: 'canEscapeKeyClose'}),
                    info: 'Close when Escape is pressed, with a hardware keyboard.'
                }),
                exampleOption({
                    label: 'Close button',
                    control: segmentedControl({
                        model,
                        bind: 'closeButton',
                        fill: false,
                        options: [
                            {value: 'auto', label: 'Auto'},
                            {value: 'show', label: 'Show'},
                            {value: 'hide', label: 'Hide'}
                        ]
                    }),
                    info: 'Auto shows the button when the dialog has an `onClose`.'
                }),
                exampleOption({
                    label: 'Tall lines',
                    control: numberInput({
                        model,
                        bind: 'lines',
                        width: 90,
                        min: 1,
                        max: 400,
                        commitOnChange: true
                    }),
                    info: 'Lines of text in the tall dialog.'
                }),
                exampleAction({
                    text: 'Toggle Light / Dark',
                    icon: Icon.moon(),
                    onClick: () => XH.toggleTheme()
                })
            ],
            children: panel({
                className: 'tb-page xh-tiled-bg',
                scrollable: true,
                children: [
                    div({
                        className: 'tb-card tb-dialog-list',
                        children: [
                            dialogRow({
                                title: 'Basic',
                                subtitle: 'A title, a body and two buttons.',
                                icon: Icon.window(),
                                onOpen: () => model.open('basic')
                            }),
                            dialogRow({
                                title: 'Form',
                                subtitle: 'Inputs in the body, with a select and a date input.',
                                icon: Icon.edit(),
                                onOpen: () => model.open('form')
                            }),
                            dialogRow({
                                title: 'Tall',
                                subtitle:
                                    'The title and buttons stay on screen and the body scrolls.',
                                icon: Icon.arrowsUpDown(),
                                onOpen: () => model.open('tall')
                            }),
                            dialogRow({
                                title: 'Panel',
                                subtitle: 'A panel as content, with its own toolbar.',
                                icon: Icon.layout(),
                                onOpen: () => model.open('panel')
                            }),
                            dialogRow({
                                title: 'Maximizable',
                                subtitle: 'A title bar button grows the dialog to fill the screen.',
                                icon: Icon.windowMaximize(),
                                onOpen: () => model.open('maximizable')
                            }),
                            dialogRow({
                                title: 'DialogPanel',
                                subtitle: 'A full-screen dialog for a longer form.',
                                icon: Icon.expand(),
                                onOpen: () => model.open('fullScreen')
                            })
                        ]
                    }),
                    basicDialog(),
                    formDialog(),
                    tallDialog(),
                    panelDialog(),
                    maximizableDialog(),
                    fullScreenDialog()
                ]
            })
        });
    }
});

//------------------------
// Rows
//------------------------
interface DialogRowProps extends HoistProps {
    title: string;
    subtitle: string;
    icon: ReactElement;
    onOpen: () => void;
}

/** A row that opens one dialog on a tap. */
const dialogRow = hoistCmp.factory<DialogRowProps>({
    model: false,
    render({title, subtitle, icon, onOpen}) {
        return div({
            className: 'tb-dialog-list__row',
            role: 'button',
            onClick: onOpen,
            children: [
                div({className: 'tb-dialog-list__icon', children: icon}),
                vbox({
                    className: 'tb-dialog-list__text',
                    children: [
                        div({className: 'tb-dialog-list__title', children: title}),
                        div({className: 'tb-dialog-list__subtitle', children: subtitle})
                    ]
                }),
                Icon.chevronRight({className: 'tb-dialog-list__caret'})
            ]
        });
    }
});

//------------------------
// Dialogs
//------------------------
const basicDialog = hoistCmp.factory<DialogPageModel>({
    model: uses(DialogPageModel),
    render({model}) {
        return dialog({
            ...model.dialogPropsFor('basic'),
            title: 'Basic Dialog',
            children: panel({
                contentBoxProps: {padding: true},
                children: [
                    p(
                        'A dialog is modal. It sits over a backdrop and blocks the page until closed.'
                    ),
                    p('Use it when the user must decide or finish a step before going on.')
                ],
                bbar: [
                    filler(),
                    button({text: 'Cancel', onClick: () => model.close()}),
                    button({
                        text: 'OK',
                        intent: 'primary',
                        outlined: true,
                        onClick: () => model.close()
                    })
                ]
            })
        });
    }
});

const formDialog = hoistCmp.factory<DialogPageModel>({
    model: uses(DialogPageModel),
    render({model}) {
        return dialog({
            ...model.dialogPropsFor('form'),
            title: 'New Contact',
            children: panel({
                contentBoxProps: {padding: true},
                children: formFields(),
                bbar: [
                    filler(),
                    button({text: 'Cancel', onClick: () => model.close()}),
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

const formFields = hoistCmp.factory<DialogPageModel>({
    model: uses(DialogPageModel),
    render() {
        return form({
            fieldDefaults: {inline: false},
            children: vbox({
                children: [
                    formField({field: 'name', children: textInput()}),
                    formField({
                        field: 'region',
                        children: select({options: ['Americas', 'EMEA', 'APAC']})
                    }),
                    formField({field: 'startDate', children: dateInput({valueType: 'localDate'})})
                ]
            })
        });
    }
});

const tallDialog = hoistCmp.factory<DialogPageModel>({
    model: uses(DialogPageModel),
    render({model}) {
        return dialog({
            ...model.dialogPropsFor('tall'),
            title: 'Tall Dialog',
            children: panel({
                contentBoxProps: {padding: true},
                scrollable: true,
                children: range(model.lines).map(i =>
                    p({
                        key: i,
                        children: `Line ${i + 1}. The body scrolls. The title and buttons stay in view.`
                    })
                ),
                bbar: [
                    filler(),
                    button({
                        text: 'Close',
                        intent: 'primary',
                        outlined: true,
                        onClick: () => model.close()
                    })
                ]
            })
        });
    }
});

const panelDialog = hoistCmp.factory<DialogPageModel>({
    model: uses(DialogPageModel),
    render({model}) {
        return dialog({
            ...model.dialogPropsFor('panel'),
            title: 'Panel Content',
            children: panel({
                className: 'tb-dialog-page__inner',
                scrollable: true,
                children: div(
                    range(30).map(i =>
                        div({key: i, className: 'tb-dialog-page__row', children: `Item ${i + 1}`})
                    )
                ),
                bbar: [
                    filler(),
                    button({
                        text: 'Close',
                        intent: 'primary',
                        outlined: true,
                        onClick: () => model.close()
                    })
                ]
            })
        });
    }
});

// A `DialogModel`, here from `modelConfig`, adds the maximize button to the title bar.
const maximizableDialog = hoistCmp.factory<DialogPageModel>({
    model: uses(DialogPageModel),
    render({model}) {
        return dialog({
            ...model.dialogPropsFor('maximizable'),
            title: 'Maximizable',
            modelConfig: {maximizable: true},
            children: panel({
                contentBoxProps: {padding: true},
                scrollable: true,
                children: p(
                    'Tap the button in the title bar to fill the screen, and again to restore.'
                ),
                bbar: [
                    filler(),
                    button({
                        text: 'Close',
                        intent: 'primary',
                        outlined: true,
                        onClick: () => model.close()
                    })
                ]
            })
        });
    }
});

const fullScreenDialog = hoistCmp.factory<DialogPageModel>({
    model: uses(DialogPageModel),
    render({model}) {
        return dialogPanel({
            isOpen: model.openKind === 'fullScreen',
            title: 'New Contact',
            icon: Icon.user(),
            scrollable: true,
            children: div({className: 'tb-dialog-page__form', children: formFields()}),
            bbar: [
                filler(),
                button({text: 'Cancel', onClick: () => model.close()}),
                button({
                    text: 'Save',
                    icon: Icon.check(),
                    intent: 'success',
                    outlined: true,
                    onClick: () => model.saveFormAsync()
                })
            ]
        });
    }
});
