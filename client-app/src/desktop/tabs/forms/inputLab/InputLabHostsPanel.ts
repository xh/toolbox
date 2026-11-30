import {button} from '@xh/hoist/cmp/button';
import {form, FormModel} from '@xh/hoist/cmp/form';
import {div, hbox, span, table, tbody, td, tr, vbox} from '@xh/hoist/cmp/layout';
import type {RuleLike} from '@xh/hoist/data';
import {creates, hoistCmp, HoistModel, XH} from '@xh/hoist/core';
import {bindable} from '@xh/hoist/mobx';
import {dialog, dialogBody} from '@xh/hoist/desktop/cmp/dialog';
import {formField} from '@xh/hoist/desktop/cmp/form';
import {dateInput, picker, select} from '@xh/hoist/desktop/cmp/input';
import {numberInput, textArea, textInput} from '@xh/hoist/cmp/input';
import {panel} from '@xh/hoist/desktop/cmp/panel';
import {Icon} from '@xh/hoist/icon';
import {LocalDate} from '@xh/hoist/utils/datetime';
import {cloneElement} from 'react';
import type {CSSProperties, ReactElement, ReactNode} from 'react';
import './InputLabPanel.scss';

/**
 * Input States lab - Hosts. The same inputs placed in reasonable but unusual parents, to check the
 * input layout holds up outside the lab grid. Hidden route: /app/forms/inputLabHosts.
 *
 * Each input carries `testId: 'il:<host>.<input>'`, which the harness uses as its id. Inputs use
 * default props unless a host needs a width.
 */
export const inputLabHostsPanel = hoistCmp.factory({
    displayName: 'InputLabHostsPanel',
    model: creates(() => InputLabHostsModel),

    render({model}) {
        return panel({
            className: 'tb-input-lab',
            scrollable: true,
            children: [
                realDialog({model}),
                ...HOSTS.map(h =>
                    div({
                        className: 'tb-input-lab__row',
                        children: [
                            div({className: 'tb-input-lab__row-title', children: h.id}),
                            div({className: 'tb-input-lab__cell-label', children: h.note}),
                            h.render(model)
                        ]
                    })
                )
            ]
        });
    }
});

/**
 * One real, modal dialog - its portal and stacking context differ from the inline `xh-dialog`
 * host. Opened by the button (the harness clicks it), holding a TextInput and a Select.
 */
const realDialog = hoistCmp.factory<{model: InputLabHostsModel}>(({model}) =>
    div({
        className: 'tb-input-lab__row',
        children: [
            div({className: 'tb-input-lab__row-title', children: 'dialog-real'}),
            button({
                text: 'Open real dialog',
                outlined: true,
                testId: 'il-open-dialog',
                onClick: () => (model.dialogOpen = true)
            }),
            dialog({
                isOpen: model.dialogOpen,
                title: 'Real dialog',
                onClose: () => (model.dialogOpen = false),
                style: {width: 400},
                children: dialogBody([
                    field(model, 'dialog-real.textInput', input('dialog-real', 'textInput')),
                    field(model, 'dialog-real.select', input('dialog-real', 'select'))
                ])
            })
        ]
    })
);

//------------------
// Inputs
//------------------
type InputId = 'textInput' | 'numberInput' | 'select' | 'picker' | 'dateInput' | 'textArea';
const INPUT_IDS: InputId[] = [
    'textInput',
    'numberInput',
    'select',
    'picker',
    'dateInput',
    'textArea'
];
const OPTIONS = ['Alpha', 'Bravo', 'Charlie', 'Delta'];
const LONG = 'A long value that will not fit the box';

/** One input of the hosted set, with the host's own props merged in. */
function input(host: string, id: InputId, props: Record<string, any> = {}): ReactElement {
    const testId = `il:${host}.${id}`;
    switch (id) {
        case 'textInput':
            return textInput({
                value: 'Text value',
                leftIcon: Icon.search(),
                enableClear: true,
                testId,
                ...props
            });
        case 'numberInput':
            return numberInput({value: 12345.67, testId, ...props});
        case 'select':
            return select({
                value: 'Alpha',
                options: OPTIONS,
                leftIcon: Icon.search(),
                testId,
                ...props
            });
        case 'picker':
            return picker({value: 'Alpha', options: OPTIONS, testId, ...props});
        case 'dateInput':
            return dateInput({
                value: LocalDate.get('2026-01-15'),
                valueType: 'localDate',
                testId,
                ...props
            });
        case 'textArea':
            return textArea({value: 'Text area value', testId, ...props});
    }
}

