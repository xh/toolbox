import {filler, span} from '@xh/hoist/cmp/layout';
import type {HoistProps, ColorName, Intent} from '@xh/hoist/core';
import {creates, hoistCmp, XH} from '@xh/hoist/core';
import {button} from '@xh/hoist/cmp/button';
import {
    buttonGroupInput,
    checkboxButton,
    codeInput,
    dateInput,
    iconPicker,
    colorInput,
    intentInput,
    jsonInput,
    picker,
    radioCardInput,
    segmentedControl,
    slider
} from '@xh/hoist/desktop/cmp/input';
import {
    checkbox,
    numberInput,
    radioInput,
    select,
    switchInput,
    textArea,
    textInput
} from '@xh/hoist/cmp/input';
import {toolbar, toolbarSep} from '@xh/hoist/desktop/cmp/toolbar';
import {Icon} from '@xh/hoist/icon';
import {bindable, bindableRef, computed} from '@xh/hoist/mobx';
import {LocalDate} from '@xh/hoist/utils/datetime';
import {pluralize} from '@xh/hoist/utils/js';
import {sortBy} from 'lodash';
import type {ReactElement} from 'react';
import {usStates} from '../../../../core/data/USStates';
import {demoGallery, demoGalleryTile, demoPanel, demoSection} from '../../../common/Demo';
import {wrapper, wrapperOption, wrapperOptionGroup} from '../../../common/Wrapper';
import type {InputCatalogEntry} from './InputCatalog';
import {INPUT_CATALOG, INPUT_CATEGORIES} from './InputCatalog';
import type {InputDemoSize} from './InputDemoModel';
import {InputDemoModel, sizePropsFor} from './InputDemoModel';
import './InputsIndexPanel.scss';
import {chartThumb} from './RadioCardPreviews';
import {sizeOption} from '../../../common/SizeOption';

export const inputsIndexPanel = hoistCmp.factory({
    displayName: 'InputsIndexPanel',
    model: creates(() => InputsIndexModel),

    render({model}) {
        const {visibleEntries, groupByCategory} = model,
            count = visibleEntries.length;
        return wrapper({
            title: 'Inputs',
            icon: Icon.edit(),
            description: [
                'Every desktop `HoistInput`, live and side by side. Use it to find the right',
                'control, or to sweep the whole set after a framework change.',
                '',
                'Each tile opens a dedicated page with a playground, full variants, toolbar',
                'rendering, and `FormField` pairing.'
            ],
            links: [
                {
                    url: '$HR/cmp/input/README.md',
                    text: 'Inputs docs',
                    notes: 'Input components guide and shared concepts.'
                },
                {
                    url: '$TB/client-app/src/desktop/tabs/forms/inputs/InputsIndexPanel.ts',
                    notes: 'This example.'
                },
                {
                    url: '$HR/cmp/input/HoistInputModel.ts',
                    notes: 'Base class shared by all Hoist inputs.'
                },
                {
                    url: '$HR/desktop/cmp/input',
                    text: 'Input package',
                    notes: 'The full set of desktop Hoist input components.'
                }
            ],
            options: wrapperOptionGroup({
                label: 'All inputs on the page',
                children: [
                    sizeOption({info: 'On every input that takes `size`.'}),
                    wrapperOption({
                        label: 'Disabled',
                        propName: 'HoistInputProps.disabled',
                        control: switchInput({bind: 'disabled'})
                    }),
                    wrapperOption({
                        label: 'Show inputs',
                        info: 'Off collapses the tiles to names, for fast scanning.',
                        control: switchInput({bind: 'showInputs'})
                    })
                ]
            }),
            children: demoPanel({
                className: 'tb-inputs-index',
                tbar: toolbar(
                    textInput({
                        bind: 'filter',
                        placeholder: 'Filter inputs...',
                        leftIcon: Icon.search(),
                        enableClear: true,
                        commitOnChange: true,
                        width: 220
                    }),
                    toolbarSep(),
                    span('Group by'),
                    segmentedControl({
                        bind: 'groupByCategory',
                        fill: false,
                        options: [
                            {value: true, label: 'Category'},
                            {value: false, label: 'A-Z'}
                        ]
                    }),
                    filler(),
                    span({
                        className: 'tb-inputs-index__count',
                        children: pluralize('input', count, true)
                    })
                ),
                children: groupByCategory
                    ? INPUT_CATEGORIES.map(category => {
                          const entries = visibleEntries.filter(it => it.category === category);
                          return demoSection({
                              key: category,
                              omit: !entries.length,
                              title: category,
                              children: gallery({entries})
                          });
                      })
                    : gallery({entries: sortBy(visibleEntries, 'name')})
            })
        });
    }
});

