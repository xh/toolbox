import {chip} from '@xh/hoist/cmp/chip';
import {form, FormModel} from '@xh/hoist/cmp/form';
import {switchInput} from '@xh/hoist/cmp/input';
import {hbox, span} from '@xh/hoist/cmp/layout';
import type {HoistProps, ColorName} from '@xh/hoist/core';
import {creates, hoistCmp, Colors, managed} from '@xh/hoist/core';
import {required} from '@xh/hoist/data';
import {formField} from '@xh/hoist/desktop/cmp/form';
import type {ColorInputProps} from '@xh/hoist/desktop/cmp/input';
import {colorInput} from '@xh/hoist/desktop/cmp/input';
import {toolbarSep} from '@xh/hoist/desktop/cmp/toolbar';
import {bindable} from '@xh/hoist/mobx';
import {demoFrame, demoGrid, demoPlayground, demoRow, fmtDemoConfig} from '../../../common/Demo';
import {wrapperOption} from '../../../common/Wrapper';
import {inputEntry} from './InputCatalog';
import {InputDemoModel} from './InputDemoModel';
import {inputDemoPage} from './InputDemoPage';

const ENTRY = inputEntry('ColorInput');

export const colorInputPanel = hoistCmp.factory({
    displayName: 'ColorInputPanel',
    model: creates(() => ColorInputPanelModel),

    render({model}) {
        const {ambientProps, rowAmbientProps, ambientSnippetProps} = model;
        return inputDemoPage({
            entry: ENTRY,
            description: [
                'A color picker on the color registry. The value is a `ColorName`: a registered name',
                "such as 'negative' or 'teal', or a hex - the same value every `color` prop takes.",
                '',
                'Swatches come from `Colors.list()` by group, semantic aliases first. The place that',
                'uses the color picks the member to draw, so a choice reads well in both themes.',
                'Use `groups` or `colors` to narrow the swatches.'
            ],
            links: [
                {
                    url: '$TB/client-app/src/desktop/tabs/forms/inputs/ColorInputPanel.ts',
                    notes: 'This example.'
                },
                {url: '$HR/desktop/cmp/input/ColorInput.ts', notes: 'Hoist component.'},
                {url: '$HR/core/color/Colors.ts', notes: 'The color registry.'},
                {
                    url: '$HR/docs/theming.md#color-families',
                    text: 'Color families',
                    notes: 'The members each color offers.'
                }
            ],
            playgroundOptions: [
                wrapperOption({
                    label: 'Clear',
                    propName: 'ColorInputProps.enableClear',
                    info: 'Offers None, for a null value.',
                    control: switchInput({bind: 'pgEnableClear'})
                }),
                wrapperOption({
                    label: 'Custom',
                    propName: 'ColorInputProps.enableCustom',
                    info: 'Offers the browser picker and a hex field.',
                    control: switchInput({bind: 'pgEnableCustom'})
                }),
                wrapperOption({
                    label: 'Show name',
                    propName: 'ColorInputProps.showName',
                    control: switchInput({bind: 'pgShowName'})
                })
            ],
            playground: demoPlayground({
                config: fmtDemoConfig<ColorInputProps>('colorInput', {
                    bind: 'value',
                    enableClear: model.pgEnableClear || undefined,
                    enableCustom: model.pgEnableCustom ? undefined : false,
                    showName: model.pgShowName ? undefined : false,
                    ...ambientSnippetProps
                }),
                value: model.playground,
                children: hbox({
                    className: 'tb-color-input__preview',
                    alignItems: 'center',
                    gap: 8,
                    children: [
                        colorInput({
                            bind: 'playground',
                            ...ambientProps,
                            enableClear: model.pgEnableClear,
                            enableCustom: model.pgEnableCustom,
                            showName: model.pgShowName
                        }),
                        preview({color: model.playground})
                    ]
                })
            }),
            variants: [
                demoRow({
                    label: 'Every group',
                    info: 'The default',
                    children: colorInput({bind: 'plain', ...ambientProps})
                }),
                demoRow({
                    label: 'Groups',
                    info: "groups: ['semantic', 'app']",
                    children: colorInput({
                        bind: 'grouped',
                        ...ambientProps,
                        groups: ['semantic', 'app'],
                        enableCustom: false
                    })
                }),
                demoRow({
                    label: 'Colors',
                    info: "colors: ['positive', 'negative', 'rates'], enableClear: true",
                    children: colorInput({
                        bind: 'subset',
                        ...ambientProps,
                        colors: ['positive', 'negative', 'rates'],
                        enableClear: true,
                        enableCustom: false
                    })
                }),
                demoRow({
                    label: 'Custom',
                    info: 'A hex value',
                    children: colorInput({bind: 'custom', ...ambientProps})
                }),
                demoRow({
                    label: 'Swatch only',
                    info: 'showName: false',
                    children: colorInput({bind: 'swatchOnly', ...ambientProps, showName: false})
                }),
                demoRow({
                    label: 'Disabled',
                    info: 'disabled: true',
                    children: colorInput({bind: 'disabledColor', ...ambientProps, disabled: true})
                })
            ],
            toolbarItems: () => [
                colorInput({bind: 'tbarColor', ...rowAmbientProps}),
                toolbarSep(),
                colorInput({bind: 'tbarSwatch', ...rowAmbientProps, showName: false})
            ],
            form: demoGrid({
                columns: 2,
                children: [
                    demoFrame({
                        info: 'FormField, label above, required rule satisfied',
                        children: form({
                            model: model.formModel,
                            children: formField({field: 'color', children: colorInput()})
                        })
                    }),
                    demoFrame({
                        info: 'Inline label, validation message below the field',
                        children: form({
                            model: model.formModel,
                            children: formField({
                                field: 'bgColor',
                                inline: true,
                                children: colorInput({enableClear: true})
                            })
                        })
                    })
                ]
            })
        });
    }
});

