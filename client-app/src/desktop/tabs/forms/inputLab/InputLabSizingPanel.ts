import {button} from '@xh/hoist/cmp/button';
import {form, FormModel} from '@xh/hoist/cmp/form';
import {grid, GridModel} from '@xh/hoist/cmp/grid';
import {div, hbox, span, table, tbody, td, tr, vbox} from '@xh/hoist/cmp/layout';
import {creates, hoistCmp, HoistModel, managed, XH} from '@xh/hoist/core';
import {formField} from '@xh/hoist/desktop/cmp/form';
import {
    dateEditor,
    numberEditor,
    selectEditor,
    textAreaEditor,
    textEditor
} from '@xh/hoist/desktop/cmp/grid';
import {
    codeInput,
    dateInput,
    iconPicker,
    picker,
    select,
    slider
} from '@xh/hoist/desktop/cmp/input';
import {numberInput, searchInput, textArea, textInput} from '@xh/hoist/cmp/input';
import {panel} from '@xh/hoist/desktop/cmp/panel';
import {toolbar} from '@xh/hoist/desktop/cmp/toolbar';
import {LocalDate} from '@xh/hoist/utils/datetime';
import {cloneElement} from 'react';
import type {CSSProperties, ReactElement, ReactNode} from 'react';
import './InputLabPanel.scss';

/**
 * Input States lab - Sizing. Each input in the contexts that decide its width: a block, an hbox
 * row, toolbars, a panel header, FormFields, a stretching vbox, running text and a grid editor
 * cell, plus explicit width, flex and minWidth props. Hidden route: /app/forms/inputLabSizing.
 *
 * Each input carries `testId: 'il:sz.<context>.<input>'`. Each context's slot - the element the
 * input sits in - carries `tb-sz-host`, so the harness can compare the input's width to the space
 * it was given.
 */
export const inputLabSizingPanel = hoistCmp.factory({
    displayName: 'InputLabSizingPanel',
    model: creates(() => InputLabSizingModel),

    render({model}) {
        return panel({
            className: 'tb-input-lab',
            scrollable: true,
            children: [
                ...CONTEXTS.map(c =>
                    div({
                        className: 'tb-input-lab__row',
                        children: [
                            div({className: 'tb-input-lab__row-title', children: c.id}),
                            div({className: 'tb-input-lab__cell-label', children: c.note}),
                            div({
                                className: 'tb-input-lab__density',
                                children: (c.inputs ?? INPUT_IDS).map(id => c.render(model, id))
                            })
                        ]
                    })
                ),
                div({
                    className: 'tb-input-lab__row',
                    children: [
                        div({className: 'tb-input-lab__row-title', children: 'grid-editor'}),
                        div({
                            className: 'tb-input-lab__cell-label',
                            children: 'grid editors, full-row editing on row 0, 160px columns'
                        }),
                        div({
                            style: {width: 860, height: 120, display: 'flex'},
                            children: grid({model: model.gridModel})
                        })
                    ]
                })
            ]
        });
    }
});

//------------------
// Inputs
//------------------
type InputId =
    | 'textInput'
    | 'numberInput'
    | 'textArea'
    | 'searchInput'
    | 'select'
    | 'dateInput'
    | 'picker'
    | 'iconPicker'
    | 'slider'
    | 'codeInput';
const INPUT_IDS: InputId[] = [
    'textInput',
    'numberInput',
    'textArea',
    'searchInput',
    'select',
    'dateInput',
    'picker',
    'iconPicker',
    'slider',
    'codeInput'
];
const OPTIONS = ['Alpha', 'Bravo', 'Charlie', 'Delta'];

const VALUES: Record<InputId, any> = {
    textInput: 'Text value',
    numberInput: 12345.67,
    textArea: 'Text area value',
    searchInput: 'Search value',
    select: 'Alpha',
    dateInput: LocalDate.get('2026-01-15'),
    picker: 'Alpha',
    iconPicker: 'star',
    slider: 40,
    codeInput: '{"a": 1}'
};

/** One input, with the context's own props merged in. */
function input(ctx: string, id: InputId, props: Record<string, any> = {}): ReactElement {
    const p = {value: VALUES[id], testId: `il:sz.${ctx}.${id}`, ...props};
    switch (id) {
        case 'textInput':
            return textInput(p);
        case 'numberInput':
            return numberInput(p);
        case 'textArea':
            return textArea(p);
        case 'searchInput':
            return searchInput(p);
        case 'select':
            return select({options: OPTIONS, ...p});
        case 'dateInput':
            return dateInput({valueType: 'localDate', ...p});
        case 'picker':
            return picker({options: OPTIONS, ...p});
        case 'iconPicker':
            return iconPicker(p);
        case 'slider':
            return slider({min: 0, max: 100, labelStepSize: 50, ...p});
        case 'codeInput':
            return codeInput(p);
    }
}