/** Every input of the set, each in its own copy of a host. */
const each = (
    host: string,
    wrap: (el: ReactElement, id: InputId) => ReactNode,
    props: Record<string, any> = {}
) =>
    div({
        className: 'tb-input-lab__density',
        children: INPUT_IDS.map(id => wrap(input(host, id, props), id))
    });

const frame = (style: CSSProperties, children: ReactNode) =>
    div({style: {outline: '1px dashed var(--xh-border-color)', ...style}, children});

//------------------
// Hosts
//------------------
interface HostSpec {
    id: string;
    note: string;
    render: (m: InputLabHostsModel) => ReactElement;
}

const HOSTS: HostSpec[] = [
    // 1. hbox rows
    {
        id: 'hbox-flex',
        note: 'hbox 320px, input flex: 1',
        render: () =>
            each('hbox-flex', el => frame({}, hbox({width: 320, children: el})), {flex: 1})
    },
    {
        id: 'hbox-fixed',
        note: 'hbox 320px, input width: 150',
        render: () =>
            each('hbox-fixed', el => frame({}, hbox({width: 320, children: el})), {width: 150})
    },
    {
        id: 'hbox-shrink',
        note: 'hbox 120px, input with no width and minWidth: 0',
        render: () =>
            each('hbox-shrink', el => frame({}, hbox({width: 120, children: el})), {minWidth: 0})
    },
    {
        id: 'hbox-shared',
        note: 'hbox 520px: label, two inputs at flex: 1, button',
        render: () =>
            div({
                className: 'tb-input-lab__density',
                children: INPUT_IDS.map(id =>
                    frame(
                        {},
                        hbox({
                            width: 520,
                            alignItems: 'center',
                            style: {gap: 6},
                            children: [
                                span('Label'),
                                input('hbox-shared', id, {flex: 1, testId: `il:hbox-shared.${id}`}),
                                input('hbox-shared', id, {
                                    flex: 1,
                                    testId: `il:hbox-shared.${id}-2`
                                }),
                                button({text: 'Go', outlined: true})
                            ]
                        })
                    )
                )
            })
    },
    // 2. vbox
    {
        id: 'vbox-stretch',
        note: 'vbox 300px, align-items: stretch',
        render: () =>
            each('vbox-stretch', el =>
                frame({}, vbox({width: 300, alignItems: 'stretch', children: el}))
            )
    },
    {
        id: 'vbox-start',
        note: 'vbox 300px, align-items: flex-start',
        render: () =>
            each('vbox-start', el =>
                frame({}, vbox({width: 300, alignItems: 'flex-start', children: el}))
            )
    },
    // 3. grid and table
    {
        id: 'grid-cell',
        note: 'CSS grid 300px, columns minmax(0, 1fr) 80px',
        render: () =>
            each('grid-cell', el =>
                frame({display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) 80px', width: 300}, [
                    el,
                    span('80px col')
                ])
            )
    },
    {
        id: 'table-cell',
        note: 'HTML table 300px, input in the first td',
        render: () =>
            each('table-cell', el =>
                frame({}, table({style: {width: 300}, children: tbody(tr(td(el), td('second')))}))
            )
    },
    // 4. FormField contexts
    {
        id: 'ff-stacked',
        note: 'FormField, label above, in a 300px form',
        render: m =>
            each('ff-stacked', (el, id) => frame({width: 300}, field(m, `ff-stacked.${id}`, el)))
    },
    {
        id: 'ff-inline',
        note: 'FormField inline, in a 360px form',
        render: m =>
            each('ff-inline', (el, id) =>
                frame({width: 360}, field(m, `ff-inline.${id}`, el, {inline: true}))
            )
    },
    {
        id: 'ff-minimal',
        note: 'FormField minimal, failing rule (tooltip validation), in a 300px form',
        render: m =>
            each('ff-minimal', (el, id) =>
                frame(
                    {width: 300},
                    field(m, `ff-minimal.${id}`, el, {minimal: true, label: null}, true)
                )
            )
    },
    {
        id: 'dialog-body',
        note: 'FormField in a dialog body (xh-dialog styles, not modal), 360px',
        render: m =>
            each('dialog-body', (el, id) =>
                div({
                    className: 'xh-dialog',
                    style: {position: 'relative', width: 360},
                    children: dialogBody(field(m, `dialog-body.${id}`, el))
                })
            )
    },
    {
        id: 'panel-header',
        note: 'panel headerItems, 400px panel',
        render: () =>
            each('panel-header', el =>
                panel({title: 'Header', width: 400, height: 60, headerItems: [el], children: div()})
            )
    },
    {
        id: 'panel-header-intent',
        note: 'panel headerIntent: primary, headerItems Picker + minimal button, 400px panel',
        render: () =>
            div({
                className: 'tb-input-lab__density',
                children: panel({
                    title: 'Header',
                    headerIntent: 'primary',
                    width: 400,
                    height: 60,
                    headerItems: [
                        input('panel-header-intent', 'picker'),
                        button({icon: Icon.gear(), minimal: true, testId: 'il-header-btn'})
                    ],
                    children: div()
                })
            })
    },
    ...(['plain', 'intent'] as const).map(kind => {
        const id = kind === 'plain' ? 'panel-header-compact' : 'panel-header-compact-intent';
        return {
            id,
            note: `panel compactHeader${kind === 'intent' ? ", headerIntent: 'primary'" : ''}, 600px panel`,
            render: () =>
                div({
                    className: 'tb-input-lab__density',
                    children: panel({
                        title: 'Header',
                        compactHeader: true,
                        headerIntent: kind === 'intent' ? 'primary' : undefined,
                        width: 600,
                        height: 50,
                        testId: `il-panel-${id}`,
                        headerItems: [
                            input(id, 'picker'),
                            input(id, 'select'),
                            input(id, 'textInput', {enableClear: false}),
                            button({icon: Icon.gear(), minimal: true})
                        ],
                        children: div()
                    })
                })
        };
    }),
    // 5. Inherited text
    ...(
        [
            ['font-18', {fontSize: 18}],
            ['font-11', {fontSize: 11}],
            ['line-height-2', {lineHeight: 2}],
            ['align-right', {textAlign: 'right', width: 320}],
            ['align-center', {textAlign: 'center', width: 320}],
            ['nowrap', {whiteSpace: 'nowrap', width: 320}]
        ] as [string, CSSProperties][]
    ).map(([id, style]) => ({
        id,
        note: `parent style ${JSON.stringify(style)}`,
        render: () => each(id, el => frame(style, el))
    })),
    // 6. Inline in running text
    {
        id: 'inline-text',
        note: 'in running text, beside a span label and a button',
        render: () =>
            each('inline-text', el =>
                frame({width: 520}, [
                    'Some text ',
                    span({className: 'xh-bold', children: 'Label:'}),
                    ' ',
                    el,
                    ' ',
                    button({text: 'Go', outlined: true}),
                    ' more text.'
                ])
            )
    },
    // 7. Overflow hidden, no padding
    {
        id: 'overflow-hidden',
        note: 'parent overflow: hidden, no padding, sized to the input',
        render: () =>
            each('overflow-hidden', el =>
                div({style: {overflow: 'hidden', padding: 0, display: 'inline-flex'}, children: el})
            )
    },
    // 8. Transform
    {
        id: 'scale-90',
        note: 'parent transform: scale(0.9)',
        render: () =>
            each('scale-90', el =>
                frame({transform: 'scale(0.9)', transformOrigin: 'left top'}, el)
            )
    },
    // 9. Crowded
    {
        id: 'crowded',
        note: '120px TextInput and Select with left icon, clear button and a long value',
        render: () =>
            div({
                className: 'tb-input-lab__density',
                children: [
                    textInput({
                        value: LONG,
                        width: 120,
                        leftIcon: Icon.search(),
                        enableClear: true,
                        testId: 'il:crowded.textInput'
                    }),
                    select({
                        value: LONG,
                        options: [LONG, 'Short'],
                        width: 120,
                        leftIcon: Icon.search(),
                        enableClear: true,
                        testId: 'il:crowded.select'
                    })
                ]
            })
    }
];

/** A FormField around a hosted input, bound to its own field. */
function field(
    m: InputLabHostsModel,
    key: string,
    el: ReactElement,
    props: Record<string, any> = {},
    invalid = false
) {
    return form({
        model: m.formFor(key, el, invalid),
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
class InputLabHostsModel extends HoistModel {
    @bindable accessor dialogOpen = false;

    private forms = new Map<string, FormModel>();

    override destroy() {
        XH.safeDestroy(...this.forms.values());
        super.destroy();
    }

    formFor(key: string, el: ReactElement, invalid: boolean): FormModel {
        let ret = this.forms.get(key);
        if (!ret) {
            const rules: RuleLike[] = invalid ? [() => 'Invalid value'] : [];
            ret = new FormModel({
                fields: [{name: 'f', initialValue: (el.props as any).value, rules}]
            });
            if (invalid) ret.validateAsync().catch(e => XH.handleException(e, {showAlert: false}));
            this.forms.set(key, ret);
        }
        return ret;
    }
}
