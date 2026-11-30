import {box, code, filler, vbox} from '@xh/hoist/cmp/layout';
import {creates, hoistCmp, HoistModel, type Intent, managed} from '@xh/hoist/core';
import {
    DATE_RANGE_PICKER_TABS,
    DATE_RANGE_PRESET_TOKENS,
    dateRangePicker,
    type DateRangePickerProps,
    type DateRangeFormat,
    DateRangePickerModel,
    type DateRangePickerTab,
    type DateRangePreset,
    type DateRangePresetToken,
    DEFAULT_DATE_RANGE_PRESETS,
    type LocalDateRange
} from '@xh/hoist/desktop/cmp/daterange';
import {button} from '@xh/hoist/cmp/button';
import {
    dateInput,
    intentInput,
    picker,
    segmentedControl,
    select
} from '@xh/hoist/desktop/cmp/input';
import {switchInput} from '@xh/hoist/cmp/input';
import {toolbarSep} from '@xh/hoist/desktop/cmp/toolbar';
import {Icon} from '@xh/hoist/icon';
import {bindable, bindableRef} from '@xh/hoist/mobx';
import {LocalDate} from '@xh/hoist/utils/datetime';
import {isEmpty, sortBy} from 'lodash';
import type {ReactNode} from 'react';
import {
    demoGrid,
    demoPanel,
    demoPlayground,
    demoRow,
    demoSection,
    demoToolbar,
    fmtDemoConfig,
    raw
} from '../../../common/Demo';
import {wrapper, wrapperOption, wrapperOptionGroup} from '../../../common/Wrapper';
import './DateRangePickerPanel.scss';

