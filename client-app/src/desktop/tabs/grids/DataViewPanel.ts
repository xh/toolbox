import {creates, hoistCmp, HoistModel, managed, XH} from '@xh/hoist/core';
import {bindable} from '@xh/hoist/mobx';
import {select} from '@xh/hoist/cmp/input';
import {Icon} from '@xh/hoist/icon';
import {filler} from '@xh/hoist/cmp/layout';
import {panel} from '@xh/hoist/desktop/cmp/panel';
import {storeFilterField} from '@xh/hoist/cmp/store';
import {dataView, DataViewModel} from '@xh/hoist/cmp/dataview';
import {wrapper} from '../../common/Wrapper';
import {dataViewItem} from './DataViewItem';
import {last, random, shuffle, take} from 'lodash';

export const dataViewPanel = hoistCmp.factory({
    model: creates(() => DataViewPanelModel),

    render({model}) {
        return wrapper({
            title: 'DataView',
            icon: Icon.addressCard(),
            description: [
                '`DataView` renders each store record as a custom "card" component rather than',
                'a row of columns, making it a good fit for richer, non-tabular layouts. It is',
                'backed by a `Grid` and `GridModel` under the hood, so it inherits grid',
                'features such as sorting, selection, and store binding while leaving the',
                'rendering of each item entirely up to the application.'
            ],
            links: [
                {
                    url: '$TB/client-app/src/desktop/tabs/grids/DataViewPanel.ts',
                    notes: 'This example.'
                },
                {
                    url: '$HR/cmp/grid/README.md',
                    text: 'Grid docs',
                    notes: 'Grid component guide that DataView builds on.'
                },
                {url: '$HR/cmp/dataview/DataView.ts', notes: 'Hoist component.'},
                {
                    url: '$HR/cmp/dataview/DataViewModel.ts',
                    notes: 'Hoist model for configuring and interacting with DataViews.'
                }
            ],
            children: panel({
                className: 'tb-dataview-panel',
                width: 600,
                height: '50vh',
                tbar: [
                    select({
                        bind: 'groupBy',
                        width: 140,
                        enableFilter: false,
                        enableClear: true,
                        placeholder: 'Ungrouped',
                        options: [
                            {value: 'city', label: 'By City'},
                            {value: 'performance', label: 'By Win/Lose'}
                        ]
                    }),
                    filler(),
                    storeFilterField()
                ],
                children: dataView()
            })
        });
    }
});

class DataViewPanelModel extends HoistModel {
    @bindable accessor groupBy: string = null;

    @managed
    dataViewModel = new DataViewModel({
        store: {
            fields: [
                {name: 'name', type: 'string'},
                {name: 'city', type: 'string'},
                {name: 'price', type: 'number'},
                {name: 'change', type: 'number'},
                {name: 'changePct', type: 'number'},
                {name: 'history', type: 'auto'},
                {name: 'performance', type: 'string'}
            ]
        },
        sortBy: 'name',
        emptyText: 'No companies found...',
        renderer: (v, {record}) => dataViewItem({record}),
        itemHeight: 70,
        rowClassFn: () => 'dataview-item',
        stripeRows: true
    });

    constructor() {
        super();
        this.addReaction({
            track: () => this.groupBy,
            run: groupBy => this.dataViewModel.setGroupBy(groupBy)
        });
    }

    override async doLoadAsync(loadSpec) {
        const {dataViewModel} = this,
            allCustomers = await XH.fetchJson({url: 'customer'}),
            customers = take(shuffle(allCustomers), 100);

        await dataViewModel.loadData(
            customers.map(it => {
                const history = randomPriceHistory(),
                    first = history[0],
                    price = last(history),
                    change = price - first;
                return {
                    id: it.id,
                    name: it.company,
                    city: it.city,
                    price,
                    change,
                    changePct: change / first,
                    history,
                    performance: change < 0 ? 'Losers' : 'Winners'
                };
            })
        );

        await dataViewModel.selectFirstAsync();
    }
}

/** A random walk of 30 closing prices, drifting up or down from a random start. */
function randomPriceHistory(): number[] {
    const drift = random(-0.01, 0.01),
        ret = [random(20, 400)];
    for (let i = 1; i < 30; i++) {
        ret.push(last(ret) * (1 + drift + random(-0.03, 0.03)));
    }
    return ret;
}
