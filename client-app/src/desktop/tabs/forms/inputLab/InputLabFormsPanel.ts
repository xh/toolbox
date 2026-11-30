import {button} from '@xh/hoist/cmp/button';
import {form, FormModel} from '@xh/hoist/cmp/form';
import {filler, hbox, hframe, vbox} from '@xh/hoist/cmp/layout';
import {creates, hoistCmp, HoistModel, managed} from '@xh/hoist/core';
import {required} from '@xh/hoist/data';
import {formField} from '@xh/hoist/desktop/cmp/form';
import {
    dateInput,
    iconPicker,
    jsonInput,
    picker,
    segmentedControl,
    select
} from '@xh/hoist/desktop/cmp/input';
import {numberInput, switchInput, textArea, textInput} from '@xh/hoist/cmp/input';
import {panel} from '@xh/hoist/desktop/cmp/panel';
import {toolbar} from '@xh/hoist/desktop/cmp/toolbar';
import {Icon} from '@xh/hoist/icon';
import {bindable} from '@xh/hoist/mobx';
import {LocalDate} from '@xh/hoist/utils/datetime';
import './InputLabPanel.scss';

/**
 * Input States lab - Forms. Realistic forms written the way an app developer would, relying on
 * Hoist's input width defaults: widths only where the design calls for one, no CSS overrides.
 * Hidden route: /app/forms/inputLabForms. Each form's panel carries `testId: 'il:fm.<form>'`, and
 * each field `testId: 'il:fm.<form>.<field>'`.
 */
export const inputLabFormsPanel = hoistCmp.factory({
    displayName: 'InputLabFormsPanel',
    model: creates(() => InputLabFormsModel),

    render({model}) {
        return panel({
            className: 'tb-input-lab',
            scrollable: true,
            item: hframe({
                flexWrap: 'wrap',
                alignItems: 'flex-start',
                gap: true,
                items: [
                    tradeTicket({model}),
                    profileForm({model}),
                    filterBars({model}),
                    dialogForm({model}),
                    adminForm({model})
                ]
            })
        });
    }
});

const SYMBOLS = ['AAPL - Apple Inc.', 'MSFT - Microsoft Corp.', 'NVDA - NVIDIA Corp.', 'TSLA'];
const ACCOUNTS = ['Main - 0012345', 'Hedge - 0098765', 'Retirement - 0055501'];
const REGIONS = ['Americas', 'Europe', 'Asia Pacific', 'Middle East and Africa'];
const TIMEZONES = ['America/New_York', 'Europe/London', 'Asia/Singapore', 'Australia/Sydney'];

//------------------
// 1. Trade ticket
//------------------
const tradeTicket = hoistCmp.factory<InputLabFormsModel>(({model}) =>
    panel({
        title: 'Trade Ticket',
        icon: Icon.chartLine(),
        width: 520,
        testId: 'il:fm.trade',
        item: form({
            model: model.tradeForm,
            item: vbox({
                padding: true,
                items: [
                    formField({
                        field: 'side',
                        testId: 'il:fm.trade.side',
                        item: segmentedControl({options: ['Buy', 'Sell']})
                    }),
                    formField({
                        field: 'symbol',
                        testId: 'il:fm.trade.symbol',
                        item: select({options: SYMBOLS, enableFilter: true})
                    }),
                    hbox(
                        formField({
                            field: 'quantity',
                            width: 100,
                            testId: 'il:fm.trade.quantity',
                            item: numberInput({displayWithCommas: true})
                        }),
                        formField({
                            field: 'price',
                            width: 120,
                            testId: 'il:fm.trade.price',
                            item: numberInput({precision: 2})
                        }),
                        formField({
                            field: 'orderType',
                            flex: 1,
                            testId: 'il:fm.trade.orderType',
                            item: select({options: ['Market', 'Limit', 'Stop', 'Stop Limit']})
                        })
                    ),
                    hbox(
                        formField({
                            field: 'timeInForce',
                            inline: true,
                            flex: 1,
                            testId: 'il:fm.trade.timeInForce',
                            item: select({options: ['Day', 'GTC', 'IOC', 'FOK']})
                        }),
                        formField({
                            field: 'tradeDate',
                            inline: true,
                            flex: 1,
                            testId: 'il:fm.trade.tradeDate',
                            item: dateInput({valueType: 'localDate'})
                        })
                    ),
                    formField({
                        field: 'account',
                        testId: 'il:fm.trade.account',
                        item: picker({options: ACCOUNTS})
                    }),
                    formField({field: 'notes', testId: 'il:fm.trade.notes', item: textArea()})
                ]
            })
        }),
        bbar: [filler(), button({text: 'Cancel'}), button({text: 'Submit', intent: 'primary'})]
    })
);

