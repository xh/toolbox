import {button} from '@xh/hoist/cmp/button';
import type {DialogProps} from '@xh/hoist/cmp/dialog';
import {dialog} from '@xh/hoist/cmp/dialog';
import {form, FormModel} from '@xh/hoist/cmp/form';
import {numberInput, select, switchInput, textInput} from '@xh/hoist/cmp/input';
import {div, filler, p, vbox} from '@xh/hoist/cmp/layout';
import type {HoistProps} from '@xh/hoist/core';
import {creates, hoistCmp, HoistModel, managed, uses, XH} from '@xh/hoist/core';
import {required} from '@xh/hoist/data';
import {dateInput} from '@xh/hoist/desktop/cmp/input';
import {formField} from '@xh/hoist/desktop/cmp/form';
import {panel} from '@xh/hoist/desktop/cmp/panel';
import {Icon} from '@xh/hoist/icon';
import {action, bindable} from '@xh/hoist/mobx';
import {range} from 'lodash';
import type {ReactElement} from 'react';
import {wrapper, wrapperOption} from '../../common/Wrapper';
import './DialogPanel.scss';

type DialogKind = 'basic' | 'form' | 'tall' | 'required' | 'panel';
type CloseButtonMode = 'auto' | 'show' | 'hide';

class DialogPanelModel extends HoistModel {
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

    /** Props shared by the dialogs that can be dismissed, from the options rail. */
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
        if (kind === 'form') this.formModel.init();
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

export const dialogPanel = hoistCmp.factory({
    displayName: 'DialogPanel',
    model: creates(() => DialogPanelModel),

    render({model}) {
        return wrapper({
            title: 'Dialog',
            icon: Icon.window(),
            description: [
                'A `Dialog` is a modal box centered over the app, with a backdrop. It holds keyboard',
                'focus while open and stops the page behind it from scrolling. One component serves',
                'desktop and mobile.',
                '',
                'The dialog asks to close on Escape, a click outside, or its close button - all by',
                'calling `onClose`. With no `onClose` it has no close button and cannot be dismissed,',
                'so its own buttons must close it.',
                '',
                'A dialog is 500px wide by default. Set layout props such as `width` to size it, and',
                '`maxWidth` or `maxHeight` to change its window limits.',
                '',
                'The recommended content is one `panel`. Put buttons in its `bbar` and tools in its',
                '`tbar`. Pass `contentBoxProps: {padding: true}` for padding, and `scrollable: true`',
                'for tall content. A tall dialog keeps its title and buttons on screen.',
                '',
                'For alerts and confirmations, use `XH.message()`, `XH.alert()`, `XH.confirm()` and',
                '`XH.prompt()` instead.'
            ],
            links: [
                {
                    url: '$TB/client-app/src/desktop/tabs/layout/DialogPanel.ts',
                    notes: 'This example.'
                },
                {url: '$HR/cmp/dialog/Dialog.ts', notes: 'Hoist Dialog component.'},
                {
                    url: '$TB/client-app/src/desktop/tabs/system/dialogs/MessagesPanel.ts',
                    notes: 'Alerts, confirms and prompts.'
                },
                {
                    url: '$TB/client-app/src/desktop/tabs/layout/DrawerPanel.ts',
                    notes: 'Drawer - the same modal layer, docked to a side.'
                }
            ],
            options: [
                wrapperOption({
                    label: 'Outside click',
                    propName: 'DialogProps.canOutsideClickClose',
                    control: switchInput({model, bind: 'canOutsideClickClose'}),
                    info: 'Close on a click outside the dialog.'
                }),
                wrapperOption({
                    label: 'Escape key',
                    propName: 'DialogProps.canEscapeKeyClose',
                    control: switchInput({model, bind: 'canEscapeKeyClose'}),
                    info: 'Close when Escape is pressed.'
                }),
                wrapperOption({
                    label: 'Close button',
                    propName: 'DialogProps.isCloseButtonShown',
                    control: select({
                        model,
                        bind: 'closeButton',
                        width: 130,
                        enableFilter: false,
                        hideSelectedOptionCheck: true,
                        options: [
                            {value: 'auto', label: 'Auto'},
                            {value: 'show', label: 'Show'},
                            {value: 'hide', label: 'Hide'}
                        ]
                    }),
                    info: 'Auto shows the button when the dialog has an `onClose`. The dialog with no `onClose` ignores these three options.'
                }),
                wrapperOption({
                    label: 'Tall lines',
                    control: numberInput({
                        model,
                        bind: 'lines',
                        width: 130,
                        min: 1,
                        max: 400,
                        commitOnChange: true
                    }),
                    info: 'Lines of text in the tall dialog.'
                })
            ],
            children: panel({
                title: 'Dialogs',
                icon: Icon.window(),
                className: 'tb-dialog-panel',
                width: 760,
                maxWidth: '100%',
                children: [
                    div({
                        className: 'tb-dialog-panel__body',
                        children: [
                            dialogCard({
                                title: 'Basic',
                                icon: Icon.window(),
                                text: 'A title, a body and two buttons.',
                                onOpen: () => model.open('basic')
                            }),
                            dialogCard({
                                title: 'Form',
                                icon: Icon.edit(),
                                text: 'Inputs in the body, with a select and a date input.',
                                onOpen: () => model.open('form')
                            }),
                            dialogCard({
                                title: 'Tall',
                                icon: Icon.arrowsUpDown(),
                                text: 'Long content. The title and buttons stay on screen and the body scrolls.',
                                onOpen: () => model.open('tall')
                            }),
                            dialogCard({
                                title: 'No onClose',
                                icon: Icon.lock(),
                                text: 'No close button. Only its own buttons close it.',
                                onOpen: () => model.open('required')
                            }),
                            dialogCard({
                                title: 'Panel',
                                icon: Icon.layout(),
                                text: 'A panel as content, with its own toolbars.',
                                onOpen: () => model.open('panel')
                            })
                        ]
                    }),
                    basicDialog(),
                    formDialog(),
                    tallDialog(),
                    requiredDialog(),
                    panelDialog()
                ]
            })
        });
    }
});

//------------------------
// Cards
//------------------------
interface DialogCardProps extends HoistProps {
    title: string;
    icon: ReactElement;
    text: string;
    onOpen: () => void;
}

const dialogCard = hoistCmp.factory<DialogCardProps>({
    model: false,
    render({title, icon, text, onOpen}) {
        return vbox({
            className: 'tb-dialog-card',
            children: [
                div({className: 'tb-dialog-card__icon', children: icon}),
                div({className: 'tb-dialog-card__title', children: title}),
                div({className: 'tb-dialog-card__text', children: text}),
                button({
                    text: 'Open',
                    className: 'tb-dialog-card__button',
                    size: 'large',
                    outlined: true,
                    onClick: onOpen
                })
            ]
        });
    }
});

//------------------------
// Dialogs
//------------------------
const basicDialog = hoistCmp.factory<DialogPanelModel>({
    model: uses(DialogPanelModel),
    render({model}) {
        return dialog({
            ...model.dialogPropsFor('basic'),
            title: 'Basic Dialog',
            icon: Icon.window(),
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
                        onClick: () => model.close()
                    })
                ]
            })
        });
    }
});

