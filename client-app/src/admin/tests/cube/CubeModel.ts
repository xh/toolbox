import type {PlainObject} from '@xh/hoist/core';
import {HoistModel, managed, XH} from '@xh/hoist/core';
import {
    Cube,
    KeyedUniqueAggregator,
    MaxByAggregator,
    MinByAggregator,
    WeightedAverageAggregator
} from '@xh/hoist/data';
import {fmtThousands} from '@xh/hoist/format';
import {observableRef} from '@xh/hoist/mobx';
import {map, sortBy, times, uniq} from 'lodash';
import {SECONDS} from '@xh/hoist/utils/datetime';
import {snapToZero} from '@xh/hoist/utils/js';
import {ytdReturns} from '../../../desktop/tabs/grids/PositionCube';
import {PctTotalAggregator} from './PctTotalAggregator';
import type {CubeTestModel} from './CubeTestModel';

export class CubeModel extends HoistModel {
    @managed @observableRef accessor cube: Cube;
    @managed orders: PlainObject[] = [];

    parent: CubeTestModel;

    // Plain setInterval rather than Timer - sub-second rates fall below Timer's 500ms floor.
    private updateIntervalId = null;
    private streamInFlight = false;

    constructor(parent) {
        super();
        this.parent = parent;
        this.cube = this.createCube();

        this.addReaction({
            track: () => parent.updateFreq,
            run: freq => this.restartUpdateStream(freq)
        });
    }

    private restartUpdateStream(freq: number) {
        clearInterval(this.updateIntervalId);
        this.updateIntervalId =
            freq > 0 ? setInterval(() => this.streamChangesAsync(), freq * SECONDS) : null;
    }

    override destroy() {
        clearInterval(this.updateIntervalId);
        super.destroy();
    }

    override async doLoadAsync(loadSpec) {
        const LTM = this.parent.loadTimesModel,
            {recordMultiplier} = this.parent;
        let orders = [];

        // Timed as one action, with the fetch as its own leg. Tag resolved once the count is known.
        await LTM.withLoadTime(
            () => `Loaded ${fmtThousands(orders.length)}k orders in Cube`,
            async () => {
                await LTM.withFetchTime('Fetch orders', async () => {
                    orders = await XH.portfolioService.getAllOrdersAsync({loadSpec});
                    const fundValues = this.createFundValues(orders);
                    orders.forEach(it => {
                        Object.assign(it, fundValues.get(it.fund));
                        it.pctCommission = it.avgCommission = it.commission;
                        it.maxConfidence = it.minConfidence = it.confidence;
                        it.maxCommSymbol = it.minCommSymbol = it.symbol;
                        // Reuse digest - order times are stable within a server-side portfolio
                        it.rev = it.time;
                    });
                });

                // Replicate to stress-test at scale - same dimension values, fresh unique ids.
                if (recordMultiplier > 1) {
                    const base = orders;
                    orders = [...base];
                    for (let k = 1; k < recordMultiplier; k++) {
                        base.forEach(o => orders.push({...o, id: `${o.id}~r${k}`}));
                    }
                }

                await this.cube.loadDataAsync(orders, {asOf: Date.now()});
                await this.cube.loadExternalAggregatesAsync(ytdReturns(orders));
            }
        );

        this.orders = orders;
    }

    // Fund-level values by fund, as a separate fund feed would send them - copied onto each order
    // before loading, so each order carries its fund's values.
    private createFundValues(orders: PlainObject[]): Map<string, PlainObject> {
        const funds = sortBy(uniq(map(orders, 'fund')));
        return new Map(
            funds.map((fund, idx) => [
                fund,
                {
                    fundNav: (idx + 1) * 250_000_000,
                    fundLeverage: 1 + (idx % 4) * 0.5,
                    fundManager: FUND_MANAGERS[idx % FUND_MANAGERS.length]
                }
            ])
        );
    }

