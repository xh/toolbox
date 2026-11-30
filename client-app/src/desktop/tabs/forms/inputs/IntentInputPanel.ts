import {form, FormModel} from '@xh/hoist/cmp/form';
import type {Intent} from '@xh/hoist/core';
import {creates, hoistCmp, managed} from '@xh/hoist/core';
import {required} from '@xh/hoist/data';
import {formField} from '@xh/hoist/desktop/cmp/form';
import type {IntentInputProps} from '@xh/hoist/desktop/cmp/input';
import {intentInput} from '@xh/hoist/desktop/cmp/input';
import {switchInput} from '@xh/hoist/cmp/input';
import {toolbarSep} from '@xh/hoist/desktop/cmp/toolbar';
import {bindable} from '@xh/hoist/mobx';
import {demoFrame, demoGrid, demoPlayground, demoRow, fmtDemoConfig} from '../../../common/Demo';
import {wrapperOption} from '../../../common/Wrapper';
import {inputEntry} from './InputCatalog';
import {InputDemoModel} from './InputDemoModel';
import {inputDemoPage} from './InputDemoPage';

const ENTRY = inputEntry('IntentInput');

export const intentInputPanel = hoistCmp.factory({
    displayName: 'IntentInputPanel',
    model: creates(() => IntentInputPanelModel),

    render({model}) {
        const {ambientProps, ambientSnippetProps} = model;
        return inputDemoPage({
            entry: ENTRY,
            description: [
                'A swatch picker for Hoist intents - the value is an `Intent` string. Swatches',
                'carry their intent name as a tooltip and accessible label; `showNames` prints',
                'them too.',
                '',
                'Use `intents` to offer a subset and `enableClear` to allow a null value.'
            ],
            links: [
                {
                    url: '$HR/cmp/input/README.md',
                    text: 'Inputs docs',
                    notes: 'Input components guide and shared concepts.'
                },
                {
                    url: '$TB/client-app/src/desktop/tabs/forms/inputs/IntentInputPanel.ts',
                    notes: 'This example.'
                },
                {url: '$HR/desktop/cmp/input/IntentInput.ts', notes: 'Hoist component.'},
                {url: '$HR/core/types/Types.ts', notes: 'The `Intent` type.'},
                {
                    url: '$HR/cmp/input/HoistInputModel.ts',
                    notes: 'Base class shared by all Hoist inputs.'
                }
            ],
            playgroundOptions: [
                wrapperOption({
                    label: 'Show names',
                    propName: 'IntentInputProps.showNames',
                    control: switchInput({bind: 'pgShowNames'})
                }),
                wrapperOption({
                    label: 'Clear swatch',
                    propName: 'IntentInputProps.enableClear',
                    info: 'Adds an outlined swatch for null.',
                    control: switchInput({bind: 'pgEnableClear'})
                })
            ],
            playground: demoPlayground({
                config: fmtDemoConfig<IntentInputProps>('intentInput', {
                    bind: 'value',
                    showNames: model.pgShowNames || undefined,
                    enableClear: model.pgEnableClear || undefined,
                    ...ambientSnippetProps
                }),
                value: model.playground,
                children: intentInput({
                    bind: 'playground',
                    ...ambientProps,
                    showNames: model.pgShowNames,
                    enableClear: model.pgEnableClear
                })
            }),
            variants: [
                demoRow({
                    label: 'Swatches only',
                    info: 'The default',
                    children: intentInput({bind: 'plain', ...ambientProps})
                }),
                demoRow({
                    label: 'Named',
                    info: 'showNames: true',
                    children: intentInput({
                        bind: 'named',
                        ...ambientProps,
                        showNames: true
                    })
                }),
                demoRow({
                    label: 'Subset',
                    info: "intents: ['primary', 'danger']",
                    children: intentInput({
                        bind: 'subset',
                        ...ambientProps,
                        intents: ['primary', 'danger']
                    })
                }),
                demoRow({
                    label: 'Disabled',
                    info: 'disabled: true, showNames: true',
                    children: intentInput({
                        bind: 'disabledIntent',
                        ...ambientProps,
                        disabled: true,
                        showNames: true
                    })
                }),
                demoRow({
                    label: 'Invalid',
                    info: 'Bound to a failing FormField rule',
                    children: form({
                        model: model.formModel,
                        children: formField({
                            field: 'invalidIntent',
                            label: null,
                            minimal: true,
                            children: intentInput({enableClear: true})
                        })
                    })
                })
            ],
            toolbarItems: compact => [
                intentInput({bind: 'tbarIntent', ...ambientProps, compact}),
                toolbarSep(),
                intentInput({
                    bind: 'tbarNamedIntent',
                    ...ambientProps,
                    compact,
                    showNames: true
                })
            ],
            form: demoGrid({
                columns: 2,
                children: [
                    demoFrame({
                        info: 'FormField, label above, required rule satisfied',
                        children: form({
                            model: model.formModel,
                            children: formField({field: 'intent', children: intentInput()})
                        })
                    }),
                    demoFrame({
                        info: 'Inline label, validation message below the field',
                        children: form({
                            model: model.formModel,
                            children: formField({
                                field: 'badgeIntent',
                                inline: true,
                                children: intentInput({enableClear: true})
                            })
                        })
                    })
                ]
            })
        });
    }
});

const SEEDS: Record<string, Intent> = {
    playground: 'primary',
    plain: 'success',
    named: 'warning',
    subset: 'danger',
    disabledIntent: 'primary',
    tbarIntent: null,
    tbarNamedIntent: null
};

class IntentInputPanelModel extends InputDemoModel {
    // Playground props
    @bindable accessor pgShowNames = false;
    @bindable accessor pgEnableClear = false;

    // Inputs
    @bindable accessor playground: Intent = SEEDS.playground;
    @bindable accessor plain: Intent = SEEDS.plain;
    @bindable accessor named: Intent = SEEDS.named;
    @bindable accessor subset: Intent = SEEDS.subset;
    @bindable accessor disabledIntent: Intent = SEEDS.disabledIntent;
    @bindable accessor tbarIntent: Intent = SEEDS.tbarIntent;
    @bindable accessor tbarNamedIntent: Intent = SEEDS.tbarNamedIntent;

    @managed
    override formModel = new FormModel({
        fields: [
            {name: 'intent', displayName: 'Intent', initialValue: 'primary', rules: [required]},
            {
                name: 'badgeIntent',
                displayName: 'Badge intent',
                initialValue: null,
                rules: [required]
            },
            {name: 'invalidIntent', initialValue: null, rules: [required]}
        ]
    });

    get inputSeeds() {
        return SEEDS;
    }

    constructor() {
        super({supportsCompact: true, commitOnChangeDefault: null});
        // Show the failing rules on load - FormField displays messages only after validation runs.
        this.formModel.validateAsync();
    }
}