//------------------
// 2. Profile and settings
//------------------
const profileForm = hoistCmp.factory<InputLabFormsModel>(({model}) =>
    panel({
        title: 'Profile',
        icon: Icon.user(),
        width: 440,
        testId: 'il:fm.profile',
        item: form({
            model: model.profileForm,
            item: vbox({
                padding: true,
                items: [
                    hbox(
                        formField({
                            field: 'firstName',
                            flex: 1,
                            testId: 'il:fm.profile.firstName',
                            item: textInput()
                        }),
                        formField({
                            field: 'lastName',
                            flex: 1,
                            testId: 'il:fm.profile.lastName',
                            item: textInput()
                        })
                    ),
                    formField({field: 'email', testId: 'il:fm.profile.email', item: textInput()}),
                    formField({
                        field: 'phone',
                        width: 180,
                        testId: 'il:fm.profile.phone',
                        item: textInput()
                    }),
                    formField({
                        field: 'role',
                        testId: 'il:fm.profile.role',
                        item: select({options: ['Analyst', 'Trader', 'Manager', 'Admin']})
                    }),
                    formField({
                        field: 'timezone',
                        testId: 'il:fm.profile.timezone',
                        item: select({options: TIMEZONES})
                    }),
                    formField({
                        field: 'notifications',
                        label: null,
                        testId: 'il:fm.profile.notifications',
                        item: switchInput({label: 'Email notifications'})
                    }),
                    formField({
                        field: 'darkMode',
                        label: null,
                        testId: 'il:fm.profile.darkMode',
                        item: switchInput({label: 'Dark mode'})
                    }),
                    formField({field: 'bio', testId: 'il:fm.profile.bio', item: textArea()}),
                    formField({
                        field: 'avatar',
                        testId: 'il:fm.profile.avatar',
                        item: iconPicker()
                    })
                ]
            })
        })
    })
);

//------------------
// 3. Grid filter bars
//------------------
const filterItems = (m: InputLabFormsModel, key: string) => [
    textInput({
        bind: 'search',
        model: m,
        placeholder: 'Search...',
        leftIcon: Icon.search(),
        enableClear: true,
        flex: 1,
        testId: `il:fm.${key}.search`
    }),
    select({
        bind: 'region',
        model: m,
        options: REGIONS,
        placeholder: 'Region',
        testId: `il:fm.${key}.region`
    }),
    dateInput({
        bind: 'fromDate',
        model: m,
        valueType: 'localDate',
        placeholder: 'From',
        testId: `il:fm.${key}.fromDate`
    }),
    dateInput({
        bind: 'toDate',
        model: m,
        valueType: 'localDate',
        placeholder: 'To',
        testId: `il:fm.${key}.toDate`
    }),
    picker({
        bind: 'status',
        model: m,
        options: ['Open', 'Filled', 'Cancelled'],
        testId: `il:fm.${key}.status`
    })
];

const filterBars = hoistCmp.factory<InputLabFormsModel>(({model}) =>
    vbox({
        width: 900,
        gap: true,
        items: [
            panel({
                title: 'Orders',
                height: 120,
                testId: 'il:fm.filterbar',
                tbar: filterItems(model, 'filterbar'),
                item: null
            }),
            panel({
                title: 'Orders (compact)',
                height: 100,
                testId: 'il:fm.filterbar-compact',
                tbar: toolbar({compact: true, items: filterItems(model, 'filterbar-compact')}),
                item: null
            }),
            panel({
                title: 'Orders',
                height: 80,
                testId: 'il:fm.header',
                headerItems: filterItems(model, 'header'),
                item: null
            })
        ]
    })
);

//------------------
// 4. Dialog form
//------------------
const dialogForm = hoistCmp.factory<InputLabFormsModel>(({model}) =>
    vbox({
        gap: true,
        items: [false, true].map(minimal =>
            panel({
                title: minimal ? 'Edit Account (minimal validation)' : 'Edit Account',
                icon: Icon.edit(),
                width: 480,
                testId: `il:fm.dialog${minimal ? '-minimal' : ''}`,
                item: form({
                    model: minimal ? model.dialogMinimalForm : model.dialogForm,
                    fieldDefaults: {inline: true, labelWidth: 110, minimal},
                    item: vbox({
                        padding: true,
                        items: [
                            formField({
                                field: 'accountName',
                                testId: `il:fm.dialog.accountName${minimal ? '-m' : ''}`,
                                item: textInput()
                            }),
                            formField({
                                field: 'region',
                                testId: `il:fm.dialog.region${minimal ? '-m' : ''}`,
                                item: select({options: REGIONS})
                            }),
                            formField({
                                field: 'limit',
                                width: 260,
                                testId: `il:fm.dialog.limit${minimal ? '-m' : ''}`,
                                item: numberInput({displayWithCommas: true})
                            }),
                            formField({
                                field: 'openDate',
                                testId: `il:fm.dialog.openDate${minimal ? '-m' : ''}`,
                                item: dateInput({valueType: 'localDate'})
                            }),
                            formField({
                                field: 'comment',
                                testId: `il:fm.dialog.comment${minimal ? '-m' : ''}`,
                                item: textArea()
                            })
                        ]
                    })
                }),
                bbar: [
                    filler(),
                    button({text: 'Cancel'}),
                    button({text: 'Save', intent: 'primary'})
                ]
            })
        )
    })
);