interface GalleryProps extends HoistProps<InputsIndexModel> {
    entries: InputCatalogEntry[];
}

// Large inputs need wider tiles - the ButtonGroupInput overflows a 240px tile at that size.
const TILE_WIDTHS: Record<InputDemoSize, number> = {compact: 220, standard: 240, large: 350};

const gallery = hoistCmp.factory<GalleryProps>(({model, entries}) =>
    demoGallery({
        minTileWidth: model.showInputs ? TILE_WIDTHS[model.size] : 180,
        children: entries.map(entry =>
            demoGalleryTile({
                key: entry.name,
                title: entry.name,
                description: entry.description,
                showInstance: model.showInputs,
                onClick: () => XH.navigate(entry.route),
                children: TILE_INPUTS[entry.name](model)
            })
        )
    })
);

const SC_OPTIONS = [
    {label: 'Trader', value: 'trader'},
    {label: 'Strategy', value: 'strategy'},
    {label: 'Fund', value: 'fund'}
];

/** One live input per catalog entry, bound to the index model. */
const TILE_INPUTS: Record<string, (m: InputsIndexModel) => ReactElement> = {
    TextInput: m =>
        textInput({
            bind: 'text',
            disabled: m.disabled,
            ...sizePropsFor('TextInput', m.size),
            placeholder: 'Enter text...',
            width: '100%'
        }),
    TextArea: m =>
        textArea({
            bind: 'textArea',
            disabled: m.disabled,
            ...sizePropsFor('TextArea', m.size),
            placeholder: 'Tell us your thoughts...',
            height: 60,
            width: '100%'
        }),
    JsonInput: m =>
        jsonInput({
            bind: 'json',
            disabled: m.disabled,
            ...sizePropsFor('JsonInput', m.size),
            height: 60,
            width: '100%'
        }),
    CodeInput: m =>
        codeInput({
            bind: 'code',
            disabled: m.disabled,
            ...sizePropsFor('CodeInput', m.size),
            height: 60,
            width: '100%'
        }),
    NumberInput: m =>
        numberInput({
            bind: 'number',
            disabled: m.disabled,
            ...sizePropsFor('NumberInput', m.size),
            displayWithCommas: true,
            width: '100%'
        }),
    Slider: m =>
        slider({
            bind: 'slider',
            disabled: m.disabled,
            ...sizePropsFor('Slider', m.size),
            min: 0,
            max: 100,
            labelRenderer: false,
            width: '100%'
        }),
    DateInput: m =>
        dateInput({
            bind: 'date',
            disabled: m.disabled,
            ...sizePropsFor('DateInput', m.size),
            valueType: 'localDate',
            width: '100%'
        }),
    Select: m =>
        select({
            bind: 'state',
            disabled: m.disabled,
            ...sizePropsFor('Select', m.size),
            options: usStates,
            enableClear: true,
            placeholder: 'Select a state...',
            width: '100%'
        }),
    Picker: m =>
        picker({
            bind: 'states',
            disabled: m.disabled,
            ...sizePropsFor('Picker', m.size),
            options: usStates,
            enableMulti: true,
            displayNoun: 'state',
            buttonProps: {icon: Icon.globe()},
            width: '100%'
        }),
    SegmentedControl: m =>
        segmentedControl({
            bind: 'segment',
            disabled: m.disabled,
            ...sizePropsFor('SegmentedControl', m.size),
            options: SC_OPTIONS
        }),
    ButtonGroupInput: m =>
        buttonGroupInput({
            bind: 'chartType',
            disabled: m.disabled,
            ...sizePropsFor('ButtonGroupInput', m.size),
            children: [
                button({icon: Icon.chartLine(), text: 'Linear', value: 'linear'}),
                button({icon: Icon.chartArea(), text: 'Area', value: 'area'}),
                button({icon: Icon.chartBar(), text: 'Bar', value: 'bar'})
            ]
        }),
    // Two cards fit the tile on one row. Shares `chartType` with the ButtonGroupInput tile - its
    // 'bar' choice leaves no card selected here.
    RadioCardInput: m =>
        radioCardInput({
            bind: 'chartType',
            disabled: m.disabled,
            ...sizePropsFor('RadioCardInput', m.size),
            options: [
                {value: 'linear', label: 'Linear', preview: chartThumb('line')},
                {value: 'area', label: 'Area', preview: chartThumb('area')}
            ]
        }),
    RadioInput: m =>
        radioInput({
            bind: 'side',
            disabled: m.disabled,
            ...sizePropsFor('RadioInput', m.size),
            inline: true,
            options: ['Buy', 'Sell']
        }),
    IntentInput: m =>
        intentInput({bind: 'intent', disabled: m.disabled, ...sizePropsFor('IntentInput', m.size)}),
    ColorInput: m =>
        colorInput({bind: 'color', disabled: m.disabled, ...sizePropsFor('ColorInput', m.size)}),
    IconPicker: m =>
        iconPicker({
            bind: 'icon',
            disabled: m.disabled,
            ...sizePropsFor('IconPicker', m.size),
            width: '100%'
        }),
    Checkbox: m =>
        checkbox({
            bind: 'checked',
            disabled: m.disabled,
            ...sizePropsFor('Checkbox', m.size),
            label: 'enabled'
        }),
    CheckboxButton: m =>
        checkboxButton({
            bind: 'checked',
            disabled: m.disabled,
            ...sizePropsFor('CheckboxButton', m.size),
            text: 'Enabled'
        }),
    SwitchInput: m =>
        switchInput({
            bind: 'checked',
            disabled: m.disabled,
            ...sizePropsFor('SwitchInput', m.size),
            label: 'Enabled:',
            labelSide: 'left'
        })
};

