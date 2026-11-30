import {form, FormModel} from '@xh/hoist/cmp/form';
import type {RuleLike} from '@xh/hoist/data';
import {GroupingChooserModel} from '@xh/hoist/cmp/grouping';
import {div, fragment, span} from '@xh/hoist/cmp/layout';
import type {Intent} from '@xh/hoist/core';
import {creates, hoistCmp, HoistModel, XH} from '@xh/hoist/core';
import {button} from '@xh/hoist/cmp/button';
import {DateRangePickerModel} from '@xh/hoist/cmp/daterange';
import {dateRangePicker} from '@xh/hoist/desktop/cmp/daterange';
import {formField} from '@xh/hoist/desktop/cmp/form';
import {groupingChooser} from '@xh/hoist/desktop/cmp/grouping';
import {dateInput, iconPicker, picker, select} from '@xh/hoist/desktop/cmp/input';
import {
    checkbox,
    numberInput,
    radioInput,
    switchInput,
    textArea,
    textInput
} from '@xh/hoist/cmp/input';
import {panel} from '@xh/hoist/desktop/cmp/panel';
import {toolbar} from '@xh/hoist/desktop/cmp/toolbar';
import {Icon} from '@xh/hoist/icon';
import {LocalDate} from '@xh/hoist/utils/datetime';
import type {ReactElement} from 'react';
import './InputLabPanel.scss';

/**
 * Input States lab - a fixed matrix of inputs x states x densities for the input-layout
 * measurement harness. Hidden route: /app/forms/inputLab. Every cell carries a stable
 * `data-il-id` of `<row>.<density>.<state>`, which the harness uses as its measurement key.
 *
 * Cells use the real components with default props, adding only what a cell needs.
 */
export const inputLabPanel = hoistCmp.factory({
    displayName: 'InputLabPanel',
    model: creates(() => InputLabModel),

    render({model}) {
        return panel({
            className: 'tb-input-lab',
            scrollable: true,
            children: ROWS.map(row =>
                div({
                    className: 'tb-input-lab__row',
                    ...dataAttr('il-row', row.id),
                    children: [
                        div({className: 'tb-input-lab__row-title', children: row.id}),
                        ...DENSITIES.map(density =>
                            div({
                                className: 'tb-input-lab__density',
                                children: [
                                    span({
                                        className: 'tb-input-lab__density-label',
                                        children: density
                                    }),
                                    ...statesFor(row, density).map(state =>
                                        cell({model, row, density, state})
                                    )
                                ]
                            })
                        )
                    ]
                })
            )
        });
    }
});

//------------------
// Matrix definition
//------------------
// `sizeCompact` and `sizeLarge`: an explicit `size` in a plain container. `compactStd`: an
// explicit `size: 'standard'` in a compact toolbar. Every row renders all of them.
type Density = 'std' | 'tbar' | 'compact' | 'sizeCompact' | 'sizeLarge' | 'compactStd';
const DENSITIES: Density[] = ['std', 'tbar', 'compact', 'sizeCompact', 'sizeLarge', 'compactStd'];
const SIZE_DENSITIES: Density[] = ['sizeCompact', 'sizeLarge', 'compactStd'];
type Size = 'compact' | 'standard' | 'large';

const BASE_STATES = ['rest', 'empty', 'disabled', 'readonly', 'invalid', 'warning', 'info'];
const INTENTS: Intent[] = ['primary', 'success', 'warning', 'danger'];

interface RowSpec {
    id: string;
    /** Render the input for a cell. `p` holds the ambient props for the cell's state. */
    render: (p: CellProps, m: InputLabModel, cellId: string) => ReactElement;
    /** Value for the rest state and the form field initial value. */
    value?: any;
    /** Supports `compact` prop. */
    compact?: boolean;
    /** Is a HoistInput, so can sit in a FormField (validation and readonly states). */
    hoistInput?: boolean;
    /** Supports `intent` (the four "as input" triggers). */
    intents?: boolean;
    /** Has an empty/placeholder state worth measuring. */
    empty?: boolean;
    /** Extra states specific to the row. */
    extra?: string[];
    /** Render only these states, in every density. */
    onlyStates?: string[];
    /** Props for each extra state, merged over the cell's own (eg. a value or labelSide). */
    extraProps?: Record<string, Record<string, any>>;
}

