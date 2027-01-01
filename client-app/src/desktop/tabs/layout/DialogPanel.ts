import {button} from '@xh/hoist/cmp/button';
import type {DialogProps} from '@xh/hoist/cmp/dialog';
import {dialog, DialogModel} from '@xh/hoist/cmp/dialog';
import {form, FormModel} from '@xh/hoist/cmp/form';
import {numberInput, select, switchInput, textInput} from '@xh/hoist/cmp/input';
import {div, filler, p, vbox} from '@xh/hoist/cmp/layout';
import type {HoistProps, PersistOptions} from '@xh/hoist/core';
import {creates, hoistCmp, HoistModel, managed, persist, uses, XH} from '@xh/hoist/core';
import {required} from '@xh/hoist/data';
import {dateInput} from '@xh/hoist/desktop/cmp/input';
import {formField} from '@xh/hoist/desktop/cmp/form';
import {panel} from '@xh/hoist/desktop/cmp/panel';
import {fmtNumber} from '@xh/hoist/format';
import {Icon} from '@xh/hoist/icon';
import {action, bindable, observableRef} from '@xh/hoist/mobx';
import {range} from 'lodash';
import type {ReactElement} from 'react';
import {demoPanel, demoPlayground, demoSection, fmtDemoConfig, raw} from '../../common/Demo';
import {wrapper, wrapperOption, wrapperOptionGroup} from '../../common/Wrapper';
import './DialogPanel.scss';

type DialogKind = 'playground' | 'basic' | 'form' | 'tall' | 'required' | 'panel';
type CloseButtonMode = 'auto' | 'show' | 'hide';

class DialogPanelModel extends HoistModel {
    override persistWith: PersistOptions = {sessionStorageKey: 'dialogExampleOptions'};

    /** The dialog showing now, if any. */
    @bindable accessor openKind: DialogKind = null;

    // DialogModel options for the playground dialog.
    @bindable @persist accessor resizable = true;
    @bindable @persist accessor draggable = true;
    @bindable @persist accessor maximizable = true;
    @bindable @persist accessor persist = false;

    /** Rebuilt when an option changes, as a DialogModel's config is fixed. */
    @observableRef accessor dialogModel: DialogModel = null;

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

    /** The playground dialog's factory call, as a developer would write it. */
    get playgroundConfig(): string {
        const {resizable, draggable, maximizable, persist} = this,
            {canOutsideClickClose, canEscapeKeyClose, closeButton} = this,
            modelConfig = [
                resizable && 'resizable: true',
                draggable && 'draggable: true',
                maximizable && 'maximizable: true',
                persist && `persistWith: {sessionStorageKey: '${PERSIST_KEY}'}`
            ].filter(Boolean);

        return fmtDemoConfig<DialogProps>('dialog', {
            title: 'Playground Dialog',
            icon: raw('Icon.window()'),
            isOpen: raw('model.isOpen'),
            onClose: raw('() => model.close()'),
            canOutsideClickClose: canOutsideClickClose ? undefined : false,
            canEscapeKeyClose: canEscapeKeyClose ? undefined : false,
            isCloseButtonShown: closeButton === 'auto' ? undefined : closeButton === 'show',
            width: 520,
            minWidth: 360,
            maxWidth: 900,
            minHeight: 200,
            modelConfig: modelConfig.length ? raw(`{${modelConfig.join(', ')}}`) : undefined,
            children: raw('panel({...})')
        });
    }

    constructor() {
        super();
        this.addReaction({
            track: () => [this.resizable, this.draggable, this.maximizable, this.persist],
            run: () => this.createDialogModel(),
            fireImmediately: true
        });
    }

    override destroy() {
        XH.safeDestroy(this.dialogModel);
        super.destroy();
    }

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