    private createCube() {
        const isInstrument = (dim, val, appliedDims) => {
            return !!appliedDims['symbol'];
        };

        return new Cube({
            idSpec: 'id',
            store: {
                digestSpec: 'rev',
                experimental: {maxPatchRatio: this.parent.maxPatchRatio}
            },
            fields: [
                {name: 'symbol', isDimension: true},
                {name: 'sector', isDimension: true},
                {name: 'model', isDimension: true},
                {name: 'fund', isDimension: true},
                {name: 'region', isDimension: true},
                {name: 'trader', isDimension: true},
                {name: 'dir', displayName: 'Direction', isDimension: true},

                {
                    name: 'quantity',
                    shortDisplayName: 'Qty',
                    aggregator: 'SUM',
                    canAggregateFn: isInstrument
                },
                {
                    name: 'price',
                    aggregator: new WeightedAverageAggregator('quantity'),
                    canAggregateFn: isInstrument
                },

                {name: 'commission', aggregator: 'SUM'},
                {name: 'avgCommission', displayName: 'Avg Comm', aggregator: 'AVG'},
                {name: 'pctCommission', aggregator: new PctTotalAggregator()},
                {name: 'orderCount', displayName: '# Orders', aggregator: 'LEAF_COUNT'},
                // Derived at each leaf, then summed.
                {
                    name: 'notional',
                    type: 'number',
                    aggregator: 'SUM',
                    dependsOn: ['quantity', 'price'],
                    deriveFn: d => Math.abs(d.quantity) * d.price
                },
                // Derived on every row and pivot cell from that row's sums. A total that updates take
                // back to zero can keep a rounding remainder, so anything under a cent counts as zero
                // and the ratio reads as null.
                {
                    name: 'commissionBps',
                    displayName: 'Comm (bps)',
                    type: 'number',
                    aggregator: 'DERIVED',
                    dependsOn: ['commission', 'notional'],
                    deriveFn: d => (d.commission / snapToZero(d.notional, 0.01)) * 10000
                },

                {name: 'maxConfidence', aggregator: 'MAX'},
                {name: 'minConfidence', aggregator: 'MIN'},
                {name: 'time', aggregator: 'MAX'},

                // Symbol of the order with the highest and lowest commission - updated in place
                // as streamed commission changes move the choice.
                {
                    name: 'maxCommSymbol',
                    displayName: 'Max Comm Symbol',
                    aggregator: new MaxByAggregator('commission')
                },
                {
                    name: 'minCommSymbol',
                    displayName: 'Min Comm Symbol',
                    aggregator: new MinByAggregator('commission')
                },

                // Fund-level values copied onto each order - each fund counts once, however many
                // orders it holds. NAV sums across funds, leverage takes the highest, and the
                // manager shows only where a row's orders are all in one fund.
                {
                    name: 'fundNav',
                    displayName: 'Fund NAV',
                    aggregator: new KeyedUniqueAggregator({
                        keyFields: ['fund'],
                        acrossKeys: 'SUM'
                    })
                },
                {
                    name: 'fundLeverage',
                    aggregator: new KeyedUniqueAggregator({
                        keyFields: ['fund'],
                        acrossKeys: 'MAX'
                    })
                },
                {
                    name: 'fundManager',
                    aggregator: new KeyedUniqueAggregator({
                        keyFields: ['fund'],
                        useNonStructuralKey: true
                    })
                },

                // Reported for the firm, each fund, trader and fund's trader sleeve, keyed by
                // those dimension values - null on any other group.
                {name: 'ytdReturn', displayName: 'YTD RoR', aggregator: 'EXTERNAL'}
            ]
        });
    }

    // Skip ticks that arrive while a prior update is still applying, as Timer would have done.
    private async streamChangesAsync() {
        const {orders} = this;
        if (!orders.length || this.streamInFlight) return;
        const {updateCount, loadTimesModel: LTM} = this.parent;
        const updates = times(updateCount, () => {
            const random = Math.floor(Math.random() * orders.length),
                order = orders[random];

            const newCom = order.commission * (1 + (0.5 - Math.random()) * 0.5);

            order.commission = newCom;
            order.pctCommission = order.avgCommission = newCom;
            order.rev++;

            return order;
        });

        this.streamInFlight = true;
        try {
            await LTM.withLoadTime(`Updated ${updateCount} orders in Cube`, async () => {
                await this.cube.updateDataAsync(updates, {asOf: Date.now()});
            });
        } finally {
            this.streamInFlight = false;
        }
    }
}

const FUND_MANAGERS = ['Adams', 'Baker', 'Chen', 'Diaz'];
