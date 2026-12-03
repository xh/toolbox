import {form, FormModel} from '@xh/hoist/cmp/form';
import {creates, hoistCmp, managed} from '@xh/hoist/core';
import {required} from '@xh/hoist/data';
import {formField} from '@xh/hoist/desktop/cmp/form';
import type {DateInputProps} from '@xh/hoist/desktop/cmp/input';
import {dateInput, iconPicker} from '@xh/hoist/desktop/cmp/input';
import {select, switchInput} from '@xh/hoist/cmp/input';
import {toolbarSep} from '@xh/hoist/desktop/cmp/toolbar';
import {Icon} from '@xh/hoist/icon';
import {bindable, bindableRef} from '@xh/hoist/mobx';
import {LocalDate} from '@xh/hoist/utils/datetime';
import moment from 'moment';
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

const ENTRY = inputEntry('DateInput');

export const dateInputPanel = hoistCmp.factory({
    displayName: 'DateInputPanel',
    model: creates(() => DateInputPanelModel),

    render({model}) {
        const {ambientProps, formInputProps, rowAmbientProps, ambientSnippetProps, formFieldProps} =
            model;
        return inputDemoPage({
            entry: ENTRY,
            description: [
                'Date and optional time entry with a calendar popover. Binds a JS `Date` by',
                "default, or a `LocalDate` with `valueType: 'localDate'` for day-level values that",
                'survive timezones.',
                '',
                'Typed entry parses several formats; `minDate` and `maxDate` bound the picker.',
                '',
                'Commits on every change by default - turn the ambient switch off to commit on',
                'blur instead.'
            ],
            links: [
                {
                    url: '$HR/cmp/input/README.md',
                    text: 'Inputs docs',
                    notes: 'Input components guide and shared concepts.'
                },
                {
                    url: '$TB/client-app/src/desktop/tabs/forms/inputs/DateInputPanel.ts',
                    notes: 'This example.'
                },
                {url: '$HR/desktop/cmp/input/DateInput.ts', notes: 'Hoist component.'},
                {
                    url: '$HR/utils/datetime/LocalDate.ts',
                    notes: 'Day-level date type.'
                },
                {
                    url: '$HR/cmp/input/HoistInputModel.ts',
                    notes: 'Base class shared by all Hoist inputs.'
                }
            ],
            playgroundOptions: [
                wrapperOption({
                    label: 'Clear button',
                    propName: 'DateInputProps.enableClear',
                    control: switchInput({bind: 'pgEnableClear'})
                }),
                wrapperOption({
                    label: 'Left icon',
                    propName: 'DateInputProps.leftIcon',
                    control: iconPicker({bind: 'pgLeftIcon', valueField: 'name', width: 120})
                }),
                wrapperOption({
                    label: 'Time precision',
                    propName: 'DateInputProps.timePrecision',
                    control: select({
                        bind: 'pgTimePrecision',
                        enableFilter: false,
                        width: 110,
                        options: ['none', 'minute', 'second']
                    })
                }),
                wrapperOption({
                    label: 'Actions bar',
                    propName: 'DateInputProps.showActionsBar',
                    info: 'Today and Clear buttons under the calendar.',
                    control: switchInput({bind: 'pgActionsBar'})
                })
            ],
            playground: demoPlayground({
                config: fmtDemoConfig<DateInputProps>('dateInput', {
                    bind: 'value',
                    enableClear: model.pgEnableClear || undefined,
                    leftIcon: model.pgLeftIcon ? raw(`Icon.${model.pgLeftIcon}()`) : undefined,
                    timePrecision:
                        model.pgTimePrecision === 'none' ? undefined : model.pgTimePrecision,
                    showActionsBar: model.pgActionsBar || undefined,
                    ...ambientSnippetProps
                }),
                value: model.playground,
                children: dateInput({
                    bind: 'playground',
                    ...ambientProps,
                    enableClear: model.pgEnableClear,
                    leftIcon: model.pgLeftIcon ? Icon.get(model.pgLeftIcon) : null,
                    timePrecision: model.pgTimePrecision === 'none' ? null : model.pgTimePrecision,
                    showActionsBar: model.pgActionsBar
                })
            }),
            variants: [
                demoRow({
                    label: 'Min and max date',
                    info: 'minDate, maxDate, enableClear',
                    children: dateInput({
                        bind: 'minMax',
                        ...ambientProps,
                        minDate: moment().subtract(5, 'weeks').toDate(),
                        maxDate: moment().add(2, 'weeks').toDate(),
                        enableClear: true,
                        placeholder: 'YYYY-MM-DD'
                    })
                }),
                demoRow({
                    label: 'LocalDate valued',
                    info: "valueType: 'localDate'",
                    children: dateInput({
                        bind: 'localDate',
                        ...ambientProps,
                        valueType: 'localDate'
                    })
                }),
                demoRow({
                    label: 'Time to the second',
                    info: "timePrecision: 'second'",
                    children: dateInput({
                        bind: 'dateTime',
                        ...ambientProps,
                        timePrecision: 'second'
                    })
                }),
                demoRow({
                    label: 'Custom format',
                    info: "formatString: 'MM/DD/YYYY'",
                    children: dateInput({
                        bind: 'customFormat',
                        ...ambientProps,
                        formatString: 'MM/DD/YYYY'
                    })
                }),
                demoRow({
                    label: '12-hour time',
                    info: [
                        "formatString: 'YYYY-MM-DD h:mm a' - shows and parses 12-hour time. The",
                        "calendar's time stays 24-hour. width: '14em', as the natural width fits",
                        'only the default format.'
                    ].join(' '),
                    children: dateInput({
                        bind: 'twelveHour',
                        ...ambientProps,
                        timePrecision: 'minute',
                        formatString: 'YYYY-MM-DD h:mm a',
                        width: '14em'
                    })
                }),
                demoRow({
                    label: 'Disabled',
                    info: 'disabled: true',
                    children: dateInput({
                        bind: 'disabledDate',
                        ...ambientProps,
                        disabled: true
                    })
                }),
                demoRow({
                    label: 'Invalid',
                    info: 'Bound to a failing FormField rule',
                    children: form({
                        model: model.formModel,
                        children: formField({
                            field: 'invalidDate',
                            label: null,
                            minimal: true,
                            ...formFieldProps,
                            children: dateInput()
                        })
                    })
                })
            ],
            toolbarItems: () => [
                dateInput({bind: 'tbarDate', ...rowAmbientProps, width: 130}),
                toolbarSep(),
                dateInput({
                    bind: 'tbarLocalDate',
                    ...rowAmbientProps,
                    valueType: 'localDate',
                    leftIcon: Icon.history(),
                    enableClear: true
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
                                field: 'startDate',
                                ...formFieldProps,
                                children: dateInput({...formInputProps, valueType: 'localDate'})
                            })
                        })
                    }),
                    demoFrame({
                        info: 'Inline label, validation message below the field',
                        children: form({
                            model: model.formModel,
                            children: formField({
                                field: 'endDate',
                                inline: true,
                                ...formFieldProps,
                                children: dateInput(formInputProps)
                            })
                        })
                    })
                ]
            })
        });
    }
});

