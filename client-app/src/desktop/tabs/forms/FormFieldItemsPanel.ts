import {button, menuButton} from '@xh/hoist/cmp/button';
import type {FieldModel} from '@xh/hoist/cmp/form';
import {form, FormModel} from '@xh/hoist/cmp/form';
import {numberInput, select, switchInput, textInput} from '@xh/hoist/cmp/input';
import {div, filler, hbox, span} from '@xh/hoist/cmp/layout';
import type {HoistProps} from '@xh/hoist/core';
import {creates, hoistCmp, HoistModel, managed} from '@xh/hoist/core';
import {numberIs, required} from '@xh/hoist/data';
import type {FormFieldProps} from '@xh/hoist/desktop/cmp/form';
import {formField} from '@xh/hoist/desktop/cmp/form';
import {Icon} from '@xh/hoist/icon';
import {bindable} from '@xh/hoist/mobx';
import type {ReactElement, ReactNode} from 'react';
import {demoFrame, demoPanel, demoSection} from '../../common/Demo';
import {wrapper, wrapperOption} from '../../common/Wrapper';
import './FormFieldItemsPanel.scss';

const DEFAULT_TITLE = 'Holdings',
    CURRENCIES = ['USD', 'EUR', 'GBP', 'JPY', 'CHF', 'CAD'],
    RECENT_CURRENCIES = ['EUR', 'JPY', 'CHF'],
    // Report Currency's value when the field has none of its own, as if set on the account.
    INHERITED_CURRENCY = 'USD';

export const formFieldItemsPanel = hoistCmp.factory({
    displayName: 'FormFieldItemsPanel',
    model: creates(() => FormFieldItemsPanelModel),

    render({model}) {
        return wrapper({
            title: 'FormField Items',
            icon: Icon.edit(),
            description: [
                '`rightItems` puts per-field buttons or menus beside an input. Here Title gets a',
                'reset that shows once its value changes, Page Size an info tooltip, and Currency',
                'a menu of recent picks. Both forms set them once, in `fieldDefaults`.',
                '',
                'Inline, the items follow the input in its row, and `rightItemsWidth` keeps every',
                "input ending at one edge. Stacked, they sit at the right end of the label's row.",
                '',
                '`inputRenderer` wraps or replaces the bound input. Use it when a field can hold a',
                'value its input cannot show. Here "Report Currency" inherits USD from the account',
                'until you override it, so it shows that in place of the select. Pair it with',
                '`readonlyRenderer`, which shows the field while it is readonly.'
            ],
            links: [
                {
                    url: '$TB/client-app/src/desktop/tabs/forms/FormFieldItemsPanel.ts',
                    notes: 'This example.'
                },
                {url: '$HR/cmp/form/README.md', text: 'Form docs'},
                {url: '$HR/desktop/cmp/form/FormField.ts', notes: 'Hoist component.'}
            ],
            options: [
                wrapperOption({
                    label: 'Readonly',
                    info: 'rightItems show only while a field is editable.',
                    control: switchInput({bind: 'readonly'})
                }),
                wrapperOption({
                    label: 'Disabled',
                    info: 'The items and the Override button read field.disabled themselves.',
                    control: switchInput({bind: 'disabled'})
                })
            ],
            children: demoPanel({
                children: demoSection({
                    title: 'Inline and Stacked',
                    // Capped widths, so the items read as part of each field's row.
                    children: div({
                        className: 'tb-form-field-items-panel__forms',
                        children: [
                            demoFrame({
                                label: 'Inline',
                                info: 'inline, labelWidth: 96, rightItemsWidth: 28',
                                children: settingsForm({
                                    model: model.inlineForm,
                                    fieldDefaults: {
                                        ...SETTINGS_DEFAULTS,
                                        inline: true,
                                        labelWidth: 96,
                                        rightItemsWidth: 28
                                    }
                                })
                            }),
                            demoFrame({
                                label: 'Stacked',
                                info: "Items on the label's row - the input keeps its full width",
                                children: settingsForm({
                                    model: model.stackedForm,
                                    fieldDefaults: SETTINGS_DEFAULTS
                                })
                            })
                        ]
                    })
                })
            })
        });
    }
});

const settingsForm = hoistCmp.factory<
    HoistProps<FormModel> & {fieldDefaults: Partial<FormFieldProps>}