    @action
    private createDialogModel() {
        const {resizable, draggable, maximizable, persist} = this;
        XH.safeDestroy(this.dialogModel);
        this.dialogModel = new DialogModel({
            resizable,
            draggable,
            maximizable,
            persistWith: persist ? {sessionStorageKey: PERSIST_KEY} : null
        });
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
                'Pass a `DialogModel`, or its config as `modelConfig`, to let the user resize the',
                'dialog from its edges and corners, move it by its title bar, and maximize it to',
                'fill the window. All three are off by default. Set `persistWith` to save the size,',
                'position and maximized state.',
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
                {url: '$HR/cmp/dialog/DialogModel.ts', notes: 'Resize, move and maximize.'},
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
                wrapperOptionGroup({
                    label: 'Playground only',
                    icon: Icon.experiment(),
                    intent: 'primary',
                    children: [
                        wrapperOption({
                            label: 'Resizable',
                            propName: 'DialogConfig.resizable',
                            control: switchInput({model, bind: 'resizable'}),
                            info: 'Resize from the edges and corners.'
                        }),
                        wrapperOption({
                            label: 'Draggable',
                            propName: 'DialogConfig.draggable',
                            control: switchInput({model, bind: 'draggable'}),
                            info: 'Move by the title bar.'
                        }),
                        wrapperOption({
                            label: 'Maximizable',
                            propName: 'DialogConfig.maximizable',
                            control: switchInput({model, bind: 'maximizable'}),
                            info: 'Maximize from the title bar.'
                        }),
                        wrapperOption({
                            label: 'Persist',
                            propName: 'DialogConfig.persistWith',
                            control: switchInput({model, bind: 'persist'}),
                            info: 'Save size, position and maximized state in session storage.'
                        })
                    ]
                }),
                wrapperOptionGroup({
                    label: 'All dialogs on the page',
                    children: [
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
                    ]
                })
            ],
            children: demoPanel({
                children: [
                    demoSection({
                        title: 'Playground',
                        intent: 'primary',
                        children: demoPlayground({
                            instanceWidth: 200,
                            showValue: false,
                            caption: 'Changing a playground option re-creates the DialogModel.',
                            config: model.playgroundConfig,
                            children: button({
                                text: 'Open Dialog',
                                icon: Icon.window(),
                                intent: 'primary',
                                outlined: true,
                                onClick: () => model.open('playground')
                            })
                        })
                    }),
                    demoSection({
                        title: 'Content',
                        note: 'Each dialog sets its own content.',
                        children: div({
                            className: 'tb-dialog-panel__cards',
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
                        })
                    }),
                    playgroundDialog(),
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
const playgroundDialog = hoistCmp.factory<DialogPanelModel>({
    model: uses(DialogPanelModel),
    render({model}) {
        const {dialogModel} = model;
        return dialog({
            ...model.dialogPropsFor('playground'),
            model: dialogModel,
            title: 'Playground Dialog',
            icon: Icon.window(),
            width: 520,
            minWidth: 360,
            maxWidth: 900,
            minHeight: 200,
            children: panel({
                contentBoxProps: {padding: true},
                scrollable: true,
                children: [
                    p('Drag an edge or corner to resize, between 360px and 900px wide.'),
                    p(
                        'Drag the title bar to move. Double-click it, or use its button, to maximize.'
                    ),
                    p(
                        'With Persist on, close and reopen the dialog, or reload, to see it restored.'
                    ),
                    playgroundReadout()
                ],
                bbar: [
                    button({
                        text: 'Reset',
                        icon: Icon.reset(),
                        onClick: () => dialogModel.reset()
                    }),
                    filler(),
                    button({text: 'Close', onClick: () => model.close()})
                ]
            })
        });
    }
});

const playgroundReadout = hoistCmp.factory<DialogPanelModel>({
    model: uses(DialogPanelModel),
    render({model}) {
        const {width, height, x, y, maximized} = model.dialogModel,
            px = (v: number) => (v == null ? 'auto' : fmtNumber(v, {precision: 0}) + 'px');
        return p(
            `Width ${px(width)}, height ${px(height)}, position ${px(x)} / ${px(y)}` +
                (maximized ? ', maximized' : '')
        );
    }
});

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

const PERSIST_KEY = 'dialogPlayground';
