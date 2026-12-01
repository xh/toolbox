import {button} from '@xh/hoist/cmp/button';
import {form, FormModel} from '@xh/hoist/cmp/form';
import {div, hbox, span, table, tbody, td, tr, vbox} from '@xh/hoist/cmp/layout';
import type {RuleLike} from '@xh/hoist/data';
import {creates, hoistCmp, HoistModel, managed, XH} from '@xh/hoist/core';
import {DateRangePickerModel} from '@xh/hoist/cmp/daterange';
import {GroupingChooserModel} from '@xh/hoist/cmp/grouping';
import {ViewManagerModel} from '@xh/hoist/cmp/viewmanager';
import {bindable} from '@xh/hoist/mobx';
import {dateRangePicker} from '@xh/hoist/desktop/cmp/daterange';
import {groupingChooser} from '@xh/hoist/desktop/cmp/grouping';
import {toolbar} from '@xh/hoist/desktop/cmp/toolbar';
import {viewManager} from '@xh/hoist/desktop/cmp/viewmanager';
import {dockContainer, DockContainerModel} from '@xh/hoist/desktop/cmp/dock';
import {FilterChooserModel} from '@xh/hoist/cmp/filter';
import {filterChooser} from '@xh/hoist/desktop/cmp/filter';
import {dialog, dialogBody} from '@xh/hoist/desktop/cmp/dialog';
import {formField} from '@xh/hoist/desktop/cmp/form';
import {codeInput, dateInput, iconPicker, picker, select} from '@xh/hoist/desktop/cmp/input';
import {
    checkbox,
    numberInput,
    radioInput,
    searchInput,
    switchInput,
    textArea,
    textInput
} from '@xh/hoist/cmp/input';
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
                viewManagerHost({model}),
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

/**
 * A ViewManager in a compact toolbar. The harness opens its Save As dialog, which renders inside
 * the toolbar's React tree, and measures the dialog's inputs: a compact bar must not size them.
 */
const viewManagerHost = hoistCmp.factory<{model: InputLabHostsModel}>(({model}) =>
    div({
        className: 'tb-input-lab__row',
        children: [
            div({className: 'tb-input-lab__row-title', children: 'view-manager-compact'}),
            div({
                className: 'tb-input-lab__cell-label',
                children: 'ViewManager in a compact toolbar, Save As dialog'
            }),
            model.viewManagerModel
                ? toolbar({
                      compact: true,
                      testId: 'il-view-manager-tbar',
                      items: [viewManager({model: model.viewManagerModel})]
                  })
                : div('Loading...')
        ]
    })
);

/**
 * Compact panel headers holding every input that takes `size`, split in two so each fits the
 * page. Each header also shows the built-in modal and collapse buttons.
 */
type HeaderInputId =
    | 'textInput'
    | 'numberInput'
    | 'searchInput'
    | 'select'
    | 'dateInput'
    | 'textArea'
    | 'picker'
    | 'iconPicker'
    | 'dateRangePicker'
    | 'groupingChooser'
    | 'checkbox'
    | 'switchInput'
    | 'radioInput';
const HEADER_SETS: Record<string, HeaderInputId[]> = {
    'panel-header-compact-text': [
        'textInput',
        'numberInput',
        'searchInput',
        'select',
        'dateInput',
        'textArea'
    ],
    'panel-header-compact-other': [
        'picker',
        'iconPicker',
        'dateRangePicker',
        'groupingChooser',
        'checkbox',
        'switchInput',
        'radioInput'
    ]
};

function headerInput(m: InputLabHostsModel, host: string, id: HeaderInputId): ReactElement {
    const testId = `il:${host}.${id}`;
    switch (id) {
        case 'textInput':
        case 'numberInput':
        case 'select':
        case 'dateInput':
        case 'textArea':
        case 'picker':
            return input(host, id);
        case 'searchInput':
            return searchInput({value: 'Search value', testId});
        case 'iconPicker':
            return iconPicker({value: 'star', testId});
        case 'dateRangePicker':
            return dateRangePicker({model: m.drpModel, testId});
        case 'groupingChooser':
            return groupingChooser({model: m.gcModel, testId});
        case 'checkbox':
            return checkbox({value: true, label: 'Checkbox', testId});
        case 'switchInput':
            return switchInput({value: true, label: 'Switch', testId});
        case 'radioInput':
            return radioInput({value: 'a', inline: true, options: ['a', 'b'], testId});
    }
}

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

