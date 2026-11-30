import {badge} from '@xh/hoist/cmp/badge';
import {form, FormModel} from '@xh/hoist/cmp/form';
import {div, hbox, span, vbox} from '@xh/hoist/cmp/layout';
import type {Intent} from '@xh/hoist/core';
import {creates, hoistCmp, managed} from '@xh/hoist/core';
import {required} from '@xh/hoist/data';
import {formField} from '@xh/hoist/desktop/cmp/form';
import type {PickerProps} from '@xh/hoist/desktop/cmp/input';
import {intentInput, picker, segmentedControl} from '@xh/hoist/desktop/cmp/input';
import {switchInput} from '@xh/hoist/cmp/input';
import {toolbarSep} from '@xh/hoist/desktop/cmp/toolbar';
import {Icon} from '@xh/hoist/icon';
import {bindable, bindableRef} from '@xh/hoist/mobx';
import {usStates} from '../../../../core/data/USStates';
import {
    demoFrame,
    demoGrid,
    demoPlayground,
    demoRow,
    fmtDemoConfig,
    raw
} from '../../../common/Demo';
import {wrapperOption} from '../../../common/Wrapper';
import {inputEntry} from './InputCatalog';
import {InputDemoModel} from './InputDemoModel';
import {inputDemoPage} from './InputDemoPage';
import './PickerPanel.scss';

const ENTRY = inputEntry('Picker');

const LARGE_OPTIONS = Array.from({length: 500}, (_, i) => `Item ${i + 1}`);

const STATUS_OPTIONS = [
    {
        label: 'Active',
        value: 'active',
        color: 'var(--xh-intent-success)',
        description: 'Visible to all users'
    },
    {
        label: 'Pending',
        value: 'pending',
        color: 'var(--xh-intent-warning)',
        description: 'Awaiting review'
    },
    {
        label: 'Inactive',
        value: 'inactive',
        color: 'var(--xh-intent-danger)',
        description: 'Hidden from searches'
    },
    {
        label: 'Archived',
        value: 'archived',
        color: 'var(--xh-text-color-muted)',
        description: 'Read-only, retained for audit'
    }
];

const statusDot = (color: string) =>
    div({
        style: {
            width: 8,
            height: 8,
            borderRadius: '50%',
            backgroundColor: color,
            marginRight: 8,
            flexShrink: 0
        }
    });

