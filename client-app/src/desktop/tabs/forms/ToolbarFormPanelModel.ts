import {HoistModel, XH} from '@xh/hoist/core';
import {bindable} from '@xh/hoist/mobx';
import {FormModel} from '@xh/hoist/cmp/form';
import {numberIs, required} from '@xh/hoist/data';
import {LocalDate} from '@xh/hoist/utils/datetime';

export class ToolbarFormPanelModel extends HoistModel {
    /** Render every toolbar on the page in its compact variant. */
    @bindable accessor compact = false;

    /** Drives the bare switch in the ribbon toolbar. */
    @bindable accessor liveUpdates = true;

    orderFormModel = new FormModel({
        fields: [
            {name: 'symbol', rules: [required]},
            {name: 'quantity', rules: [required, numberIs({min: 1})]},
            {name: 'tradeDate', initialValue: LocalDate.today()},
            {name: 'side', initialValue: 'Buy'}
        ]
    });

    topFormModel = new FormModel({
        fields: [
            {name: 'buttonGroup1', initialValue: 'button2'},
            {name: 'bool1', rules: [required]}
        ]
    });

    bottomFormModel = new FormModel({
        fields: [
            {name: 'option1', initialValue: 'CA'},
            {name: 'option2'},
            {name: 'option3'},
            {name: 'option4'}
        ]
    });

    async submitOrderAsync() {
        const {orderFormModel} = this;
        if (!(await orderFormModel.validateAsync())) return;
        const {symbol, quantity, side} = orderFormModel.getData();
        XH.successToast(`${side} ${quantity} ${symbol}`);
    }
}
