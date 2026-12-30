import {creates, hoistCmp} from '@xh/hoist/core';
import {Icon} from '@xh/hoist/icon';
import {filler, span, vbox} from '@xh/hoist/cmp/layout';
import {button} from '@xh/hoist/cmp/button';
import {form} from '@xh/hoist/cmp/form';
import {formField} from '@xh/hoist/desktop/cmp/form';
import {toolbar} from '@xh/hoist/desktop/cmp/toolbar';
import {
    buttonGroupInput,
    checkboxButton,
    dateInput,
    picker,
    segmentedControl
} from '@xh/hoist/desktop/cmp/input';
import {
    checkbox,
    numberInput,
    radioInput,
    select,
    switchInput,
    textInput
} from '@xh/hoist/cmp/input';
import {usStates} from '../../../core/data/USStates';
import {wrapper, wrapperOption} from '../../common/Wrapper';
import {ToolbarFormPanelModel} from './ToolbarFormPanelModel';
import './ToolbarFormPanel.scss';

export const toolbarFormPanel = hoistCmp.factory({
    model: creates(ToolbarFormPanelModel),

    render({model}) {
        const {orderFormModel, topFormModel, bottomFormModel} = model;

        return wrapper({
            title: 'Forms in Toolbars',
            icon: Icon.edit(),
            description: [
                'Forms and `FormField`s also work inside Toolbars.',
                '',
                'In a toolbar, a `FormField` puts its label on the left and sizes the label to',
                'fit its text. It also defaults to `minimal: true`, so validation messages show',
                'in a tooltip. Set `minimal: false` to show the message beside the input, as',
                'the Quantity field does here. Fields take the size of their toolbar. Use the',
                'Compact toolbars option to see this.',
                '',
                "Set `labelSide: 'top'` on the fields in a toolbar to make a ribbon. The toolbar",
                'grows to fit the labels. Its buttons and bare inputs line up with the inputs.',
                '',
                '`TextArea`, `JSONInput` and `Slider` inputs are not supported in Toolbars.'
            ],
            links: [
                {
                    url: '$TB/client-app/src/desktop/tabs/forms/ToolbarFormPanel.ts',
                    notes: 'This example.'
                },
                {
                    url: '$HR/cmp/form/README.md#formmodel',
                    text: 'Form docs',
                    notes: 'Form infrastructure guide and validation concepts.'
                },
                {url: '$HR/cmp/form/Form.ts', notes: 'Hoist component.'},
                {
                    url: '$HR/desktop/cmp/form/FormField.ts',
                    notes: 'Puts its label on the left and shows validation in a tooltip in a Toolbar.'
                },
                {url: '$HR/desktop/cmp/toolbar/Toolbar.ts', notes: 'Hoist component.'}
            ],
            options: wrapperOption({
                label: 'Compact toolbars',
                propName: 'ToolbarProps.compact',
                info: 'Toolbars and the FormFields inside them shrink together.',
                control: switchInput({model, bind: 'compact'})
            }),
            children: vbox({
                className: 'tb-toolbar-form',
                children: [
                    form({
                        model: orderFormModel,
                        children: toolbar({
                            compact: model.compact,
                            children: orderFields()
                        })
                    }),
                    form({
                        model: orderFormModel,
                        fieldDefaults: {labelSide: 'top'},
                        children: toolbar({
                            compact: model.compact,
                            children: [
                                ...orderFields(),
                                '-',
                                switchInput({model, bind: 'liveUpdates', label: 'Live'}),
                                filler(),
                                button({
                                    text: 'Submit',
                                    icon: Icon.check(),
                                    intent: 'primary',
                                    outlined: true,
                                    onClick: () => model.submitOrderAsync()
                                })
                            ]
                        })
                    }),
                    form({
                        model: topFormModel,
                        fieldDefaults: {label: null},
                        children: toolbar({
                            compact: model.compact,
                            children: [
                                groupLabel('Buttons & Toggles'),
                                '-',
                                formField({
                                    field: 'buttonGroup1',
                                    children: buttonGroupInput(
                                        button({
                                            icon: Icon.gear(),
                                            text: 'Option 1',
                                            value: 'button1'
                                        }),
                                        button({
                                            icon: Icon.skull(),
                                            text: 'Option 2',
                                            value: 'button2'
                                        })
                                    )
                                }),
                                formField({
                                    field: 'buttonGroup1',
                                    children: segmentedControl({
                                        options: [
                                            {
                                                value: 'button1',
                                                label: 'Option 1',
                                                icon: Icon.gear()
                                            },
                                            {
                                                value: 'button2',
                                                label: 'Option 2',
                                                icon: Icon.skull()
                                            }
                                        ]
                                    })
                                }),
                                '-',
                                formField({field: 'bool1', children: checkbox({label: 'enabled'})}),
                                formField({
                                    field: 'bool1',
                                    children: switchInput({label: 'enabled'})
                                }),
                                formField({
                                    field: 'bool1',
                                    children: checkboxButton({text: 'Active'})
                                })
                            ]
                        })
                    }),
                    form({
                        model: bottomFormModel,
                        fieldDefaults: {label: null},
                        children: toolbar({
                            compact: model.compact,
                            children: [
                                groupLabel('Selection'),
                                '-',
                                formField({
                                    field: 'option1',
                                    width: 150,
                                    children: select({
                                        options: usStates,
                                        enableFilter: false,
                                        placeholder: 'Select a state...'
                                    })
                                }),
                                formField({
                                    field: 'option2',
                                    flex: 1,
                                    children: select({
                                        options: usStates,
                                        enableClear: false,
                                        enableMulti: true,
                                        placeholder: 'Select state(s)...'
                                    })
                                }),
                                formField({
                                    field: 'option2',
                                    children: picker({
                                        options: usStates,
                                        enableMulti: true,
                                        enableClear: true,
                                        displayNoun: 'state',
                                        buttonProps: {icon: Icon.globe()},
                                        // A fixed width, as the summary text changes with the
                                        // selection.
                                        width: 180
                                    })
                                })
                            ]
                        })
                    }),
                    form({
                        model: bottomFormModel,
                        fieldDefaults: {label: null},
                        children: toolbar({
                            compact: model.compact,
                            children: [
                                groupLabel('Side'),
                                '-',
                                formField({
                                    field: 'option3',
                                    children: radioInput({
                                        inline: true,
                                        options: [
                                            'Buy',
                                            'Sell',
                                            {label: 'Short', value: 'Short', disabled: true}
                                        ]
                                    })
                                })
                            ]
                        })
                    }),
                    toolbar({
                        compact: model.compact,
                        children: [
                            filler(),
                            button({
                                text: 'Reset',
                                icon: Icon.undo(),
                                onClick: () => {
                                    orderFormModel.reset();
                                    topFormModel.reset();
                                    bottomFormModel.reset();
                                },
                                disabled:
                                    !orderFormModel.isDirty &&
                                    !topFormModel.isDirty &&
                                    !bottomFormModel.isDirty
                            }),
                            button({
                                text: 'Validate',
                                icon: Icon.check(),
                                intent: 'success',
                                onClick: () => {
                                    orderFormModel.validateAsync();
                                    topFormModel.validateAsync();
                                    bottomFormModel.validateAsync();
                                }
                            })
                        ]
                    })
                ]
            })
        });
    }
});

const groupLabel = (text: string) => span(text);

// Fields shown twice: once with side labels and once as a ribbon. Widths go on the inputs, so
// that a side label adds to the field's width rather than taking from the input.
function orderFields() {
    return [
        formField({
            field: 'symbol',
            flex: 1,
            commitOnChange: true,
            children: textInput({placeholder: 'e.g. AAPL'})
        }),
        formField({
            field: 'quantity',
            minimal: false,
            children: numberInput({
                width: 110,
                enableShorthandUnits: true,
                displayWithCommas: true,
                selectOnFocus: true
            })
        }),
        formField({
            field: 'tradeDate',
            children: dateInput({valueType: 'localDate', enableClear: true, width: 140})
        }),
        formField({
            field: 'side',
            children: select({options: ['Buy', 'Sell'], enableFilter: false, width: 90})
        })
    ];
}