/** A context's slot: the element the input sits in, outlined and marked for the harness. */
const host = (style: CSSProperties, children: ReactNode, factory = div) =>
    factory({
        className: 'tb-sz-host',
        style: {outline: '1px dashed var(--xh-border-color)', ...style},
        children
    });

const label = () => span({className: 'tb-sz-label', children: 'Label'});

/** A text button beside a toolbar input, for the toolbar height and text-center invariant. */
const goButton = () => button({text: 'Go', outlined: true});

//------------------
// Contexts
//------------------
interface ContextSpec {
    id: string;
    note: string;
    /** The inputs this context holds, if not all of them. */
    inputs?: InputId[];
    render: (m: InputLabSizingModel, id: InputId) => ReactElement;
}

const hboxRow =
    (ctx: string, props: Record<string, any> = {}) =>
    (_m, id: InputId) =>
        host({width: 520}, [label(), input(ctx, id, props)], p =>
            hbox({...p, alignItems: 'center', style: {...p.style, gap: 6}})
        );

/** Toolbars and panel headers: CodeInput is not a supported input there. */
const ROW_INPUTS = INPUT_IDS.filter(id => id !== 'codeInput');

const SHRINK_INPUTS: InputId[] = ['select', 'picker', 'textInput', 'dateInput'];

const CONTEXTS: ContextSpec[] = [
    {
        id: 'block',
        note: 'bare in a 400px block (div)',
        render: (_m, id) => host({width: 400}, input('block', id))
    },
    {
        id: 'hbox-label',
        note: 'hbox 520px, beside a label',
        render: hboxRow('hbox-label')
    },
    {
        id: 'tbar',
        note: 'standard toolbar 600px, beside a label',
        inputs: ROW_INPUTS,
        render: (_m, id) =>
            host({width: 600}, toolbar({items: [label(), input('tbar', id), goButton()]}))
    },
    {
        id: 'tbar-compact',
        note: 'compact toolbar 600px, beside a label',
        inputs: ROW_INPUTS,
        render: (_m, id) =>
            host(
                {width: 600},
                toolbar({compact: true, items: [label(), input('tbar-compact', id), goButton()]})
            )
    },
    {
        id: 'header',
        note: 'panel headerItems, 600px panel',
        inputs: ROW_INPUTS,
        render: (_m, id) =>
            host(
                {width: 600},
                panel({
                    title: 'Header',
                    height: 60,
                    headerItems: [input('header', id)],
                    children: div()
                })
            )
    },
    {
        id: 'ff-stacked',
        note: 'FormField, label above, no width, in a 400px block',
        render: (m, id) => host({width: 400}, field(m, 'ff-stacked', input('ff-stacked', id)))
    },
    {
        id: 'ff-inline',
        note: 'FormField inline, no width, in a 400px block',
        render: (m, id) =>
            host({width: 400}, field(m, 'ff-inline', input('ff-inline', id), {inline: true}))
    },
    {
        id: 'ff-width',
        note: 'FormField width: 300, label above, in a 400px block',
        render: (m, id) =>
            host({width: 400}, field(m, 'ff-width', input('ff-width', id), {width: 300}))
    },
    {
        id: 'vbox-stretch',
        note: 'vbox 400px, align-items: stretch',
        render: (_m, id) =>
            host({width: 400}, input('vbox-stretch', id), p => vbox({...p, alignItems: 'stretch'}))
    },
    {
        id: 'running-text',
        note: 'inline in running text, 600px block; tb-sz-baseline marks the text baseline',
        render: (_m, id) =>
            host({width: 600}, [
                'Text Xx ',
                span({className: 'tb-sz-baseline'}),
                input('running-text', id),
                ' more text.'
            ])
    },
    // Shrink-to-fit parents, where a fill input takes its intrinsic width.
    {
        id: 'ff-hbox',
        note: 'FormField with no width, in an hbox 520px',
        inputs: SHRINK_INPUTS,
        render: (m, id) =>
            host({width: 520}, field(m, 'ff-hbox', input('ff-hbox', id)), p =>
                hbox({...p, alignItems: 'center'})
            )
    },
    {
        id: 'div-hbox',
        note: 'input in an unsized div, in an hbox 520px beside a label',
        inputs: SHRINK_INPUTS,
        render: (_m, id) =>
            host({width: 520}, [label(), div(input('div-hbox', id))], p =>
                hbox({...p, alignItems: 'center', style: {...p.style, gap: 6}})
            )
    },
    {
        id: 'inline-flex',
        note: 'inline-flex parent with no width, in a 520px block',
        inputs: SHRINK_INPUTS,
        render: (_m, id) =>
            div({
                style: {width: 520},
                children: host({display: 'inline-flex'}, input('inline-flex', id))
            })
    },
    {
        id: 'table-cell',
        note: 'auto-width table cell, beside a text cell',
        inputs: SHRINK_INPUTS,
        render: (_m, id) =>
            table(tbody(tr(host({}, input('table-cell', id), td), td('Second column'))))
    },
    // Minimal FormFields, from the PR 5 review.
    {
        id: 'ff-minimal-tbar',
        note: 'minimal FormField width: 150 in a standard toolbar 600px',
        inputs: ['select', 'textInput'],
        render: (m, id) =>
            host(
                {width: 600},
                toolbar({
                    items: [
                        label(),
                        field(m, 'ff-minimal-tbar', input('ff-minimal-tbar', id), {
                            minimal: true,
                            width: 150
                        }),
                        goButton()
                    ]
                })
            )
    },
    {
        id: 'ff-minimal-tall',
        note: 'minimal FormField height: 300, in a 400px block',
        inputs: ['textArea', 'codeInput'],
        render: (m, id) =>
            host(
                {width: 400},
                field(m, 'ff-minimal-tall', input('ff-minimal-tall', id), {
                    minimal: true,
                    height: 300
                })
            )
    },
    {
        id: 'block-margin',
        note: 'bare in a 400px block, with margin 0 16px',
        render: (_m, id) => host({width: 400}, input('block-margin', id, {margin: '0 16px'}))
    },
    {
        id: 'vbox-margin',
        note: 'vbox 400px, align-items: stretch, input margin 0 16px',
        render: (_m, id) =>
            host({width: 400}, input('vbox-margin', id, {margin: '0 16px'}), p =>
                vbox({...p, alignItems: 'stretch'})
            )
    },
    {
        id: 'ff-margin',
        note: 'FormField in a 400px block, its input with margin 0 16px',
        render: (m, id) =>
            host({width: 400}, field(m, 'ff-margin', input('ff-margin', id, {margin: '0 16px'})))
    },
    {id: 'width-120', note: 'hbox 520px, width: 120', render: hboxRow('width-120', {width: 120})},
    {id: 'flex-1', note: 'hbox 520px, flex: 1', render: hboxRow('flex-1', {flex: 1})},
    {
        id: 'minWidth-300',
        note: 'hbox 520px, minWidth: 300',
        render: hboxRow('minWidth-300', {minWidth: 300})
    }
];