export const dateRangePickerPanel = hoistCmp.factory({
    displayName: 'DateRangePickerPanel',
    model: creates(() => DateRangePickerPanelModel),

    render({model}) {
        return wrapper({
            title: 'DateRangePicker',
            icon: Icon.calendarRange(),
            description: [
                '`DateRangePicker` is a dropdown for selecting a period of time - one compact',
                'trigger that expresses presets (MTD, Prev 30 Days), relative lookbacks, calendar',
                'months and years, or a custom range. The backing model controls which tabs and',
                'presets appear.',
                '',
                'The applied value is a plain-JSON `DateRangeSelection` that persists as-is and',
                're-resolves as the anchor day moves, so a saved `mtd` stays month-to-date. The step',
                'buttons walk a preset or lookback back and forth without changing what it is.',
                '',
                '`DateRangePickerModel` resolves that selection into current and prior',
                '`LocalDateRange`s and into `FieldFilterSpec`s ready to apply to a Store or query.'
            ],
            links: [
                {
                    url: '$TB/client-app/src/desktop/tabs/components/choosers/DateRangePickerPanel.ts',
                    notes: 'This example.'
                },
                {
                    url: '$HR/desktop/cmp/daterange/DateRangePicker.ts',
                    notes: 'Hoist component.'
                },
                {
                    url: '$HR/cmp/daterange/DateRangePickerModel.ts',
                    notes: 'Hoist component model - config, value, ranges, and filters.'
                },
                {
                    url: '$HR/cmp/daterange/DateRangePresets.ts',
                    notes: 'Built-in presets, and the shape of app-defined ones.'
                }
            ],
            options: [
                wrapperOptionGroup({
                    label: 'Playground only - props',
                    icon: Icon.experiment(),
                    intent: 'primary',
                    info: 'Drives the Playground instance. The variants use their own models.',
                    children: [
                        wrapperOption({
                            label: 'Style as input',
                            propName: 'DateRangePickerProps.styleButtonAsInput',
                            control: switchInput({bind: 'styleButtonAsInput'})
                        }),
                        wrapperOption({
                            label: 'Show range',
                            propName: 'DateRangePickerProps.showRange',
                            control: switchInput({bind: 'showRange'})
                        }),
                        wrapperOption({
                            label: 'Step buttons',
                            propName: 'DateRangePickerProps.showStepButtons',
                            info: 'Previous/next buttons move the applied range by its own length.',
                            control: switchInput({bind: 'showStepButtons'})
                        }),
                        wrapperOption({
                            label: 'Footer note',
                            propName: 'DateRangePickerProps.footerNote',
                            control: switchInput({bind: 'showFooterNote'})
                        }),
                        wrapperOption({
                            label: 'Size',
                            propName: 'DateRangePickerProps.size',
                            control: segmentedControl({
                                bind: 'size',
                                fill: false,
                                compact: true,
                                options: ['standard', 'compact']
                            })
                        }),
                        wrapperOption({
                            label: 'Intent',
                            propName: 'DateRangePickerProps.intent',
                            control: intentInput({bind: 'intent', enableClear: true})
                        })
                    ]
                }),
                wrapperOptionGroup({
                    label: 'Playground only - model',
                    icon: Icon.experiment(),
                    intent: 'primary',
                    info: 'Set on the DateRangePickerModel rather than the element.',
                    children: [
                        wrapperOption({
                            label: 'Tabs',
                            propName: 'DateRangePickerConfig.tabs',
                            control: picker({
                                bind: 'tabs',
                                enableMulti: true,
                                enableFilter: false,
                                displayNoun: 'tab',
                                multiSelectButtonStyle: 'values',
                                multiSelectShowCount: true,
                                width: 180,
                                options: DATE_RANGE_PICKER_TABS
                            })
                        }),
                        wrapperOption({
                            label: 'Presets',
                            propName: 'DateRangePickerConfig.presets',
                            control: picker({
                                bind: 'presets',
                                enableMulti: true,
                                enableSelectAll: true,
                                enableClear: true,
                                displayNoun: 'preset',
                                multiSelectButtonStyle: 'values',
                                multiSelectShowCount: true,
                                width: 180,
                                options: DATE_RANGE_PRESET_TOKENS
                            })
                        }),
                        wrapperOption({
                            label: 'Commit on change',
                            propName: 'DateRangePickerConfig.commitOnChange',
                            info: 'Relative and custom drafts apply as they change - no Apply or Cancel.',
                            control: switchInput({model: model.pickerModel, bind: 'commitOnChange'})
                        }),
                        wrapperOption({
                            label: 'Anchor day',
                            propName: 'DateRangePickerConfig.anchorDay',
                            alignTop: true,
                            info: 'Relative and to-date selections resolve against this day. The live modes follow the clock; a pinned date never moves.',
                            control: vbox({
                                gap: 6,
                                alignItems: 'flex-start',
                                children: [
                                    select({
                                        bind: 'anchorMode',
                                        enableFilter: false,
                                        width: 130,
                                        options: [
                                            {value: 'localDay', label: "'localDay'"},
                                            {value: 'appDay', label: "'appDay'"},
                                            {value: 'pinned', label: 'LocalDate'}
                                        ]
                                    }),
                                    dateInput({
                                        omit: model.anchorMode !== 'pinned',
                                        bind: 'anchorDate',
                                        valueType: 'localDate',
                                        width: 130
                                    })
                                ]
                            })
                        }),
                        wrapperOption({
                            label: 'Business day mode',
                            propName: 'DateRangePickerConfig.businessDayMode',
                            info: 'Single days step by business day (weekdays less a few fixed holidays here). Multi-day ranges are unaffected.',
                            control: switchInput({
                                model: model.pickerModel,
                                bind: 'businessDayMode'
                            })
                        }),
                        wrapperOption({
                            label: 'Max date',
                            propName: 'DateRangePickerConfig.maxDate',
                            info: 'Latest selectable date. Empty, it is the anchor date, so nothing in the future is selectable.',
                            control: dateInput({
                                bind: 'maxDate',
                                valueType: 'localDate',
                                enableClear: true,
                                width: 130
                            })
                        }),
                        wrapperOption({
                            label: 'Date format',
                            propName: 'DateRangePickerConfig.dateFormat',
                            info: 'For the two ends of a range.',
                            control: select({
                                bind: 'dateFormat',
                                enableFilter: false,
                                width: 150,
                                options: ['YYYY-MM-DD', 'MM/DD/YYYY', 'DD MMM YYYY']
                            })
                        }),
                        wrapperOption({
                            label: 'Single day format',
                            propName: 'DateRangePickerConfig.singleDayFormat',
                            info: 'For a single day, and the anchor date in the footer. The last option is a function that adds the year only outside the current one.',
                            control: select({
                                bind: 'singleDayFormat',
                                enableFilter: false,
                                width: 150,
                                options: Object.keys(DAY_FORMATS)
                            })
                        })
                    ]
                })
            ],
            children: demoPanel({
                className: 'tb-drp-panel',
                children: [
                    demoSection({
                        title: 'Playground',
                        intent: 'primary',
                        children: demoPlayground({
                            instanceWidth: 400,
                            // The applied selection is the first row of Model Values below, so a
                            // value readout here would duplicate it - and its fixed column was
                            // what pushed this page wider than its container.
                            showValue: false,
                            caption: 'Arrow keys on the trigger step the range too.',
                            config: fmtDemoConfig<DateRangePickerProps>('dateRangePicker', {
                                model: raw('pickerModel'),
                                styleButtonAsInput: model.styleButtonAsInput ? undefined : false,
                                showRange: model.showRange ? undefined : false,
                                showStepButtons: model.showStepButtons || undefined,
                                footerNote: model.showFooterNote ? undefined : null,
                                intent: model.intent || undefined,
                                ...sizeProp(model.size === 'standard' ? null : model.size)
                            }),
                            children: dateRangePicker({
                                model: model.pickerModel,
                                styleButtonAsInput: model.styleButtonAsInput,
                                showRange: model.showRange,
                                showStepButtons: model.showStepButtons,
                                intent: model.intent,
                                ...sizeProp(model.size),
                                footerNote: model.showFooterNote ? undefined : null,
                                testId: 'drp'
                            })
                        })
                    }),
                    demoSection({
                        title: 'Model Values',
                        note: 'Everything the model derives from the applied selection.',
                        children: modelValues()
                    }),
                    demoSection({
                        title: 'Variants',
                        note: 'Each uses its own model and configuration.',
                        children: [variantNarrow(), variantMonth(), variantFiscal()]
                    }),
                    demoSection({
                        title: 'In a Toolbar',
                        note: 'Alongside the controls it usually sits with.',
                        children: [
                            demoToolbar({children: toolbarItems(model)}),
                            demoToolbar({compact: true, children: toolbarItems(model)})
                        ]
                    })
                ]
            })
        });
    }
});