//------------------
// 5. Admin two-column form
//------------------
const adminForm = hoistCmp.factory<InputLabFormsModel>(({model}) =>
    panel({
        title: 'Config',
        icon: Icon.gear(),
        width: 760,
        testId: 'il:fm.admin',
        tbar: [
            filler(),
            switchInput({
                bind: 'adminReadonly',
                model,
                label: 'Read-only',
                testId: 'il:fm.admin.readonlyToggle'
            })
        ],
        item: form({
            model: model.adminForm,
            item: hbox({
                padding: true,
                gap: true,
                items: [
                    vbox({
                        flex: 1,
                        items: [
                            formField({
                                field: 'name',
                                testId: 'il:fm.admin.name',
                                item: textInput()
                            }),
                            formField({
                                field: 'groupName',
                                testId: 'il:fm.admin.groupName',
                                item: select({options: ['Default', 'Feature Flags', 'Limits']})
                            }),
                            formField({
                                field: 'valueType',
                                testId: 'il:fm.admin.valueType',
                                item: select({options: ['string', 'int', 'bool', 'json']})
                            }),
                            formField({
                                field: 'clientVisible',
                                label: null,
                                testId: 'il:fm.admin.clientVisible',
                                item: switchInput({label: 'Client visible'})
                            })
                        ]
                    }),
                    vbox({
                        flex: 1,
                        items: [
                            formField({
                                field: 'value',
                                height: 180,
                                testId: 'il:fm.admin.value',
                                item: jsonInput()
                            }),
                            formField({field: 'note', testId: 'il:fm.admin.note', item: textArea()})
                        ]
                    })
                ]
            })
        })
    })
);

//------------------
// Model
//------------------
class InputLabFormsModel extends HoistModel {
    @bindable accessor search = 'Pending';
    @bindable accessor region: string = null;
    @bindable accessor fromDate = LocalDate.get('2026-01-01');
    @bindable accessor toDate = LocalDate.get('2026-01-31');
    @bindable accessor status = 'Open';
    @bindable accessor adminReadonly = false;

    @managed tradeForm = new FormModel({
        fields: [
            {name: 'side', initialValue: 'Buy'},
            {name: 'symbol', initialValue: 'MSFT - Microsoft Corp.', rules: [required]},
            {name: 'quantity', displayName: 'Qty', initialValue: 25000},
            {name: 'price', initialValue: 412.35},
            {name: 'orderType', displayName: 'Order Type', initialValue: 'Stop Limit'},
            {name: 'timeInForce', displayName: 'TIF', initialValue: 'GTC'},
            {name: 'tradeDate', initialValue: LocalDate.get('2026-01-15')},
            {name: 'account', initialValue: 'Retirement - 0055501'},
            {name: 'notes', initialValue: 'Work the order through the close.'}
        ]
    });

    @managed profileForm = new FormModel({
        fields: [
            {name: 'firstName', initialValue: 'Alexandra'},
            {name: 'lastName', initialValue: 'Montgomery-Wright'},
            {name: 'email', initialValue: 'alexandra.montgomery-wright@example.com'},
            {name: 'phone', initialValue: '+1 (212) 555-0147'},
            {name: 'role', initialValue: 'Manager'},
            {name: 'timezone', initialValue: 'America/New_York'},
            {name: 'notifications', initialValue: true},
            {name: 'darkMode', initialValue: false},
            {name: 'bio', initialValue: 'Portfolio manager, fixed income.'},
            {name: 'avatar', initialValue: 'user'}
        ]
    });

    @managed dialogForm = this.createDialogForm();
    @managed dialogMinimalForm = this.createDialogForm();

    @managed adminForm = new FormModel({
        fields: [
            {name: 'name', initialValue: 'maxOrderNotional'},
            {name: 'groupName', initialValue: 'Limits'},
            {name: 'valueType', initialValue: 'json'},
            {name: 'clientVisible', initialValue: true},
            {name: 'value', initialValue: '{\n  "usd": 25000000,\n  "eur": 20000000\n}'},
            {name: 'note', initialValue: 'Per-order notional cap by currency.'}
        ]
    });

    constructor() {
        super();
        this.addReaction({
            track: () => this.adminReadonly,
            run: readonly => (this.adminForm.readonly = readonly)
        });
    }

    override onLinked() {
        // Show the dialog forms' validation errors.
        this.dialogForm.validateAsync();
        this.dialogMinimalForm.validateAsync();
    }

    private createDialogForm() {
        return new FormModel({
            fields: [
                {
                    name: 'accountName',
                    displayName: 'Account name',
                    initialValue: null,
                    rules: [required]
                },
                {name: 'region', initialValue: 'Europe'},
                {
                    name: 'limit',
                    initialValue: -5,
                    rules: [({value}) => (value < 0 ? 'Limit must be positive' : null)]
                },
                {
                    name: 'openDate',
                    displayName: 'Opened',
                    initialValue: LocalDate.get('2024-03-01')
                },
                {name: 'comment', initialValue: null}
            ]
        });
    }
}