const formDialog = hoistCmp.factory<DialogPanelModel>({
    model: uses(DialogPanelModel),
    render({model}) {
        return dialog({
            ...model.dialogPropsFor('form'),
            title: 'New Contact',
            icon: Icon.user(),
            width: 420,
            children: panel({
                contentBoxProps: {padding: true},
                children: form({
                    fieldDefaults: {inline: false},
                    children: vbox({
                        gap: 10,
                        children: [
                            formField({field: 'name', children: textInput()}),
                            formField({
                                field: 'region',
                                children: select({options: ['Americas', 'EMEA', 'APAC']})
                            }),
                            formField({
                                field: 'startDate',
                                children: dateInput({valueType: 'localDate'})
                            })
                        ]
                    })
                }),
                bbar: [
                    filler(),
                    button({text: 'Cancel', onClick: () => model.close()}),
                    button({
                        text: 'Save',
                        icon: Icon.check(),
                        onClick: () => model.saveFormAsync()
                    })
                ]
            })
        });
    }
});

const tallDialog = hoistCmp.factory<DialogPanelModel>({
    model: uses(DialogPanelModel),
    render({model}) {
        return dialog({
            ...model.dialogPropsFor('tall'),
            title: 'Tall Dialog',
            icon: Icon.arrowsUpDown(),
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
                        onClick: () => model.close()
                    })
                ]
            })
        });
    }
});

// No `onClose`: no close button, and Escape and outside clicks do nothing.
const requiredDialog = hoistCmp.factory<DialogPanelModel>({
    model: uses(DialogPanelModel),
    render({model}) {
        return dialog({
            isOpen: model.openKind === 'required',
            title: 'Accept Terms',
            icon: Icon.lock(),
            children: panel({
                contentBoxProps: {padding: true},
                children: [
                    p('This dialog has no onClose, so it shows no close button.'),
                    p('Escape and a click outside do nothing. Choose a button below.')
                ],
                bbar: [
                    filler(),
                    button({text: 'Decline', onClick: () => model.close()}),
                    button({
                        text: 'Accept',
                        onClick: () => model.close()
                    })
                ]
            })
        });
    }
});

const panelDialog = hoistCmp.factory<DialogPanelModel>({
    model: uses(DialogPanelModel),
    render({model}) {
        return dialog({
            ...model.dialogPropsFor('panel'),
            title: 'Panel Content',
            icon: Icon.layout(),
            children: panel({
                className: 'tb-dialog-panel__inner',
                tbar: [
                    Icon.search(),
                    textInput({placeholder: 'Filter...', flex: 1, enableClear: true}),
                    button({icon: Icon.refresh(), minimal: true})
                ],
                children: div({
                    className: 'tb-dialog-panel__list',
                    children: range(30).map(i =>
                        div({
                            key: i,
                            className: 'tb-dialog-panel__row',
                            children: `Item ${i + 1}`
                        })
                    )
                }),
                bbar: [
                    filler(),
                    button({
                        text: 'Close',
                        onClick: () => model.close()
                    })
                ]
            })
        });
    }
});