//------------------------------------------------------------------
// Model values
//------------------------------------------------------------------
const modelValues = hoistCmp.factory<DateRangePickerPanelModel>(({model}) => {
    const {pickerModel: m} = model,
        fmtRange = (r: LocalDateRange) => (r ? m.fmtRange(r) : 'null'),
        rows: Array<[string, string]> = [
            ['value', JSON.stringify(m.value)],
            ['label', m.label],
            ['rangeLabel', m.rangeLabel],
            ['displayName', m.displayName],
            ['currentRange', fmtRange(m.currentRange)],
            ['priorRange', fmtRange(m.priorRange)],
            ['anchorDay', JSON.stringify(m.anchorDay)],
            ['anchorDate', m.anchorDate.isoString]
        ];
    return demoGrid({
        columns: 2,
        children: rows.map(([label, value]) =>
            demoRow({
                key: label,
                label,
                children: code({className: 'tb-drp-panel__value', children: value})
            })
        )
    });
});

/**
 * A realistic app toolbar around the picker. Bound to the same model as the Playground, so the
 * options reach it - `styleButtonAsInput` in particular is what decides whether the trigger reads
 * as an input or as a toolbar button. The picker derives its own compact treatment from measured
 * width rather than from the toolbar, so only its neighbours change with the density.
 */