interface CellProps {
    disabled?: boolean;
    compact?: boolean;
    size?: Size;
    intent?: Intent;
    placeholder?: string;
    value?: any;
}

const PICKER_OPTIONS = ['Alpha', 'Bravo', 'Charlie', 'Delta'];
// Enough options for Picker to virtualize its list.
const MANY_OPTIONS = Array.from({length: 150}, (_, i) => `Option ${i + 1}`);
const SELECT_OPTIONS = ['Alpha', 'Bravo', 'Charlie', 'Delta'];
const DIMENSIONS = [{name: 'city'}, {name: 'winLose', displayName: 'Win/Lose'}, {name: 'active'}];

/** `style` on the root: a margin moves the whole box, and an explicit width prop beats style. */
const STYLE_EXTRA = ['styleMargin', 'styleWidth', 'styleWidthProp', 'disabledEmpty'];
const STYLE_EXTRA_PROPS = {
    styleMargin: {style: {marginTop: 8}},
    styleWidth: {style: {width: 80}},
    styleWidthProp: {width: 200, style: {width: 80}},
    disabledEmpty: {disabled: true, value: null, placeholder: 'Placeholder'}
};

const ROWS: RowSpec[] = [
    {
        id: 'textInput',
        value: 'Text value',
        hoistInput: true,
        empty: true,
        extra: STYLE_EXTRA,
        extraProps: STYLE_EXTRA_PROPS,
        render: p => textInput(p)
    },
    {
        id: 'textInputIcons',
        value: 'Text value',
        hoistInput: true,
        empty: true,
        render: p => textInput({...p, leftIcon: Icon.search(), enableClear: true})
    },
    {
        id: 'textInputRightBtn',
        value: 'Text value',
        hoistInput: true,
        render: p =>
            textInput({
                ...p,
                leftIcon: Icon.mail(),
                rightElement: button({icon: Icon.search(), minimal: true})
            })
    },
    {
        // Text buttons in the right element, like the Admin Log Viewer filter.
        id: 'textInputTextBtns',
        value: 'Text value',
        hoistInput: true,
        render: p =>
            textInput({
                ...p,
                leftIcon: Icon.filter(),
                rightElement: fragment(button({text: 'Cc'}), button({text: '.*'}))
            })
    },
    {
        id: 'numberInput',
        value: 12345.67,
        hoistInput: true,
        empty: true,
        extra: STYLE_EXTRA,
        extraProps: STYLE_EXTRA_PROPS,
        render: p => numberInput(p)
    },
    {
        id: 'numberInputIcons',
        value: 12345.67,
        hoistInput: true,
        render: p =>
            numberInput({
                ...p,
                leftIcon: Icon.dollarSign(),
                rightElement: button({icon: Icon.x(), minimal: true})
            })
    },
    {
        id: 'textArea',
        value: 'Text area value',
        hoistInput: true,
        empty: true,
        render: p => textArea({...p, height: 60})
    },
    {
        id: 'dateInput',
        value: LocalDate.get('2026-01-15'),
        hoistInput: true,
        empty: true,
        extra: ['textNotEditable'],
        render: (p, m, id) =>
            dateInput({
                ...p,
                valueType: 'localDate',
                enableTextInput: !id.endsWith('.textNotEditable')
            })
    },
    {
        id: 'dateInputIcons',
        value: LocalDate.get('2026-01-15'),
        hoistInput: true,
        render: p =>
            dateInput({...p, valueType: 'localDate', leftIcon: Icon.calendar(), enableClear: true})
    },
    {
        id: 'select',
        value: 'Alpha',
        hoistInput: true,
        empty: true,
        render: p => select({...p, options: SELECT_OPTIONS})
    },
    {
        id: 'selectIcons',
        value: 'Alpha',
        hoistInput: true,
        render: p =>
            select({...p, options: SELECT_OPTIONS, leftIcon: Icon.search(), enableClear: true})
    },
    {
        id: 'selectMulti',
        value: ['Alpha', 'Bravo'],
        hoistInput: true,
        render: p => select({...p, options: SELECT_OPTIONS, enableMulti: true, width: 260})
    },
    {
        id: 'picker',
        value: 'Alpha',
        hoistInput: true,
        compact: true,
        intents: true,
        empty: true,
        render: ({intent, size, ...p}) =>
            picker({
                ...p,
                ...sizeProp(size),
                options: PICKER_OPTIONS,
                buttonProps: intent ? {intent} : undefined
            })
    },
    {
        id: 'pickerClear',
        value: 'Alpha',
        hoistInput: true,
        compact: true,
        intents: true,
        render: ({intent, size, ...p}) =>
            picker({
                ...p,
                ...sizeProp(size),
                options: PICKER_OPTIONS,
                enableClear: true,
                buttonProps: intent ? {intent} : undefined
            })
    },
    {
        id: 'pickerMany',
        value: 'Option 1',
        compact: true,
        onlyStates: ['rest'],
        render: ({intent, size, ...p}) => picker({...p, ...sizeProp(size), options: MANY_OPTIONS})
    },
    {
        id: 'iconPicker',
        value: 'star',
        hoistInput: true,
        compact: true,
        intents: true,
        // IconPicker takes `size`, not `compact` - map the compact density onto it.
        render: ({intent, compact, size, ...p}) =>
            iconPicker({
                ...p,
                ...sizeProp(compact ? 'compact' : size),
                buttonProps: intent ? {intent} : undefined
            })
    },
    {
        id: 'groupingChooser',
        intents: true,
        render: ({intent, disabled, size}, m, id) =>
            groupingChooser({model: m.gcModel(id), intent, disabled, ...sizeProp(size)})
    },
    {
        id: 'groupingChooserIcon',
        intents: true,
        render: ({intent, disabled, size}, m, id) =>
            groupingChooser({
                model: m.gcModel(id),
                intent,
                disabled,
                icon: Icon.stack(),
                ...sizeProp(size)
            })
    },
    {
        id: 'dateRangePicker',
        intents: true,
        render: ({intent, disabled, size}, m, id) =>
            dateRangePicker({
                model: m.drpModel(id),
                intent,
                buttonProps: {disabled},
                ...sizeProp(size)
            })
    },
    {
        id: 'dateRangePickerSteps',
        intents: true,
        render: ({intent, disabled, size}, m, id) =>
            dateRangePicker({
                model: m.drpModel(id),
                intent,
                buttonProps: {disabled},
                showStepButtons: true,
                ...sizeProp(size)
            })
    },
    {
        id: 'checkbox',
        value: true,
        hoistInput: true,
        extra: [
            'unchecked',
            'indeterminate',
            'disabledUnchecked',
            'labelLeft',
            'labelLeftUnchecked'
        ],
        extraProps: {
            unchecked: {value: false},
            indeterminate: {value: null, displayUnsetState: true},
            disabledUnchecked: {value: false, disabled: true},
            labelLeft: {labelSide: 'left'},
            labelLeftUnchecked: {value: false, labelSide: 'left'}
        },
        render: p => checkbox({...p, label: 'Checkbox'})
    },
    {
        id: 'switchInput',
        value: true,
        hoistInput: true,
        extra: ['unchecked', 'disabledUnchecked', 'labelLeft', 'labelLeftUnchecked'],
        extraProps: {
            unchecked: {value: false},
            disabledUnchecked: {value: false, disabled: true},
            labelLeft: {labelSide: 'left'},
            labelLeftUnchecked: {value: false, labelSide: 'left'}
        },
        render: p => switchInput({...p, label: 'Switch'})
    },
    {
        id: 'radioInput',
        value: 'a',
        hoistInput: true,
        extra: ['unchecked', 'disabledUnchecked', 'labelLeft'],
        extraProps: {
            unchecked: {value: null},
            disabledUnchecked: {value: null, disabled: true},
            labelLeft: {labelSide: 'left'}
        },
        render: p => radioInput({...p, inline: true, options: ['a', 'b']})
    }
];