export const pickerPanel = hoistCmp.factory({
    displayName: 'PickerPanel',
    model: creates(() => PickerPanelModel),

    render({model}) {
        const {ambientProps, ambientSnippetProps} = model;
        return inputDemoPage({
            entry: ENTRY,
            description: [
                '`Picker` presents its options in a popover dropdown triggered by a compact',
                'button showing the current value or a summary. Supports single and',
                'multi-select modes.',
                '',
                'Designed for space-constrained areas such as toolbars, where a traditional',
                '`Select` component - especially in multi-select "tag picker" mode - is too',
                'wide. In multi-mode, displays a compact summary (e.g. "3 selected") rather',
                'than listing all selected values inline.'
            ],
            links: [
                {
                    url: '$HR/cmp/input/README.md',
                    text: 'Inputs docs',
                    notes: 'Input components guide and shared concepts.'
                },
                {
                    url: '$TB/client-app/src/desktop/tabs/forms/inputs/PickerPanel.ts',
                    notes: 'This example.'
                },
                {url: '$HR/desktop/cmp/input/Picker.ts', notes: 'Hoist Picker component.'},
                {
                    url: '$HR/cmp/input/HoistInputModel.ts',
                    notes: 'Base class shared by all Hoist inputs.'
                }
            ],
            playgroundOptions: [
                wrapperOption({
                    label: 'Multi-select',
                    propName: 'PickerProps.enableMulti',
                    control: switchInput({bind: 'pgMulti'})
                }),
                wrapperOption({
                    label: 'Clear',
                    propName: 'PickerProps.enableClear',
                    control: switchInput({bind: 'pgEnableClear'})
                }),
                wrapperOption({
                    label: 'Select all',
                    propName: 'PickerProps.enableSelectAll',
                    info: 'Multi only.',
                    control: switchInput({bind: 'pgSelectAll'})
                }),
                wrapperOption({
                    label: 'Button style',
                    propName: 'PickerProps.multiSelectButtonStyle',
                    control: segmentedControl({
                        bind: 'pgButtonStyle',
                        fill: false,
                        compact: true,
                        options: ['summary', 'values']
                    })
                }),
                wrapperOption({
                    label: 'Show count',
                    propName: 'PickerProps.multiSelectShowCount',
                    info: 'With the values style.',
                    control: switchInput({bind: 'pgShowCount'})
                }),
                wrapperOption({
                    label: 'Intent',
                    propName: 'PickerProps.buttonProps.intent',
                    control: intentInput({bind: 'pgIntent', enableClear: true})
                })
            ],
            playground: demoPlayground({
                config: fmtDemoConfig<PickerProps>('picker', {
                    bind: 'value',
                    options: raw('usStates'),
                    enableMulti: model.pgMulti || undefined,
                    enableClear: model.pgEnableClear || undefined,
                    enableSelectAll: model.pgSelectAll || undefined,
                    multiSelectButtonStyle:
                        model.pgButtonStyle === 'summary' ? undefined : model.pgButtonStyle,
                    multiSelectShowCount: model.pgShowCount || undefined,
                    displayNoun: 'state',
                    buttonProps: raw(
                        model.pgIntent
                            ? `{icon: Icon.globe(), intent: '${model.pgIntent}'}`
                            : '{icon: Icon.globe()}'
                    ),
                    width: 240,
                    ...ambientSnippetProps
                }),
                value: model.playground,
                children: picker({
                    bind: 'playground',
                    ...ambientProps,
                    options: usStates,
                    enableMulti: model.pgMulti,
                    enableClear: model.pgEnableClear,
                    enableSelectAll: model.pgSelectAll,
                    multiSelectButtonStyle: model.pgButtonStyle,
                    multiSelectShowCount: model.pgShowCount,
                    displayNoun: 'state',
                    buttonProps: {icon: Icon.globe(), intent: model.pgIntent},
                    width: 240
                })
            }),
            variants: [
                demoRow({
                    label: 'Disabled',
                    info: 'disabled: true',
                    children: picker({
                        bind: 'singleState',
                        ...ambientProps,
                        disabled: true,
                        options: usStates,
                        placeholder: 'Disabled...',
                        width: 200
                    })
                }),
                demoRow({
                    label: 'Minimal popover',
                    info: 'popoverMinimal: true - no arrow or border',
                    children: picker({
                        bind: 'minimalPopoverState',
                        ...ambientProps,
                        options: usStates,
                        popoverMinimal: true,
                        placeholder: 'Minimal...',
                        width: 200
                    })
                }),
                demoRow({
                    label: 'Custom fields',
                    info: 'labelField + valueField on plain objects',
                    children: picker({
                        bind: 'restaurant',
                        ...ambientProps,
                        options: [
                            {name: 'Osteria Francescana', city: 'Italy'},
                            {name: 'El Celler de Can Roca', city: 'Spain'},
                            {name: 'Mirazur', city: 'France'},
                            {name: 'Eleven Madison Park', city: 'NYC'},
                            {name: 'Gaggan', city: 'Thailand'},
                            {name: 'Central', city: 'Peru'}
                        ],
                        labelField: 'name',
                        valueField: 'name',
                        placeholder: 'Pick a restaurant...',
                        width: 240
                    })
                }),
                demoRow({
                    label: 'Badge count',
                    info: 'buttonTextRenderer with Hoist Badge',
                    children: picker({
                        bind: 'badgeStates',
                        ...ambientProps,
                        options: usStates,
                        enableMulti: true,
                        enableClear: true,
                        buttonProps: {icon: Icon.filter()},
                        width: 180,
                        placeholder: 'Filters...',
                        buttonTextRenderer: selected => {
                            if (!selected.length) return 'Filters...';
                            return hbox({
                                alignItems: 'center',
                                children: [
                                    span('Filters'),
                                    badge({
                                        compact: true,
                                        intent: 'primary',
                                        className: 'tb-picker-panel__badge',
                                        children: selected.length
                                    })
                                ]
                            });
                        }
                    })
                }),
                demoRow({
                    label: 'Custom renderers',
                    info: 'optionRenderer with two-line rows',
                    children: picker({
                        bind: 'statusOption',
                        ...ambientProps,
                        options: STATUS_OPTIONS,
                        placeholder: 'Status...',
                        enableFilter: false,
                        width: 200,
                        buttonTextRenderer: selected => {
                            if (!selected.length) return 'Status...';
                            const opt = selected[0] as any;
                            return hbox({
                                alignItems: 'center',
                                children: [statusDot(opt.color), span(opt.label)]
                            });
                        },
                        optionRenderer: (opt, isSelected) =>
                            hbox({
                                alignItems: 'center',
                                flex: 1,
                                children: [
                                    statusDot((opt as any).color),
                                    vbox({
                                        flex: 1,
                                        children: [
                                            span(opt.label),
                                            span({
                                                className: 'xh-text-color-muted xh-font-size-small',
                                                children: (opt as any).description
                                            })
                                        ]
                                    }),
                                    isSelected ? Icon.check({className: 'xh-intent-primary'}) : null
                                ]
                            })
                    })
                }),
                demoRow({
                    label: 'Popover width + stripes',
                    info: 'popoverWidth, stripeRows, rowBorders',
                    children: picker({
                        bind: 'wideState',
                        ...ambientProps,
                        options: usStates,
                        enableMulti: true,
                        enableClear: true,
                        stripeRows: true,
                        rowBorders: true,
                        popoverWidth: 300,
                        maxMenuHeight: 200,
                        placeholder: 'Wide popover...',
                        width: 200
                    })
                }),
                demoRow({
                    label: 'Button trigger',
                    info: 'styleButtonAsInput: false - an outlined button instead of input styling',
                    children: picker({
                        bind: 'buttonTrigger',
                        ...ambientProps,
                        options: usStates,
                        styleButtonAsInput: false,
                        placeholder: 'Select...',
                        width: 200
                    })
                }),
                demoRow({
                    label: 'Large list (virtual)',
                    info: '500 options - virtualized via react-window',
                    children: picker({
                        bind: 'largeListValues',
                        ...ambientProps,
                        options: LARGE_OPTIONS,
                        enableMulti: true,
                        enableClear: true,
                        enableSelectAll: true,
                        displayNoun: 'item',
                        stripeRows: true,
                        width: 200
                    })
                }),
                demoRow({
                    label: 'Primary',
                    info: 'intent: primary',
                    children: picker({
                        bind: 'intentPrimary',
                        ...ambientProps,
                        options: usStates,
                        buttonProps: {icon: Icon.globe(), intent: 'primary'},
                        placeholder: 'Region...',
                        width: 180
                    })
                }),
                demoRow({
                    label: 'Success',
                    info: 'intent: success',
                    children: picker({
                        bind: 'intentSuccess',
                        ...ambientProps,
                        options: usStates,
                        buttonProps: {icon: Icon.checkCircle(), intent: 'success'},
                        placeholder: 'Approved...',
                        width: 180
                    })
                }),
                demoRow({
                    label: 'Warning',
                    info: 'intent: warning',
                    children: picker({
                        bind: 'intentWarning',
                        ...ambientProps,
                        options: usStates,
                        buttonProps: {icon: Icon.warning(), intent: 'warning'},
                        placeholder: 'Review...',
                        width: 180
                    })
                }),
                demoRow({
                    label: 'Danger',
                    info: 'intent: danger',
                    children: picker({
                        bind: 'intentDanger',
                        ...ambientProps,
                        options: usStates,
                        buttonProps: {icon: Icon.skull(), intent: 'danger'},
                        placeholder: 'Critical...',
                        width: 180
                    })
                })
            ],
            toolbarItems: compact => [
                picker({
                    bind: 'toolbarStates',
                    ...ambientProps,
                    ...toolbarSize(compact),
                    options: usStates,
                    enableMulti: true,
                    enableClear: true,
                    enableSelectAll: true,
                    displayNoun: 'state',
                    buttonProps: {icon: Icon.globe()},
                    width: 200
                }),
                toolbarSep(),
                picker({
                    bind: 'toolbarPriority',
                    ...ambientProps,
                    ...toolbarSize(compact),
                    options: ['Critical', 'High', 'Medium', 'Low'],
                    placeholder: 'Priority...',
                    buttonProps: {icon: Icon.flag()}
                })
            ],
            form: demoGrid({
                columns: 2,
                children: [
                    demoFrame({
                        info: 'FormField, label above, required rule satisfied',
                        children: form({
                            model: model.formModel,
                            children: formField({
                                field: 'state',
                                children: picker({options: usStates})
                            })
                        })
                    }),
                    demoFrame({
                        info: 'Inline label, validation message below the field',
                        children: form({
                            model: model.formModel,
                            children: formField({
                                field: 'states',
                                inline: true,
                                children: picker({
                                    options: usStates,
                                    enableMulti: true,
                                    displayNoun: 'state'
                                })
                            })
                        })
                    })
                ]
            })
        });
    }
});