function toolbarItems(model: DateRangePickerPanelModel): ReactNode[] {
    return [
        dateRangePicker({
            model: model.pickerModel,
            styleButtonAsInput: model.styleButtonAsInput,
            showRange: model.showRange,
            showStepButtons: model.showStepButtons,
            intent: model.intent
        }),
        toolbarSep(),
        button({icon: Icon.refresh(), text: 'Refresh'}),
        filler(),
        button({icon: Icon.download(), text: 'Export', outlined: true})
    ];
}

//------------------------------------------------------------------
// Other configurations
//------------------------------------------------------------------
const variantNarrow = hoistCmp.factory<DateRangePickerPanelModel>(({model}) =>
    demoRow({
        label: 'Stretched into a narrow host',
        info: 'flex: 1 - the trigger measures its width and drops the dates when they no longer fit.',
        children: box({
            className: 'tb-drp-panel__narrow-host',
            width: 200,
            children: dateRangePicker({model: model.pickerModel, flex: 1, testId: 'drp-narrow'})
        })
    })
);

const variantMonth = hoistCmp.factory<DateRangePickerPanelModel>(({model}) =>
    demoRow({
        label: 'Single tab - months and years only',
        info: "tabs: ['period'] - no rail, and the popover shrinks to fit.",
        children: dateRangePicker({model: model.monthPickerModel, testId: 'drp-month'})
    })
);

const variantFiscal = hoistCmp.factory<DateRangePickerPanelModel>(({model}) =>
    demoRow({
        label: 'App-defined presets, outlined trigger',
        info: 'A fiscal-year preset alongside built-ins, presets + custom tabs, styleButtonAsInput: false.',
        children: dateRangePicker({
            model: model.fiscalPickerModel,
            styleButtonAsInput: false,
            buttonProps: {icon: Icon.chartLine()},
            testId: 'drp-fiscal'
        })
    })
);

//------------------------------------------------------------------
// Model
//------------------------------------------------------------------
class DateRangePickerPanelModel extends HoistModel {
    @managed pickerModel: DateRangePickerModel;
    @managed monthPickerModel: DateRangePickerModel;
    @managed fiscalPickerModel: DateRangePickerModel;

    // Component options
    @bindable accessor styleButtonAsInput = true;
    @bindable accessor showRange = true;
    @bindable accessor showStepButtons = true;
    @bindable accessor showFooterNote = true;
    @bindable accessor intent: Intent = null;
    @bindable accessor size: 'standard' | 'compact' = 'standard';

    // Model options
    @bindableRef accessor tabs: DateRangePickerTab[] = [...DATE_RANGE_PICKER_TABS];
    // The defaults plus Prev Day, so the demo shows a single-day walk from both presets.
    @bindableRef accessor presets: DateRangePresetToken[] = sortBy(
        [...DEFAULT_DATE_RANGE_PRESETS, 'prevDay' as DateRangePresetToken],
        it => DATE_RANGE_PRESET_TOKENS.indexOf(it)
    );
    @bindable accessor anchorMode: 'localDay' | 'appDay' | 'pinned' = 'localDay';
    @bindableRef accessor anchorDate: LocalDate = LocalDate.today();
    @bindableRef accessor maxDate: LocalDate = null;
    @bindable accessor dateFormat = 'YYYY-MM-DD';
    @bindable accessor singleDayFormat: keyof typeof DAY_FORMATS = 'ddd MMM D';