const FLEX_ROW_NOTES = {
    direct: 'with flex: 1',
    wrappedMinW0: 'in a flex: 1, minWidth: 0 div',
    wrapped: 'in a flex: 1 div'
};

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
    ...Object.entries(HEADER_SETS).map(([id, ids]) => ({
        id,
        note: 'panel compactHeader with every sized input, modal and collapse buttons, 1500px panel',
        render: (m: InputLabHostsModel) =>
            div({
                className: 'tb-input-lab__density',
                children: panel({
                    title: 'Header',
                    compactHeader: true,
                    width: 1500,
                    height: 50,
                    testId: `il-panel-${id}`,
                    modelConfig: {
                        side: 'top',
                        defaultSize: 50,
                        collapsible: true,
                        resizable: false,
                        showSplitter: false,
                        showHeaderCollapseButton: true,
                        modalSupport: true
                    },
                    headerItems: ids.map(it => headerInput(m, id, it)),
                    children: div()
                })
            })
    })),
    // Buttons in rows, for the compact size spec: toolbar items of each kind, triggers drawn as
    // buttons, and standalone compact buttons in a 13px and an 18px parent.
    ...(['compact', 'std'] as const).map(kind => {
        const id = `tbar-${kind}-buttons`;
        return {
            id,
            note: `${kind === 'compact' ? 'compact' : 'standard'} toolbar: text, buttons, triggers as buttons, a TextInput`,
            render: () =>
                toolbar({
                    compact: kind === 'compact',
                    testId: `il-tbar:${id}`,
                    items: [
                        span('Label'),
                        button({text: 'Go', testId: `il-btn:${id}.text`}),
                        button({text: 'Go', outlined: true, testId: `il-btn:${id}.outlined`}),
                        button({icon: Icon.gear(), testId: `il-btn:${id}.icon`}),
                        button({icon: Icon.gear(), minimal: true, testId: `il-btn:${id}.minimal`}),
                        picker({
                            value: 'Alpha',
                            options: OPTIONS,
                            styleButtonAsInput: false,
                            testId: `il:${id}.pickerBtn`
                        }),
                        iconPicker({
                            value: 'star',
                            styleButtonAsInput: false,
                            testId: `il:${id}.iconPickerBtn`
                        }),
                        textInput({value: 'Text value', testId: `il:${id}.textInput`})
                    ]
                })
        };
    }),
    ...(
        [
            ['button-compact', {}],
            ['button-compact-font-18', {fontSize: 18}]
        ] as [string, CSSProperties][]
    ).map(([id, style]) => ({
        id,
        note: `size: 'compact' buttons outside a row, parent style ${JSON.stringify(style)}`,
        render: () =>
            frame({...style, display: 'flex', gap: 8, padding: 4}, [
                button({text: 'Go', size: 'compact', testId: `il-btn:${id}.text`}),
                button({icon: Icon.gear(), size: 'compact', testId: `il-btn:${id}.icon`}),
                button({
                    icon: Icon.gear(),
                    size: 'compact',
                    minimal: true,
                    testId: `il-btn:${id}.minimal`
                }),
                button({
                    icon: Icon.gear(),
                    text: 'Go',
                    size: 'compact',
                    testId: `il-btn:${id}.iconText`
                })
            ])
    })),
    // A fill input beside a 30px button in a 120px row: as the direct flex item, in a `flex: 1`
    // div with `minWidth: 0` (the documented fix for apps), and in a plain `flex: 1` div, which
    // overflows like a native input (from the GroupingChooser bug).
    ...(['textInput', 'select'] as const).flatMap(it =>
        (['direct', 'wrappedMinW0', 'wrapped'] as const).map(kind => {
            const id = `flex-row-${kind}`,
                el = input(id, it, kind === 'direct' ? {flex: 1} : {});
            return {
                id: `${id}.${it}`,
                note: `120px hbox: ${it} ${FLEX_ROW_NOTES[kind]}, then a 30px button`,
                render: () =>
                    hbox({
                        width: 120,
                        style: {outline: '1px dashed var(--xh-border-color)'},
                        testId: `il-row:${id}.${it}`,
                        items: [
                            kind === 'direct'
                                ? el
                                : div({
                                      style: {
                                          flex: 1,
                                          minWidth: kind === 'wrapped' ? undefined : 0
                                      },
                                      children: el
                                  }),
                            button({icon: Icon.gear(), testId: `il-rowbtn:${id}.${it}`})
                        ]
                    })
            };
        })
    ),
    // Dock view headers, compact and standard, each in its own container.
    ...(['compact', 'std'] as const).map(kind => ({
        id: `dock-${kind}`,
        note: `DockContainer, ${kind === 'compact' ? 'compactHeaders' : 'standard headers'}, one docked view`,
        render: (m: InputLabHostsModel) =>
            div({
                style: {position: 'relative', height: 160, width: 600},
                children: dockContainer({
                    model: kind === 'compact' ? m.dockCompactModel : m.dockStdModel,
                    compactHeaders: kind === 'compact'
                })
            })
    })),
    // FilterChooser in popover mode, in a compact and a standard toolbar.
    ...(['compact', 'std'] as const).map(kind => ({
        id: `fc-popover-${kind}`,
        note: `FilterChooser popover: true in a ${kind === 'compact' ? 'compact' : 'standard'} toolbar`,
        render: (m: InputLabHostsModel) =>
            toolbar({
                compact: kind === 'compact',
                testId: `il-fc:${kind}`,
                items: [
                    span('Filter'),
                    filterChooser({model: m.fcModel, popover: true, width: 240})
                ]
            })
    })),
    // CodeInput with search, wide and narrow: the search field caps at 225px.
    ...(
        [
            ['code-search-wide', 600],
            ['code-search-narrow', 260]
        ] as [string, number][]
    ).map(([id, width]) => ({
        id,
        note: `codeInput enableSearch, ${width}px`,
        render: () =>
            codeInput({
                value: 'const x = 1;',
                enableSearch: true,
                width,
                height: 100,
                testId: `il:${id}.codeInput`
            })
    })),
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
    @managed @bindable accessor viewManagerModel: ViewManagerModel = null;
    @managed drpModel = new DateRangePickerModel({initialValue: 'ytd'});
    @managed fcModel = new FilterChooserModel({
        fieldSpecs: [
            {field: 'color', values: ['green', 'blue', 'red']},
            {field: 'grade', values: ['A', 'B', 'C', 'D']}
        ]
    });
    @managed dockCompactModel = new DockContainerModel({
        views: [
            {
                id: 'dock-compact',
                title: 'Dock compact',
                width: 300,
                icon: Icon.gear(),
                content: () => div('Docked')
            }
        ]
    });
    @managed dockStdModel = new DockContainerModel({
        views: [
            {
                id: 'dock-std',
                title: 'Dock standard',
                width: 300,
                icon: Icon.gear(),
                content: () => div('Docked')
            }
        ]
    });
    @managed gcModel = new GroupingChooserModel({
        dimensions: [{name: 'city'}, {name: 'winLose', displayName: 'Win/Lose'}, {name: 'active'}],
        initialValue: ['city', 'winLose']
    });

    private forms = new Map<string, FormModel>();

    override destroy() {
        XH.safeDestroy(...this.forms.values());
        super.destroy();
    }

    override async doLoadAsync() {
        if (this.viewManagerModel) return;
        const vm = await ViewManagerModel.createAsync({
            type: 'toolboxInputLabHosts',
            enableSharing: false
        }).catchDefault();
        if (vm) this.viewManagerModel = vm;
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
