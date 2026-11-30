import {button} from '@xh/hoist/cmp/button';
import {form, FormModel} from '@xh/hoist/cmp/form';
import {div, hbox, span, table, tbody, td, tr, vbox} from '@xh/hoist/cmp/layout';
import {creates, hoistCmp, HoistModel, XH} from '@xh/hoist/core';
import {formField} from '@xh/hoist/mobile/cmp/form';
import {dateInput, select} from '@xh/hoist/mobile/cmp/input';
import {numberInput, searchInput, textArea, textInput} from '@xh/hoist/cmp/input';
import {panel} from '@xh/hoist/mobile/cmp/panel';
import {toolbar} from '@xh/hoist/mobile/cmp/toolbar';
import {LocalDate} from '@xh/hoist/utils/datetime';
import {cloneElement} from 'react';
import type {CSSProperties, ReactElement, ReactNode} from 'react';
import './InputLabPage.scss';

/**
 * Input States lab (mobile) - Sizing. Each input in the contexts that decide its width: a block,
 * an hbox row, a toolbar, a panel header, FormFields, a stretching vbox and running text, plus
 * explicit width, flex and minWidth props. Hidden route: /mobile/inputLabSizing.
 *
 * Each input carries `testId: 'il:sz.<context>.<input>'`. Each context's slot carries
 * `tb-sz-host`, so the harness can compare the input's width to the space it was given. Mobile
 * FormField has no inline mode, so there is no ff-inline context.
 */
export const inputLabSizingPage = hoistCmp.factory({
    displayName: 'InputLabSizingPage',
    model: creates(() => InputLabSizingModel),

    render({model}) {
        return panel({
            title: 'Input Sizing',
            className: 'tb-input-lab',
            scrollable: true,
            children: CONTEXTS.map(c =>
                div({
                    className: 'tb-input-lab__row',
                    children: [
                        div({className: 'tb-input-lab__row-title', children: c.id}),
                        div({className: 'tb-input-lab__cell-label', children: c.note}),
                        ...(c.inputs ?? INPUT_IDS).map(id => c.render(model, id))
                    ]
                })
            )
        });
    }
});

//------------------
// Inputs
//------------------
type InputId = 'textInput' | 'numberInput' | 'textArea' | 'searchInput' | 'select' | 'dateInput';
const INPUT_IDS: InputId[] = [
    'textInput',
    'numberInput',
    'textArea',
    'searchInput',
    'select',
    'dateInput'
];
const OPTIONS = ['Alpha', 'Bravo', 'Charlie', 'Delta'];

const VALUES: Record<InputId, any> = {
    textInput: 'Text value',
    numberInput: 12345.67,
    textArea: 'Text area value',
    searchInput: 'Search value',
    select: 'Alpha',
    dateInput: LocalDate.get('2026-01-15')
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
const goButton = () => button({text: 'Go'});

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
    (_m: InputLabSizingModel, id: InputId) =>
        host({width: 340}, [label(), input(ctx, id, props)], p =>
            hbox({...p, alignItems: 'center', style: {...p.style, gap: 6}})
        );

const SHRINK_INPUTS: InputId[] = ['select', 'textInput', 'dateInput'];

const CONTEXTS: ContextSpec[] = [
    {
        id: 'block',
        note: 'bare in a 340px block (div)',
        render: (_m, id) => host({width: 340}, input('block', id))
    },
    {id: 'hbox-label', note: 'hbox 340px, beside a label', render: hboxRow('hbox-label')},
    {
        id: 'tbar',
        note: 'toolbar 340px, beside a label',
        render: (_m, id) =>
            host({width: 340}, toolbar({items: [label(), input('tbar', id), goButton()]}))
    },
    {
        id: 'header',
        note: 'panel headerItems, 340px panel',
        render: (_m, id) =>
            host(
                {width: 340},
                panel({
                    title: 'Header',
                    height: 80,
                    headerItems: [input('header', id)],
                    children: div()
                })
            )
    },
    {
        id: 'ff-stacked',
        note: 'FormField, label above, no width, in a 340px block',
        render: (m, id) => host({width: 340}, field(m, 'ff-stacked', input('ff-stacked', id)))
    },
    {
        id: 'ff-width',
        note: 'FormField width: 240, label above, in a 340px block',
        render: (m, id) =>
            host({width: 340}, field(m, 'ff-width', input('ff-width', id), {width: 240}))
    },
    {
        id: 'vbox-stretch',
        note: 'vbox 340px, align-items: stretch',
        render: (_m, id) =>
            host({width: 340}, input('vbox-stretch', id), p => vbox({...p, alignItems: 'stretch'}))
    },
    {
        id: 'running-text',
        note: 'inline in running text, 340px block; tb-sz-baseline marks the text baseline',
        render: (_m, id) =>
            host({width: 340}, [
                'Text Xx ',
                span({className: 'tb-sz-baseline'}),
                input('running-text', id),
                ' more.'
            ])
    },
    // Shrink-to-fit parents, where a fill input takes its intrinsic width.
    {
        id: 'ff-hbox',
        note: 'FormField with no width, in an hbox 340px',
        inputs: SHRINK_INPUTS,
        render: (m, id) =>
            host({width: 340}, field(m, 'ff-hbox', input('ff-hbox', id)), p =>
                hbox({...p, alignItems: 'center'})
            )
    },
    {
        id: 'div-hbox',
        note: 'input in an unsized div, in an hbox 340px beside a label',
        inputs: SHRINK_INPUTS,
        render: (_m, id) =>
            host({width: 340}, [label(), div(input('div-hbox', id))], p =>
                hbox({...p, alignItems: 'center', style: {...p.style, gap: 6}})
            )
    },
    {
        id: 'inline-flex',
        note: 'inline-flex parent with no width, in a 340px block',
        inputs: SHRINK_INPUTS,
        render: (_m, id) =>
            div({
                style: {width: 340},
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
    {
        id: 'block-margin',
        note: 'bare in a 340px block, with margin 0 16px',
        render: (_m, id) => host({width: 340}, input('block-margin', id, {margin: '0 16px'}))
    },
    {
        id: 'vbox-margin',
        note: 'vbox 340px, align-items: stretch, input margin 0 16px',
        render: (_m, id) =>
            host({width: 340}, input('vbox-margin', id, {margin: '0 16px'}), p =>
                vbox({...p, alignItems: 'stretch'})
            )
    },
    {
        id: 'ff-margin',
        note: 'FormField in a 340px block, its input with margin 0 16px',
        render: (m, id) =>
            host({width: 340}, field(m, 'ff-margin', input('ff-margin', id, {margin: '0 16px'})))
    },
    {id: 'width-120', note: 'hbox 340px, width: 120', render: hboxRow('width-120', {width: 120})},
    {id: 'flex-1', note: 'hbox 340px, flex: 1', render: hboxRow('flex-1', {flex: 1})},
    {
        id: 'minWidth-300',
        note: 'hbox 340px, minWidth: 300',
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
    const {testId, value} = el.props as any;
    return form({
        model: m.formFor(`${ctx}.${testId}`, value),
        // The field binds the value, so drop the one the input was built with.
        // Mobile FormField replaces its child's testId with its own plus '-input', so it takes it.
        children: formField({
            field: 'f',
            label: 'Label',
            testId,
            ...props,
            children: cloneElement(el as ReactElement<any>, {value: undefined})
        })
    });
}

//------------------
// Model
//------------------
class InputLabSizingModel extends HoistModel {
    private forms = new Map<string, FormModel>();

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
