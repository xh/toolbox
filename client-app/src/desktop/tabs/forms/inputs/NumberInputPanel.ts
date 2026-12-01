import {form, FormModel} from '@xh/hoist/cmp/form';
import {creates, hoistCmp, managed} from '@xh/hoist/core';
import {numberIs, required} from '@xh/hoist/data';
import {formField} from '@xh/hoist/desktop/cmp/form';
import type {NumberInputProps} from '@xh/hoist/cmp/input';
import {select} from '@xh/hoist/desktop/cmp/input';
import {numberInput, switchInput, textInput} from '@xh/hoist/cmp/input';
import {toolbarSep} from '@xh/hoist/desktop/cmp/toolbar';
import type {NumericPrecision} from '@xh/hoist/format';
import {Icon} from '@xh/hoist/icon';
import {bindable} from '@xh/hoist/mobx';
import {demoFrame, demoGrid, demoPlayground, demoRow, fmtDemoConfig} from '../../../common/Demo';
import {wrapperOption} from '../../../common/Wrapper';
import {inputEntry} from './InputCatalog';
import {InputDemoModel} from './InputDemoModel';
import {inputDemoPage} from './InputDemoPage';

const ENTRY = inputEntry('NumberInput');

export const numberInputPanel = hoistCmp.factory({
    displayName: 'NumberInputPanel',
    model: creates(() => NumberInputPanelModel),

    render({model}) {
        const {ambientProps, formInputProps, rowAmbientProps, ambientSnippetProps, formFieldProps} =
            model;
        return inputDemoPage({
            entry: ENTRY,
            description: [
                'Numeric entry that binds a number, never a string. Formats with thousands',
                'separators, accepts shorthand units (1k, 2.5m), applies a scale factor for',
                'percentages, and steps with the arrow keys.',
                '',
                'Right-aligns by default. Size with `width`; the step buttons come from Blueprint.'
            ],
            links: [
                {
                    url: '$HR/cmp/input/README.md',
                    text: 'Inputs docs',
                    notes: 'Input components guide and shared concepts.'
                },
                {
                    url: '$TB/client-app/src/desktop/tabs/forms/inputs/NumberInputPanel.ts',
                    notes: 'This example.'
                },
                {url: '$HR/desktop/cmp/input/NumberInput.ts', notes: 'Hoist component.'},
                {
                    url: '$HR/cmp/input/HoistInputModel.ts',
                    notes: 'Base class shared by all Hoist inputs.'
                }
            ],
            playgroundOptions: [
                wrapperOption({
                    label: 'Thousands separators',
                    propName: 'NumberInputProps.displayWithCommas',
                    info: "'always' also shows them while typing.",
                    control: select({
                        bind: 'pgCommas',
                        enableFilter: false,
                        width: 120,
                        options: ['none', 'whenBlurred', 'always']
                    })
                }),
                wrapperOption({
                    label: 'Shorthand units',
                    propName: 'NumberInputProps.enableShorthandUnits',
                    info: 'Type 2k or 1.5m.',
                    control: switchInput({bind: 'pgShorthand'})
                }),
                wrapperOption({
                    label: 'Precision',
                    propName: 'NumberInputProps.precision',
                    control: numberInput({bind: 'pgPrecision', min: 0, max: 4, width: 70})
                }),
                wrapperOption({
                    label: 'Value label',
                    propName: 'NumberInputProps.valueLabel',
                    control: textInput({
                        bind: 'pgValueLabel',
                        placeholder: 'e.g. %',
                        width: 80,
                        commitOnChange: true
                    })
                })
            ],
            playground: demoPlayground({
                config: fmtDemoConfig<NumberInputProps>('numberInput', {
                    bind: 'value',
                    displayWithCommas: model.pgCommas === 'none' ? undefined : model.pgCommas,
                    enableShorthandUnits: model.pgShorthand || undefined,
                    precision: model.pgPrecision !== 4 ? model.pgPrecision : undefined,
                    valueLabel: model.pgValueLabel || undefined,
                    ...ambientSnippetProps,
                    width: '100%'
                }),
                value: model.playground,
                children: numberInput({
                    bind: 'playground',
                    ...ambientProps,
                    displayWithCommas: model.pgCommas === 'none' ? false : model.pgCommas,
                    enableShorthandUnits: model.pgShorthand,
                    precision: model.pgPrecision as NumericPrecision,
                    valueLabel: model.pgValueLabel || null,
                    width: '100%'
                })
            }),
            variants: [
                demoRow({
                    label: 'Step sizes',
                    info: 'stepSize: 1000, majorStepSize: 100000, minorStepSize: 100',
                    children: numberInput({
                        bind: 'stepSizes',
                        ...ambientProps,
                        stepSize: 1000,
                        majorStepSize: 100000,
                        minorStepSize: 100,
                        width: '100%'
                    })
                }),
                demoRow({
                    label: 'Scale factor',
                    info: "scaleFactor: 100, valueLabel: '%'",
                    children: numberInput({
                        bind: 'percent',
                        ...ambientProps,
                        scaleFactor: 100,
                        valueLabel: '%',
                        width: '100%'
                    })
                }),
                demoRow({
                    label: 'Left icon',
                    info: 'leftIcon: Icon.dollarSign(), displayWithCommas',
                    children: numberInput({
                        bind: 'dollarAmount',
                        ...ambientProps,
                        leftIcon: Icon.dollarSign(),
                        displayWithCommas: true,
                        width: '100%'
                    })
                }),
                demoRow({
                    label: 'Min and max',
                    info: 'min: 0, max: 100',
                    children: numberInput({
                        bind: 'bounded',
                        ...ambientProps,
                        min: 0,
                        max: 100,
                        width: '100%'
                    })
                }),
                demoRow({
                    label: 'Disabled',
                    info: 'disabled: true, displayWithCommas',
                    children: numberInput({
                        bind: 'disabledAmount',
                        ...ambientProps,
                        disabled: true,
                        displayWithCommas: true,
                        width: '100%'
                    })
                }),
                demoRow({
                    label: 'Invalid',
                    info: 'Bound to a failing FormField rule',
                    children: form({
                        model: model.formModel,
                        children: formField({
                            field: 'invalidAmount',
                            label: null,
                            minimal: true,
                            ...formFieldProps,
                            children: numberInput()
                        })
                    })
                })
            ],
            toolbarItems: () => [
                numberInput({bind: 'tbarQty', ...rowAmbientProps, placeholder: '####', width: 100}),
                toolbarSep(),
                numberInput({
                    bind: 'tbarAmount',
                    ...rowAmbientProps,
                    displayWithCommas: true,
                    enableShorthandUnits: true,
                    placeholder: 'Amount',
                    width: 140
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
                                field: 'quantity',
                                ...formFieldProps,
                                children: numberInput({...formInputProps, displayWithCommas: true})
                            })
                        })
                    }),
                    demoFrame({
                        info: 'Inline label, validation message below the field',
                        children: form({
                            model: model.formModel,
                            children: formField({
                                field: 'amount',
                                inline: true,
                                ...formFieldProps,
                                children: numberInput(formInputProps)
                            })
                        })
                    })
                ]
            })
        });
    }
});