const SEEDS = {
    text: null,
    textArea: null,
    json: JSON.stringify({name: 'Toolbox'}, null, 2),
    code: 'const x = 1;',
    number: 2_000_000,
    slider: 45,
    date: LocalDate.today(),
    state: null,
    states: [],
    segment: 'strategy',
    chartType: 'area',
    side: 'Buy',
    intent: 'primary' as Intent,
    icon: 'rocket',
    color: 'teal' as ColorName,
    checked: true
};

class InputsIndexModel extends InputDemoModel {
    @bindable accessor filter = '';
    @bindable accessor groupByCategory = true;
    @bindable accessor showInputs = true;

    @bindable accessor text: string = SEEDS.text;
    @bindable accessor textArea: string = SEEDS.textArea;
    @bindable accessor json: string = SEEDS.json;
    @bindable accessor code: string = SEEDS.code;
    @bindable accessor number: number = SEEDS.number;
    @bindable accessor slider: number = SEEDS.slider;
    @bindableRef accessor date: LocalDate = SEEDS.date;
    @bindable accessor state: string = SEEDS.state;
    @bindableRef accessor states: string[] = SEEDS.states;
    @bindable accessor segment: string = SEEDS.segment;
    @bindable accessor chartType: string = SEEDS.chartType;
    @bindable accessor side: string = SEEDS.side;
    @bindable accessor intent: Intent = SEEDS.intent;
    @bindable accessor icon: string = SEEDS.icon;
    @bindable accessor color: ColorName = SEEDS.color;
    @bindable accessor checked: boolean = SEEDS.checked;

    get inputSeeds() {
        return SEEDS;
    }

    @computed
    get visibleEntries(): InputCatalogEntry[] {
        const q = this.filter.trim().toLowerCase();
        return q
            ? INPUT_CATALOG.filter(
                  it =>
                      it.name.toLowerCase().includes(q) || it.description.toLowerCase().includes(q)
              )
            : INPUT_CATALOG;
    }
}
