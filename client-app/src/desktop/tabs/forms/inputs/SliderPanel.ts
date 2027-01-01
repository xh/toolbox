import {form, FormModel} from '@xh/hoist/cmp/form';
import type {Intent} from '@xh/hoist/core';
import {creates, hoistCmp, managed} from '@xh/hoist/core';
import {formField} from '@xh/hoist/desktop/cmp/form';
import type {SliderProps} from '@xh/hoist/desktop/cmp/input';
import {intentInput, slider} from '@xh/hoist/desktop/cmp/input';
import {numberInput, switchInput} from '@xh/hoist/cmp/input';
import {toolbarSep} from '@xh/hoist/desktop/cmp/toolbar';
import {fmtThousands} from '@xh/hoist/format';
import {bindable, bindableRef} from '@xh/hoist/mobx';
import {demoFrame, demoGrid, demoPlayground, demoRow, fmtDemoConfig} from '../../../common/Demo';
import {wrapperOption} from '../../../common/Wrapper';
import {inputEntry} from './InputCatalog';
import {InputDemoModel} from './InputDemoModel';
import {inputDemoPage} from './InputDemoPage';

const ENTRY = inputEntry('Slider');

/**
 * Seeds for the two step rail fields, and the fallback when one is cleared. A NumberInput commits
 * null on an emptied field, and Slider throws if `labelStepSize` or `stepSize` is not above zero,
 * which would tear down the whole section.
 */
const DEFAULT_LABEL_STEP = 25,
    DEFAULT_STEP = 1;