const SEEDS = {
    playground: moment().startOf('hour').toDate(),
    minMax: null,
    localDate: LocalDate.today(),
    dateTime: moment().startOf('hour').toDate(),
    customFormat: new Date(),
    twelveHour: moment().hour(12).minute(59).startOf('minute').toDate(),
    disabledDate: new Date(),
    tbarDate: null,
    tbarLocalDate: null
};

class DateInputPanelModel extends InputDemoModel {
    // Playground props
    @bindable accessor pgEnableClear = true;
    /** `Icon` name for the left icon - rendered with `Icon.get()`, shown as a call in the snippet. */
    @bindable accessor pgLeftIcon: string = null;
    @bindable accessor pgTimePrecision: 'none' | 'minute' | 'second' = 'none';
    @bindable accessor pgActionsBar = false;

    // Inputs
    @bindableRef accessor playground: Date = SEEDS.playground;
    @bindableRef accessor minMax: Date = SEEDS.minMax;
    @bindableRef accessor localDate: LocalDate = SEEDS.localDate;
    @bindableRef accessor dateTime: Date = SEEDS.dateTime;
    @bindableRef accessor customFormat: Date = SEEDS.customFormat;
    @bindableRef accessor twelveHour: Date = SEEDS.twelveHour;
    @bindableRef accessor disabledDate: Date = SEEDS.disabledDate;
    @bindableRef accessor tbarDate: Date = SEEDS.tbarDate;
    @bindableRef accessor tbarLocalDate: LocalDate = SEEDS.tbarLocalDate;

    @managed
    override formModel = new FormModel({
        fields: [
            {
                name: 'startDate',
                displayName: 'Start date',
                initialValue: LocalDate.today(),
                rules: [required]
            },
            {name: 'endDate', displayName: 'End date', initialValue: null, rules: [required]},
            {name: 'invalidDate', initialValue: null, rules: [required]}
        ]
    });

    get inputSeeds() {
        return SEEDS;
    }

    constructor() {
        super({supportsSize: true, commitOnChangeDefault: true});
        // Show the failing rules on load - FormField displays messages only after validation runs.
        this.formModel.validateAsync();
    }
}
