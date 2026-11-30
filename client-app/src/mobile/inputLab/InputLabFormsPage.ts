import {button} from '@xh/hoist/cmp/button';
import {form, FormModel} from '@xh/hoist/cmp/form';
import {filler, hbox, vbox} from '@xh/hoist/cmp/layout';
import {creates, hoistCmp, HoistModel, managed} from '@xh/hoist/core';
import {required} from '@xh/hoist/data';
import {formField} from '@xh/hoist/mobile/cmp/form';
import {buttonGroupInput, dateInput, select} from '@xh/hoist/mobile/cmp/input';
import {numberInput, switchInput, textArea, textInput} from '@xh/hoist/cmp/input';
import {panel} from '@xh/hoist/mobile/cmp/panel';
import {toolbar} from '@xh/hoist/mobile/cmp/toolbar';
import {LocalDate} from '@xh/hoist/utils/datetime';
import './InputLabPage.scss';

/**
 * Input States lab (mobile) - Forms. A trade ticket and a profile, written the way an app
 * developer would, relying on Hoist's input width defaults. Hidden route: /mobile/inputLabForms.
 * Each field carries `testId: 'il:fm.<form>.<field>'`.
 */
export const inputLabFormsPage = hoistCmp.factory({
    displayName: 'InputLabFormsPage',
    model: creates(() => InputLabFormsModel),

    render({model}) {
        return panel({
            title: 'Input Forms',
            className: 'tb-input-lab',
            scrollable: true,
            contentBoxProps: {padding: true},
            items: [tradeTicket({model}), profileForm({model})]
        });
    }
});

const SYMBOLS = ['AAPL - Apple Inc.', 'MSFT - Microsoft Corp.', 'NVDA - NVIDIA Corp.', 'TSLA'];

const tradeTicket = hoistCmp.factory<InputLabFormsModel>(({model}) =>
    panel({
        title: 'Trade Ticket',
        testId: 'il:fm.m-trade',
        item: form({
            model: model.tradeForm,
            item: vbox(
                formField({
                    field: 'side',
                    testId: 'il:fm.m-trade.side',
                    item: buttonGroupInput(
                        button({text: 'Buy', value: 'Buy'}),
                        button({text: 'Sell', value: 'Sell'})
                    )
                }),
                formField({
                    field: 'symbol',
                    testId: 'il:fm.m-trade.symbol',
                    item: select({options: SYMBOLS})
                }),
                hbox(
                    formField({
                        field: 'quantity',
                        flex: 1,
                        testId: 'il:fm.m-trade.quantity',
                        item: numberInput({displayWithCommas: true})
                    }),
                    formField({
                        field: 'price',
                        flex: 1,
                        testId: 'il:fm.m-trade.price',
                        item: numberInput({precision: 2})
                    })
                ),
                formField({
                    field: 'tradeDate',
                    testId: 'il:fm.m-trade.tradeDate',
                    item: dateInput({valueType: 'localDate'})
                }),
                formField({field: 'notes', testId: 'il:fm.m-trade.notes', item: textArea()})
            )
        }),
        bbar: toolbar(filler(), button({text: 'Submit', intent: 'primary'}))
    })
);

const profileForm = hoistCmp.factory<InputLabFormsModel>(({model}) =>
    panel({
        title: 'Profile',
        testId: 'il:fm.m-profile',
        item: form({
            model: model.profileForm,
            item: vbox(
                hbox(
                    formField({
                        field: 'firstName',
                        flex: 1,
                        testId: 'il:fm.m-profile.firstName',
                        item: textInput()
                    }),
                    formField({
                        field: 'lastName',
                        flex: 1,
                        testId: 'il:fm.m-profile.lastName',
                        item: textInput()
                    })
                ),
                formField({field: 'email', testId: 'il:fm.m-profile.email', item: textInput()}),
                formField({
                    field: 'phone',
                    width: 180,
                    testId: 'il:fm.m-profile.phone',
                    item: textInput()
                }),
                formField({
                    field: 'role',
                    testId: 'il:fm.m-profile.role',
                    item: select({options: ['Analyst', 'Trader', 'Manager', 'Admin']})
                }),
                formField({
                    field: 'notifications',
                    label: 'Email notifications',
                    testId: 'il:fm.m-profile.notifications',
                    item: switchInput()
                }),
                formField({field: 'bio', testId: 'il:fm.m-profile.bio', item: textArea()})
            )
        })
    })
);

class InputLabFormsModel extends HoistModel {
    @managed tradeForm = new FormModel({
        fields: [
            {name: 'side', initialValue: 'Buy'},
            {name: 'symbol', initialValue: 'MSFT - Microsoft Corp.', rules: [required]},
            {name: 'quantity', displayName: 'Qty', initialValue: 25000},
            {name: 'price', initialValue: 412.35},
            {name: 'tradeDate', initialValue: LocalDate.get('2026-01-15')},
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
            {name: 'notifications', initialValue: true},
            {name: 'bio', initialValue: 'Portfolio manager, fixed income.'}
        ]
    });
}