>({
    displayName: 'SettingsForm',
    render({model, fieldDefaults}) {
        return form({
            model,
            fieldDefaults,
            children: [
                // Commit on each keystroke, so the reset button shows as soon as a value changes.
                formField({field: 'title', children: textInput({commitOnChange: true})}),
                formField({field: 'pageSize', children: numberInput({commitOnChange: true})}),
                formField({field: 'currency', children: select({options: CURRENCIES})}),
                formField({
                    field: 'reportCurrency',
                    info: 'inputRenderer shows the inherited value in place of the select. Clear the select to inherit again.',
                    inputRenderer: inheritableInput,
                    readonlyRenderer: inheritableReadonly,
                    children: select({options: CURRENCIES, enableClear: true})
                })
            ]
        });
    }
});

// Module-level functions keep fieldDefaults stable, so the form doesn't re-render every field.
const SETTINGS_DEFAULTS: Partial<FormFieldProps> = {rightItems: settingItems};

/** A different item per field. Report Currency has none - it shows inputRenderer instead. */
function settingItems(field: FieldModel): ReactNode[] {
    switch (field.name) {
        case 'title':
            return [resetButton({field})];
        case 'pageSize':
            return [
                button({
                    icon: Icon.info(),
                    minimal: true,
                    tooltip: 'Rows per page, up to 500.'
                })
            ];
        case 'currency':
            return [currencyMenu({field})];
        default:
            return null;
    }
}

/**
 * While Report Currency has no value of its own, show the inherited one in place of the select,
 * with a button to override it. The id and ref keep it reachable by a label click and
 * `field.focus()`. Once overridden, the plain select shows, and clearing it inherits again.
 */
function inheritableInput(input: ReactElement, field: FieldModel): ReactNode {
    if (field.value != null) return input;
    return hbox({
        className: 'tb-form-field-items-panel__inherited',
        children: [
            span(INHERITED_CURRENCY),
            span({
                className: 'tb-form-field-items-panel__inherited-note',
                children: 'inherited from account'
            }),
            filler(),
            button({
                id: (input.props as {id?: string}).id,
                ref: field.boundInputRef,
                text: 'Override',
                icon: Icon.edit(),
                minimal: true,
                disabled: field.disabled,
                onClick: () => field.setValue(INHERITED_CURRENCY)
            })
        ]
    });
}

function inheritableReadonly(value: string): ReactNode {
    return value ?? `${INHERITED_CURRENCY} (inherited from account)`;
}

// Quick picks for Currency, set straight into the field.
const currencyMenu = hoistCmp.factory<HoistProps & {field: FieldModel}>({
    displayName: 'CurrencyMenu',
    model: false,
    render({field}) {
        return menuButton({
            icon: Icon.history(),
            minimal: true,
            disabled: field.disabled,
            tooltip: 'Recent currencies',
            menuItems: RECENT_CURRENCIES.map(ccy => ({
                text: ccy,
                actionFn: () => field.setValue(ccy)
            }))
        });
    }
});

// An observer, so it shows as the value moves off its default and hides when it returns.
const resetButton = hoistCmp.factory<HoistProps & {field: FieldModel}>({
    displayName: 'ResetToDefault',
    model: false,
    render({field}) {
        return button({
            icon: Icon.reset(),
            minimal: true,
            tooltip: `Reset to default (${DEFAULT_TITLE})`,
            omit: field.value === DEFAULT_TITLE,
            disabled: field.disabled,
            onClick: () => field.setValue(DEFAULT_TITLE)
        });
    }
});

class FormFieldItemsPanelModel extends HoistModel {
    @bindable accessor readonly = false;
    @bindable accessor disabled = false;

    @managed inlineForm = createSettingsForm();
    @managed stackedForm = createSettingsForm();

    constructor() {
        super();
        this.addReaction({
            track: () => [this.readonly, this.disabled],
            run: ([readonly, disabled]) => {
                [this.inlineForm, this.stackedForm].forEach(it => {
                    it.readonly = readonly;
                    it.disabled = disabled;
                });
            }
        });
    }
}

function createSettingsForm(): FormModel {
    return new FormModel({
        fields: [
            {name: 'title', initialValue: 'Top holdings', rules: [required]},
            {name: 'pageSize', initialValue: 100, rules: [numberIs({max: 500})]},
            {name: 'currency', initialValue: 'GBP'},
            {name: 'reportCurrency', initialValue: null}
        ]
    });
}
