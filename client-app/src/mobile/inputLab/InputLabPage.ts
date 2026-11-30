import {form, FormModel} from '@xh/hoist/cmp/form';
import type {RuleLike} from '@xh/hoist/data';
import {div, span} from '@xh/hoist/cmp/layout';
import {creates, hoistCmp, HoistModel, XH} from '@xh/hoist/core';
import {formField} from '@xh/hoist/mobile/cmp/form';
import {
    checkbox,
    dateInput,
    numberInput,
    searchInput,
    select,
    switchInput,
    textArea,
    textInput
} from '@xh/hoist/mobile/cmp/input';
import {panel} from '@xh/hoist/mobile/cmp/panel';
import {Icon} from '@xh/hoist/icon';
import {LocalDate} from '@xh/hoist/utils/datetime';
import type {ReactElement} from 'react';
import './InputLabPage.scss';

/**
 * Input States lab (mobile twin of the desktop lab) - a fixed matrix of inputs x states for the
 * input-layout measurement harness. Hidden route: /mobile/inputLab. Every cell carries a stable
 * `data-il-id` of `<row>.std.<state>`.
 */
export const inputLabPage = hoistCmp.factory({
    displayName: 'InputLabPage',
    model: creates(() => InputLabPageModel),

    render({model}) {
        return panel({
            title: 'Input States',
            className: 'tb-input-lab',
            scrollable: true,
            children: ROWS.map(row =>
                div({
                    className: 'tb-input-lab__row',
                    ...dataAttr('il-row', row.id),
                    children: [
                        div({className: 'tb-input-lab__row-title', children: row.id}),
                        ...statesFor(row).map(state => cell({model, row, state}))
                    ]
                })
            )
        });
    }
});

const STATES = ['rest', 'empty', 'disabled', 'readonly', 'invalid', 'warning', 'info'];
const SEVERITY_STATES = ['readonly', 'invalid', 'warning', 'info'];

interface RowSpec {
    id: string;
    value: any;
    empty?: boolean;
    render: (p: Record<string, any>) => ReactElement;
}

const OPTIONS = ['Alpha', 'Bravo', 'Charlie', 'Delta'];

const ROWS: RowSpec[] = [
    {id: 'textInput', value: 'Text value', empty: true, render: p => textInput(p)},
    {
        id: 'textInputIcons',
        value: 'Text value',
        empty: true,
        render: p => textInput({...p, leftIcon: Icon.search(), enableClear: true})
    },
    {id: 'searchInput', value: 'Search value', empty: true, render: p => searchInput(p)},
    {id: 'numberInput', value: 12345.67, empty: true, render: p => numberInput(p)},
    {id: 'textArea', value: 'Text area value', empty: true, render: p => textArea(p)},
    {
        id: 'dateInput',
        value: LocalDate.get('2026-01-15'),
        empty: true,
        render: p => dateInput({...p, valueType: 'localDate'})
    },
    {
        id: 'dateInputIcons',
        value: LocalDate.get('2026-01-15'),
        render: p =>
            dateInput({...p, valueType: 'localDate', leftIcon: Icon.calendar(), enableClear: true})
    },
    {id: 'select', value: 'Alpha', empty: true, render: p => select({...p, options: OPTIONS})},
    {
        id: 'selectFilter',
        value: 'Alpha',
        empty: true,
        render: p => select({...p, options: OPTIONS, enableFilter: true})
    },
    {id: 'checkbox', value: true, render: p => checkbox(p)},
    {id: 'switchInput', value: true, render: p => switchInput(p)}
];

function statesFor(row: RowSpec): string[] {
    return STATES.filter(s => s !== 'empty' || row.empty);
}

const cell = hoistCmp.factory<{model: InputLabPageModel; row: RowSpec; state: string}>({
    displayName: 'InputLabCell',
    render({model, row, state}) {
        const id = `${row.id}.std.${state}`;
        let item: ReactElement;
        if (SEVERITY_STATES.includes(state)) {
            item = form({
                model: model.formFor(row, state),
                children: formField({field: 'f', label: null, children: row.render({})})
            });
        } else {
            const p: Record<string, any> = {};
            if (state === 'disabled') p.disabled = true;
            if (state === 'empty') {
                p.value = null;
                p.placeholder = 'Placeholder';
            } else {
                p.value = row.value;
            }
            item = row.render(p);
        }

        return div({
            className: 'tb-input-lab__cell',
            ...dataAttr('il-id', id),
            children: [
                span({className: 'tb-input-lab__cell-label', children: state}),
                div({className: 'tb-input-lab__cell-body', children: item})
            ]
        });
    }
});

class InputLabPageModel extends HoistModel {
    private forms = new Map<string, FormModel>();

    override destroy() {
        XH.safeDestroy(...this.forms.values());
        super.destroy();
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