const SEEDS = {
    playground: [],
    singleState: null,
    minimalPopoverState: null,
    restaurant: null,
    badgeStates: [],
    statusOption: null,
    wideState: [],
    buttonTrigger: null,
    largeListValues: [],
    intentPrimary: null,
    intentSuccess: null,
    intentWarning: null,
    intentDanger: null,
    toolbarStates: [],
    toolbarPriority: null
};

class PickerPanelModel extends InputDemoModel {
    // Playground props
    @bindable accessor pgMulti = true;
    @bindable accessor pgEnableClear = true;
    @bindable accessor pgSelectAll = true;
    @bindable accessor pgButtonStyle: 'summary' | 'values' = 'summary';
    @bindable accessor pgShowCount = false;
    @bindable accessor pgIntent: Intent = null;

    // Inputs
    @bindableRef accessor playground: string | string[] = SEEDS.playground;
    @bindable accessor singleState: string = SEEDS.singleState;
    @bindable accessor minimalPopoverState: string = SEEDS.minimalPopoverState;
    @bindable accessor restaurant: string = SEEDS.restaurant;
    @bindableRef accessor badgeStates: string[] = SEEDS.badgeStates;
    @bindable accessor statusOption: string = SEEDS.statusOption;
    @bindableRef accessor wideState: string[] = SEEDS.wideState;
    @bindable accessor buttonTrigger: string = SEEDS.buttonTrigger;
    @bindableRef accessor largeListValues: string[] = SEEDS.largeListValues;
    @bindable accessor intentPrimary: string = SEEDS.intentPrimary;
    @bindable accessor intentSuccess: string = SEEDS.intentSuccess;
    @bindable accessor intentWarning: string = SEEDS.intentWarning;
    @bindable accessor intentDanger: string = SEEDS.intentDanger;
    @bindableRef accessor toolbarStates: string[] = SEEDS.toolbarStates;
    @bindable accessor toolbarPriority: string = SEEDS.toolbarPriority;

    @managed
    override formModel = new FormModel({
        fields: [
            {name: 'state', displayName: 'State', initialValue: 'CA', rules: [required]},
            {name: 'states', displayName: 'States', initialValue: [], rules: [required]}
        ]
    });

    get inputSeeds() {
        return SEEDS;
    }

    constructor() {
        super({supportsSize: true, commitOnChangeDefault: null});
        // Multi and single modes hold different value shapes - reset the value when it flips.
        this.addReaction({
            track: () => this.pgMulti,
            run: multi => (this.playground = multi ? [] : null)
        });
        // Show the failing rules on load - FormField displays messages only after validation runs.
        this.formModel.validateAsync();
    }

    override resetInputs() {
        super.resetInputs();
        this.playground = this.pgMulti ? [] : null;
    }
}

/**
 * `size: 'compact'` for the compact demo toolbar - `size` replaces Picker's `compact` prop.
 * TODO: pass `size` directly once Toolbox takes the @xh/hoist snapshot with Picker `size`.
 */
function toolbarSize(compact: boolean): object {
    return compact ? {size: 'compact'} : {};
}