const SEEDS = {
    playground: 2_000_000,
    stepSizes: 5000,
    percent: 0.33,
    dollarAmount: 1_250_000,
    bounded: 50,
    disabledAmount: 2_000_000,
    tbarQty: null,
    tbarAmount: null
};

class NumberInputPanelModel extends InputDemoModel {
    // Playground props
    @bindable accessor pgCommas: 'none' | 'whenBlurred' | 'always' = 'whenBlurred';
    @bindable accessor pgShorthand = true;
    @bindable accessor pgPrecision = 0;
    @bindable accessor pgValueLabel = '';

    // Inputs
    @bindable accessor playground: number = SEEDS.playground;
    @bindable accessor stepSizes: number = SEEDS.stepSizes;
    @bindable accessor percent: number = SEEDS.percent;
    @bindable accessor dollarAmount: number = SEEDS.dollarAmount;
    @bindable accessor bounded: number = SEEDS.bounded;
    @bindable accessor disabledAmount: number = SEEDS.disabledAmount;
    @bindable accessor tbarQty: number = SEEDS.tbarQty;
    @bindable accessor tbarAmount: number = SEEDS.tbarAmount;

    @managed
    override formModel = new FormModel({
        fields: [
            {
                name: 'quantity',
                displayName: 'Quantity',
                initialValue: 2_000_000,
                rules: [required]
            },
            {
                name: 'amount',
                displayName: 'Amount',
                initialValue: -5,
                rules: [numberIs({min: 0})]
            },
            {name: 'invalidAmount', initialValue: 150, rules: [numberIs({min: 0, max: 100})]}
        ]
    });

    get inputSeeds() {
        return SEEDS;
    }

    constructor() {
        super({supportsSize: true});
        // Show the failing rules on load - FormField displays messages only after validation runs.
        this.formModel.validateAsync();
    }
}
