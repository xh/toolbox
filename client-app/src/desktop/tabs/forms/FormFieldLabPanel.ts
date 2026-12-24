// Scratch lab page for FormField-in-Toolbar design work. Not for commit.
import {creates, hoistCmp, HoistModel} from '@xh/hoist/core';
import {box, div, hbox, vbox} from '@xh/hoist/cmp/layout';
import {button} from '@xh/hoist/cmp/button';
import {form, FormModel} from '@xh/hoist/cmp/form';
import {checkbox, numberInput, select, switchInput, textArea, textInput} from '@xh/hoist/cmp/input';
import {numberIs, required} from '@xh/hoist/data';
import {formField} from '@xh/hoist/desktop/cmp/form';
import {dateInput} from '@xh/hoist/desktop/cmp/input';
import {panel} from '@xh/hoist/desktop/cmp/panel';
import {toolbar} from '@xh/hoist/desktop/cmp/toolbar';
import {Icon} from '@xh/hoist/icon';
import {LocalDate} from '@xh/hoist/utils/datetime';
import './FormFieldLabPanel.scss';

class FormFieldLabModel extends HoistModel {
    formModel = new FormModel({
        fields: [
            {name: 'qty', initialValue: 5000, rules: [required, numberIs({max: 1000})]},
            {
                name: 'settleDate',
                displayName: 'Settlement Date',
                initialValue: LocalDate.today(),
                rules: [required]
            },
            {name: 'name', initialValue: 'Acme', rules: [required]},
            {name: 'side', initialValue: 'Buy'},
            {name: 'active', initialValue: true},
            {name: 'enabled', initialValue: false},
            {name: 'notes'}
        ]
    });

    constructor() {
        super();
        this.formModel.validateAsync({display: true});
    }
}

export const formFieldLabPanel = hoistCmp.factory({
    model: creates(FormFieldLabModel),

    render({model}) {
        const {formModel} = model;
        return panel({
            title: 'FormField Lab',
            icon: Icon.edit(),
            className: 'ffl-panel',
            scrollable: true,
            children: vbox({
                className: 'ffl-body',
                children: [
                    row('a. Standard toolbar, side labels, minimal: false', 'ffl-std', formModel, {
                        fieldDefaults: {minimal: false}
                    }),
                    row(
                        'a2. Standard toolbar, side labels, minimal unset',
                        'ffl-std-minimal',
                        formModel,
                        {}
                    ),
                    row(
                        'b. Compact toolbar, side labels, minimal: false',
                        'ffl-compact',
                        formModel,
                        {
                            compact: true,
                            fieldDefaults: {minimal: false}
                        }
                    ),
                    row(
                        'c. Standard toolbar, explicit labelWidth: 100',
                        'ffl-labelwidth',
                        formModel,
                        {
                            fieldDefaults: {labelWidth: 100}
                        }
                    ),
                    row("d. Ribbon: standard toolbar, labelSide: 'top'", 'ffl-ribbon', formModel, {
                        fieldDefaults: {labelSide: 'top'},
                        extras: ribbonExtras()
                    }),
                    row("d2. Ribbon: compact toolbar, labelSide: 'top'", 'ffl-cribbon', formModel, {
                        compact: true,
                        fieldDefaults: {labelSide: 'top'},
                        extras: ribbonExtras()
                    }),
                    header('e1. Form bodies by fieldDefaults.size: compact / standard / large'),
                    hbox({
                        className: 'ffl-sizes',
                        children: (['compact', 'standard', 'large'] as const).map(size =>
                            form({
                                model: formModel,
                                fieldDefaults: {size},
                                children: vbox({className: `ffl-size-${size}`, children: fields()})
                            })
                        )
                    }),
                    header("e2. Form body, labelSide: 'left'"),
                    form({
                        model: formModel,
                        fieldDefaults: {labelSide: 'left'},
                        children: vbox({
                            className: 'ffl-inline',
                            children: [
                                ...fields(),
                                formField({
                                    field: 'notes',
                                    label: 'Notes',
                                    children: textArea({height: 80})
                                })
                            ]
                        })
                    }),
                    header('f. Mixed: FormField + bare input + button (minimal on)'),
                    form({
                        model: formModel,
                        fieldDefaults: {minimal: true},
                        children: toolbar({
                            className: 'ffl-mixed',
                            children: [
                                formField({
                                    field: 'qty',
                                    label: 'Qty',
                                    children: numberInput({width: 100})
                                }),
                                textInput({placeholder: 'Bare textInput', width: 140}),
                                button({text: 'Apply', icon: Icon.check(), intent: 'primary'}),
                                select({options: ['Buy', 'Sell'], value: 'Sell', width: 100}),
                                '-',
                                formField({field: 'active', label: 'Active', children: checkbox()}),
                                switchInput({label: 'Bare switch', value: true}),
                                button({icon: Icon.gear()})
                            ]
                        })
                    })
                ]
            })
        });
    }
});

function ribbonExtras() {
    return [
        '-',
        switchInput({label: 'Bare switch'}),
        button({text: 'Apply', icon: Icon.check(), intent: 'primary'})
    ];
}

function header(text: string) {
    return div({className: 'ffl-header', children: text});
}

function row(title: string, className: string, formModel: FormModel, opts: any) {
    const {compact = false, fieldDefaults = {}, extras = []} = opts;
    return box({
        className: 'ffl-row',
        flexDirection: 'column',
        children: [
            header(title),
            form({
                model: formModel,
                fieldDefaults,
                children: toolbar({className, compact, children: [...fields(), ...extras]})
            })
        ]
    });
}

function fields() {
    return [
        formField({field: 'qty', label: 'Qty', children: numberInput({width: 100})}),
        formField({
            field: 'settleDate',
            label: 'Settlement Date',
            children: dateInput({valueType: 'localDate', width: 130})
        }),
        formField({field: 'name', label: 'Name', children: textInput({width: 140})}),
        formField({
            field: 'side',
            label: 'Side',
            children: select({options: ['Buy', 'Sell'], width: 100})
        }),
        formField({field: 'active', label: 'Active', children: checkbox()}),
        formField({field: 'enabled', label: 'Enabled', children: switchInput()})
    ];
}
