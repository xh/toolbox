import {DataViewModel} from '@xh/hoist/cmp/dataview';
import {span, vbox} from '@xh/hoist/cmp/layout';
import {HoistModel, managed, XH} from '@xh/hoist/core';
import {shuffle, take} from 'lodash';

export class DataViewTestModel extends HoistModel {
    @managed
    dataViewModel = new DataViewModel({
        store: {
            fields: ['company', 'city']
        },
        renderer: (v, {record}) => vbox(span(record.data.company), span(record.data.city)),
        itemHeight: 70,
        stripeRows: true,
        groupBy: 'city',
        groupRowHeight: 25
    });

    override async doLoadAsync(loadSpec) {
        const {dataViewModel} = this,
            allCustomers = await XH.fetchJson({url: 'customer'}),
            customers = take(shuffle(allCustomers), 100);

        await dataViewModel.loadData(customers);
    }
}