/** The chosen color as a reader of the value would draw it: text, a tint and a fill. */
interface PreviewProps extends HoistProps {
    color: ColorName;
}

const preview = hoistCmp.factory<PreviewProps>(({color}) =>
    hbox({
        omit: color == null,
        alignItems: 'center',
        gap: 8,
        children: [
            span({style: {color: Colors.resolve(color, 'textColor')}, children: 'Text'}),
            chip({color, minimal: true, children: 'Tint'}),
            chip({color, children: 'Fill'})
        ]
    })
);

const SEEDS: Record<string, ColorName> = {
    playground: 'negative',
    plain: 'teal',
    grouped: 'positive',
    subset: 'rates',
    custom: '#0a8f8a',
    swatchOnly: 'purple',
    disabledColor: 'warning',
    tbarColor: 'accent',
    tbarSwatch: null
};

class ColorInputPanelModel extends InputDemoModel {
    // Playground props
    @bindable accessor pgEnableClear = false;
    @bindable accessor pgEnableCustom = true;
    @bindable accessor pgShowName = true;

    // Inputs
    @bindable accessor playground: ColorName = SEEDS.playground;
    @bindable accessor plain: ColorName = SEEDS.plain;
    @bindable accessor grouped: ColorName = SEEDS.grouped;
    @bindable accessor subset: ColorName = SEEDS.subset;
    @bindable accessor custom: ColorName = SEEDS.custom;
    @bindable accessor swatchOnly: ColorName = SEEDS.swatchOnly;
    @bindable accessor disabledColor: ColorName = SEEDS.disabledColor;
    @bindable accessor tbarColor: ColorName = SEEDS.tbarColor;
    @bindable accessor tbarSwatch: ColorName = SEEDS.tbarSwatch;

    @managed
    override formModel = new FormModel({
        fields: [
            {name: 'color', displayName: 'Color', initialValue: 'primary', rules: [required]},
            {name: 'bgColor', displayName: 'Background', initialValue: null, rules: [required]}
        ]
    });

    get inputSeeds() {
        return SEEDS;
    }

    constructor() {
        super({supportsSize: true, commitOnChangeDefault: null});
        this.formModel.validateAsync();
    }
}