function statesFor(row: RowSpec, density: Density): string[] {
    if (row.onlyStates) return row.onlyStates;
    if (SIZE_DENSITIES.includes(density))
        return ['rest', 'disabled', ...(row.intents ? INTENTS.map(it => `intent-${it}`) : [])];
    return [
        ...BASE_STATES.filter(s => {
            if (s === 'empty') return row.empty;
            if (['readonly', 'invalid', 'warning', 'info'].includes(s)) return row.hoistInput;
            return true;
        }),
        ...(row.intents ? INTENTS.map(it => `intent-${it}`) : []),
        ...(row.extra ?? [])
    ];
}

const SEVERITY_STATES = ['readonly', 'invalid', 'warning', 'info'];
const CONTROL_ROWS = ['checkbox', 'switchInput', 'radioInput'];

//------------------
// Cell
//------------------
const cell = hoistCmp.factory<{
    model: InputLabModel;
    row: RowSpec;
    density: Density;
    state: string;
}>({
    displayName: 'InputLabCell',
    render({model, row, density, state}) {
        const id = `${row.id}.${density}.${state}`,
            p: CellProps = {};

        if (density === 'compact' && row.compact) p.compact = true;
        if (density === 'sizeCompact') p.size = 'compact';
        if (density === 'sizeLarge') p.size = 'large';
        if (density === 'compactStd') p.size = 'standard';
        if (state === 'disabled') p.disabled = true;
        if (state.startsWith('intent-')) p.intent = state.replace('intent-', '') as Intent;
        if (state === 'empty') {
            p.value = null;
            p.placeholder = 'Placeholder';
        } else if (!SEVERITY_STATES.includes(state)) {
            p.value = row.value;
        }
        Object.assign(p, row.extraProps?.[state]);

        let item: ReactElement;
        if (SEVERITY_STATES.includes(state)) {
            const {value, ...rest} = p;
            item = form({
                model: model.formFor(row, state),
                children: formField({
                    field: 'f',
                    label: null,
                    minimal: true,
                    // A field slot fills, so give the field the lab's input width (see the SCSS).
                    width: CONTROL_ROWS.includes(row.id) ? undefined : 200,
                    children: row.render(rest, model, id)
                })
            });
        } else {
            item = row.render(p, model, id);
        }

        return div({
            className: 'tb-input-lab__cell',
            ...dataAttr('il-id', id),
            children: [
                span({className: 'tb-input-lab__cell-label', children: state}),
                ['std', 'sizeCompact', 'sizeLarge'].includes(density)
                    ? div({className: 'tb-input-lab__cell-body', children: item})
                    : toolbar({compact: density !== 'tbar', items: [item]})
            ]
        });
    }
});