    constructor() {
        super();

        this.pickerModel = new DateRangePickerModel({
            filterField: 'date',
            // Weekdays less a few fixed-date holidays - the calendar behind `businessDayMode`.
            isBusinessDay: d => d.isWeekday && !FIXED_HOLIDAYS.includes(d.format('MM-DD')),
            persistWith: {localStorageKey: 'toolboxDateRangePicker'}
        });

        this.monthPickerModel = new DateRangePickerModel({
            tabs: ['period'],
            initialValue: {kind: 'month', year: LocalDate.today().moment.year(), month: 1}
        });

        this.fiscalPickerModel = new DateRangePickerModel({
            tabs: ['presets', 'custom'],
            presets: [FISCAL_YTD, PREV_FISCAL_YEAR, 'qtd', 'ytd', 'prev90Days'],
            initialValue: 'fytd'
        });

        this.addReaction(
            {
                // The picker allows clearing every tab - hold the last configuration until one is
                // selected again, as the model requires at least one.
                track: () => this.tabs,
                run: tabs => {
                    if (isEmpty(tabs)) return;
                    // As with presets below - catalog order, not pick order.
                    this.pickerModel.setTabs(
                        sortBy(tabs, it => DATE_RANGE_PICKER_TABS.indexOf(it))
                    );
                }
            },
            {
                // The picker appends in pick order - present presets in their catalog order instead.
                track: () => this.presets,
                run: presets =>
                    this.pickerModel.setPresets(
                        sortBy(presets, it => DATE_RANGE_PRESET_TOKENS.indexOf(it))
                    )
            },
            // These options have their own defaults on this model - apply them at once, so the
            // picker starts where the options say rather than at its own defaults.
            {
                track: () => this.dateFormat,
                run: fmt => (this.pickerModel.dateFormat = fmt),
                fireImmediately: true
            },
            {
                track: () => this.singleDayFormat,
                run: key => (this.pickerModel.singleDayFormat = DAY_FORMATS[key]),
                fireImmediately: true
            },
            {
                // The pinned date input can be cleared - the model requires a date, so fall back
                // to today until one is entered.
                track: () => [this.anchorMode, this.anchorDate],
                run: () => {
                    const {anchorMode, anchorDate} = this;
                    this.pickerModel.setAnchorDay(
                        anchorMode === 'pinned' ? (anchorDate ?? LocalDate.today()) : anchorMode
                    );
                },
                fireImmediately: true
            },
            {track: () => this.maxDate, run: maxDate => this.pickerModel.setMaxDate(maxDate)}
        );
    }
}

/** Day formats offered by the demo - strings, plus a function that adds the year only when needed. */
const DAY_FORMATS: Record<string, DateRangeFormat> = {
    'ddd MMM D': 'ddd MMM D',
    'ddd MMM D, YYYY': 'ddd MMM D, YYYY',
    'YYYY-MM-DD': 'YYYY-MM-DD',
    'Year if not current': d =>
        d.format(
            d.moment.year() === LocalDate.today().moment.year() ? 'ddd MMM D' : 'ddd MMM D, YYYY'
        )
};

/** New Year's Day, Independence Day, and Christmas - enough to show `isBusinessDay` in action. */
const FIXED_HOLIDAYS = ['01-01', '07-04', '12-25'];

//------------------------------------------------------------------
// App-defined presets - a July 1 fiscal year
//------------------------------------------------------------------
const fiscalYearStart = (date: LocalDate): LocalDate => {
    const start = LocalDate.get(`${date.moment.year()}-07-01`);
    return start <= date ? start : start.subtract(1, 'years');
};

const FISCAL_YTD: DateRangePreset = {
    token: 'fytd',
    label: 'FYTD',
    name: 'Fiscal Year to Date (from Jul 1)',
    resolve: ({anchorDate}) => ({start: fiscalYearStart(anchorDate), end: anchorDate}),
    resolvePrior: ({start, end}) => ({
        start: start.subtract(1, 'years'),
        end: end.subtract(1, 'years')
    })
};

const PREV_FISCAL_YEAR: DateRangePreset = {
    token: 'prevFy',
    label: ({anchorDate}) => `FY${fiscalYearStart(anchorDate).format('YY')}`,
    name: ({anchorDate}) => `Prev Fiscal Year (FY${fiscalYearStart(anchorDate).format('YY')})`,
    resolve: ({anchorDate}) => {
        const end = fiscalYearStart(anchorDate).previousDay();
        return {start: end.add(1, 'days').subtract(1, 'years'), end};
    }
};

/**
 * `size` as a spread, since the installed `@xh/hoist` types predate DateRangePicker's `size` prop.
 * TODO: remove once Toolbox takes the @xh/hoist snapshot with DateRangePicker `size`.
 */
function sizeProp(size: 'standard' | 'compact'): object {
    return size ? {size} : {};
}