export const sliderPanel = hoistCmp.factory({
    displayName: 'SliderPanel',
    model: creates(() => SliderPanelModel),

    render({model}) {
        const {ambientProps, ambientSnippetProps} = model,
            // Resolved once, so the snippet cannot show a step the instance is not using.
            labelStepSize = model.pgLabelStep ?? DEFAULT_LABEL_STEP,
            stepSize = model.pgStep ?? DEFAULT_STEP;
        return inputDemoPage({
            entry: ENTRY,
            description: [
                'A slider for one number, or for a `[min, max]` range when bound to a two-element',
                'array. Tick labels come from `labelStepSize` and can be formatted with',
                '`labelRenderer`.',
                '',
                'Give it a `width`; it does not measure its container.'
            ],
            links: [
                {
                    url: '$HR/cmp/input/README.md',
                    text: 'Inputs docs',
                    notes: 'Input components guide and shared concepts.'
                },
                {
                    url: '$TB/client-app/src/desktop/tabs/forms/inputs/SliderPanel.ts',
                    notes: 'This example.'
                },
                {url: '$HR/desktop/cmp/input/Slider.ts', notes: 'Hoist component.'},
                {
                    url: '$HR/cmp/input/HoistInputModel.ts',
                    notes: 'Base class shared by all Hoist inputs.'
                }
            ],
            playgroundOptions: [
                wrapperOption({
                    label: 'Label step',
                    propName: 'SliderProps.labelStepSize',
                    control: numberInput({
                        bind: 'pgLabelStep',
                        min: 5,
                        max: 50,
                        stepSize: 5,
                        width: 70
                    })
                }),
                wrapperOption({
                    label: 'Step size',
                    propName: 'SliderProps.stepSize',
                    control: numberInput({bind: 'pgStep', min: 1, max: 25, width: 70})
                }),
                wrapperOption({
                    label: 'Track fill',
                    propName: 'SliderProps.showTrackFill',
                    control: switchInput({bind: 'pgTrackFill'})
                }),
                wrapperOption({
                    label: 'Intent',
                    propName: 'SliderProps.intent',
                    control: intentInput({bind: 'pgIntent'})
                }),
                wrapperOption({
                    label: 'Vertical',
                    propName: 'SliderProps.vertical',
                    control: switchInput({bind: 'pgVertical'})
                })
            ],
            playground: demoPlayground({
                config: fmtDemoConfig<SliderProps>('slider', {
                    bind: 'value',
                    min: 0,
                    max: 100,
                    labelStepSize,
                    stepSize,
                    showTrackFill: model.pgTrackFill ? undefined : false,
                    intent: model.pgIntent === 'primary' ? undefined : model.pgIntent,
                    vertical: model.pgVertical || undefined,
                    width: model.pgVertical ? undefined : '100%',
                    height: model.pgVertical ? 160 : undefined,
                    ...ambientSnippetProps
                }),
                value: model.playground,
                children: slider({
                    bind: 'playground',
                    ...ambientProps,
                    min: 0,
                    max: 100,
                    labelStepSize,
                    stepSize,
                    showTrackFill: model.pgTrackFill,
                    intent: model.pgIntent,
                    vertical: model.pgVertical,
                    width: model.pgVertical ? undefined : '100%',
                    height: model.pgVertical ? 160 : null
                })
            }),
            variants: [
                demoRow({
                    label: 'Range',
                    info: 'Two-element value, labelRenderer with $ and thousands',
                    children: slider({
                        bind: 'range',
                        ...ambientProps,
                        min: 50000,
                        max: 150000,
                        labelStepSize: 50000,
                        stepSize: 1000,
                        labelRenderer: v =>
                            '$' +
                            fmtThousands(v, {
                                label: true,
                                precision: 0,
                                labelCls: null,
                                asHtml: true
                            }),
                        width: '100%'
                    })
                }),
                demoRow({
                    label: 'No labels',
                    info: 'labelRenderer: false',
                    children: slider({
                        bind: 'noLabels',
                        ...ambientProps,
                        min: 0,
                        max: 100,
                        labelRenderer: false,
                        width: '100%'
                    })
                }),
                demoRow({
                    label: 'Fine steps',
                    info: 'Temperatures above and below zero, stepSize: 0.1',
                    children: slider({
                        bind: 'fineSteps',
                        ...ambientProps,
                        min: -10,
                        max: 10,
                        stepSize: 0.1,
                        labelStepSize: 5,
                        labelRenderer: v => `${v}°`,
                        width: '100%'
                    })
                }),
                demoRow({
                    label: 'Disabled',
                    info: 'disabled: true',
                    children: slider({
                        bind: 'disabledSlider',
                        ...ambientProps,
                        disabled: true,
                        min: 0,
                        max: 100,
                        labelStepSize: 25,
                        width: '100%'
                    })
                })
            ],
            toolbarItems: () => [
                slider({
                    bind: 'tbarLabeled',
                    ...ambientProps,
                    min: 0,
                    max: 100,
                    labelStepSize: 50,
                    width: 160
                }),
                toolbarSep(),
                slider({
                    bind: 'tbarUnlabeled',
                    ...ambientProps,
                    min: 0,
                    max: 100,
                    labelRenderer: false,
                    width: 160
                }),
                numberInput({bind: 'tbarUnlabeled', ...ambientProps, min: 0, max: 100, width: 60})
            ],
            form: demoGrid({
                columns: 2,
                children: [
                    demoFrame({
                        info: 'FormField, label above',
                        children: form({
                            model: model.formModel,
                            children: formField({
                                field: 'confidence',
                                children: slider({
                                    min: 0,
                                    max: 100,
                                    labelStepSize: 25,
                                    width: '100%'
                                })
                            })
                        })
                    }),
                    demoFrame({
                        info: 'Inline label, validation message below the field',
                        children: form({
                            model: model.formModel,
                            children: formField({
                                field: 'allocation',
                                inline: true,
                                children: slider({
                                    min: 0,
                                    max: 100,
                                    labelStepSize: 25,
                                    width: '100%'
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
    playground: 45,
    range: [62000, 134000],
    noLabels: 30,
    fineSteps: -3.5,
    disabledSlider: 70,
    tbarLabeled: 40,
    tbarUnlabeled: 60
};

class SliderPanelModel extends InputDemoModel {
    // Playground props
    @bindable accessor pgLabelStep = DEFAULT_LABEL_STEP;
    @bindable accessor pgStep = DEFAULT_STEP;
    @bindable accessor pgTrackFill = true;
    @bindable accessor pgIntent: Intent = 'primary';
    @bindable accessor pgVertical = false;

    // Inputs
    @bindable accessor playground: number = SEEDS.playground;
    @bindableRef accessor range: number[] = SEEDS.range;
    @bindable accessor noLabels: number = SEEDS.noLabels;
    @bindable accessor fineSteps: number = SEEDS.fineSteps;
    @bindable accessor disabledSlider: number = SEEDS.disabledSlider;
    @bindable accessor tbarLabeled: number = SEEDS.tbarLabeled;
    @bindable accessor tbarUnlabeled: number = SEEDS.tbarUnlabeled;

    @managed
    override formModel = new FormModel({
        fields: [
            {
                name: 'confidence',
                displayName: 'Confidence',
                initialValue: 80
            },
            {
                name: 'allocation',
                displayName: 'Allocation',
                initialValue: 90,
                rules: [({value}) => (value > 80 ? 'Must not exceed 80.' : null)]
            }
        ]
    });

    get inputSeeds() {
        return SEEDS;
    }

    constructor() {
        super({commitOnChangeDefault: null});
        // Show the failing rule on load - FormField displays messages only after validation runs.
        this.formModel.validateAsync();
    }
}