//------------------
// Model
//------------------
class InputLabModel extends HoistModel {
    private gcModels = new Map<string, GroupingChooserModel>();
    private drpModels = new Map<string, DateRangePickerModel>();
    private forms = new Map<string, FormModel>();

    override destroy() {
        [this.gcModels, this.drpModels, this.forms].forEach(m => XH.safeDestroy(...m.values()));
        super.destroy();
    }

    gcModel(id: string): GroupingChooserModel {
        let ret = this.gcModels.get(id);
        if (!ret) {
            ret = new GroupingChooserModel({
                dimensions: DIMENSIONS,
                initialValue: ['city', 'winLose']
            });
            this.gcModels.set(id, ret);
        }
        return ret;
    }

    drpModel(id: string): DateRangePickerModel {
        let ret = this.drpModels.get(id);
        if (!ret) {
            ret = new DateRangePickerModel({initialValue: 'ytd'});
            this.drpModels.set(id, ret);
        }
        return ret;
    }

    formFor(row: RowSpec, state: string): FormModel {
        const key = `${row.id}.${state}`;
        let ret = this.forms.get(key);
        if (!ret) {
            const rules: RuleLike[] = {
                invalid: [() => 'Invalid value'],
                warning: [() => ({severity: 'warning' as const, message: 'Warning message'})],
                info: [() => ({severity: 'info' as const, message: 'Info message'})]
            }[state];
            ret = new FormModel({
                readonly: state === 'readonly',
                fields: [{name: 'f', initialValue: row.value, rules: rules ?? []}]
            });
            if (rules) ret.validateAsync().catch(e => XH.handleException(e, {showAlert: false}));
            this.forms.set(key, ret);
        }
        return ret;
    }
}

/** Data attributes are valid React props, but not part of the element factory spec types. */
function dataAttr(name: string, value: string): object {
    return {[`data-${name}`]: value};
}

/** `size` as a spread, since the installed `@xh/hoist` types may predate the prop. */
function sizeProp(size: Size): object {
    return size ? {size} : {};
}