/** A FormField around an input, bound to its own field. */
function field(
    m: InputLabSizingModel,
    ctx: string,
    el: ReactElement,
    props: Record<string, any> = {}
) {
    const testId = (el.props as any).testId,
        key = `${ctx}.${testId}`;
    return form({
        model: m.formFor(key, (el.props as any).value),
        // The field binds the value, so drop the one the input was built with.
        children: formField({
            field: 'f',
            label: 'Label',
            ...props,
            children: cloneElement(el as ReactElement<any>, {value: undefined})
        })
    });
}

//------------------
// Model
//------------------
class InputLabSizingModel extends HoistModel {
    @managed gridModel = new GridModel({
        fullRowEditing: true,
        clicksToEdit: 2,
        store: {
            data: [
                {
                    id: 1,
                    textInput: 'Text value',
                    numberInput: 12345.67,
                    select: 'Alpha',
                    dateInput: LocalDate.get('2026-01-15'),
                    textArea: 'Text area value'
                }
            ],
            fields: [
                {name: 'textInput', type: 'string'},
                {name: 'numberInput', type: 'number'},
                {name: 'select', type: 'string'},
                {name: 'dateInput', type: 'localDate'},
                {name: 'textArea', type: 'string'}
            ]
        },
        columns: (
            [
                {field: 'textInput', editor: textEditor},
                {field: 'numberInput', editor: numberEditor},
                {
                    field: 'select',
                    editor: (p: any) =>
                        selectEditor({...p, inputProps: {...p.inputProps, options: OPTIONS}})
                },
                {field: 'dateInput', editor: dateEditor},
                {field: 'textArea', editor: textAreaEditor}
            ] as {field: string; editor: (p: any) => ReactElement}[]
        ).map(c => ({
            ...c,
            width: 160,
            editable: true,
            editor: (props: any) =>
                c.editor({
                    ...props,
                    inputProps: {
                        ...props.inputProps,
                        testId: `il:sz.grid-editor.${c.field}`
                    }
                })
        }))
    });

    private forms = new Map<string, FormModel>();

    constructor() {
        super();
        // Open the editors once the grid is up, so the harness finds them without a click.
        this.addReaction({
            when: () => this.gridModel.isReady,
            run: () =>
                this.gridModel
                    .beginEditAsync({record: this.gridModel.store.records[0]})
                    .catch(e => XH.handleException(e, {showAlert: false}))
        });
    }

    override destroy() {
        XH.safeDestroy(...this.forms.values());
        super.destroy();
    }

    formFor(key: string, value: any): FormModel {
        let ret = this.forms.get(key);
        if (!ret) {
            ret = new FormModel({fields: [{name: 'f', initialValue: value}]});
            this.forms.set(key, ret);
        }
        return ret;
    }
}
