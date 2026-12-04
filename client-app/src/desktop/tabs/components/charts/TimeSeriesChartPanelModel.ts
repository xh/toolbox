import {TimeSeriesChartModel} from '@xh/hoist/cmp/chart';
import type {ChartLegendSpec, ChartPointEvent, TimeSeriesChartConfig} from '@xh/hoist/cmp/chart';
import {HoistModel, type LoadSpec, managed, XH} from '@xh/hoist/core';
import {Store} from '@xh/hoist/data';
import {fmtDate, fmtNumber, fmtThousands} from '@xh/hoist/format';
import {Icon} from '@xh/hoist/icon';
import {bindable, bindableRef, observableRef} from '@xh/hoist/mobx';
import {LocalDate} from '@xh/hoist/utils/datetime';
import {isEmpty} from 'lodash';
import {loadPriceRowsAsync, PRICE_FIELDS} from './TimeSeriesData';

export class TimeSeriesChartPanelModel extends HoistModel {
    @bindableRef accessor symbols: string[] = [];
    @bindable accessor currentSymbols: string[] = [];

    // Config options, set from the options rail. A change builds a new chart model.
    @bindable accessor collapseGaps: boolean = true;
    @bindable accessor rebaseFrom: string = 'visibleStart';
    @bindable accessor legendPosition: ChartLegendSpec['position'] = 'bottom';

    /** Rows for the chart. Shared by each chart model this panel builds, so a rebuild keeps them. */
    @managed store = new Store({fields: PRICE_FIELDS, idSpec: () => XH.genId()});

    @managed @observableRef accessor chartModel: TimeSeriesChartModel = this.createChartModel();

    constructor() {
        super();
        this.addReaction(
            {
                track: () => this.currentSymbols,
                run: () => this.loadAsync()
            },
            {
                // Config keys other than series are fixed once a chart model is built. Build a
                // new one - the user's state comes back from persistence.
                track: () => [this.collapseGaps, this.rebaseFrom, this.legendPosition],
                run: () => {
                    XH.safeDestroy(this.chartModel);
                    this.chartModel = this.createChartModel();
                }
            }
        );
    }

    override async doLoadAsync(loadSpec: LoadSpec) {
        if (isEmpty(this.symbols)) {
            const symbols = await XH.portfolioService.getSymbolsAsync({loadSpec});
            this.symbols = symbols.slice(0, 8);
        }
        if (isEmpty(this.currentSymbols)) {
            this.currentSymbols = this.symbols.slice(0, 3);
            return; // The reaction to `currentSymbols` runs the load.
        }

        const rows = await loadPriceRowsAsync(this.currentSymbols, {loadSpec});
        if (loadSpec.isStale) return;
        this.store.loadData(rows);
    }

    private createChartModel(): TimeSeriesChartModel {
        return new TimeSeriesChartModel({
            ...this.priceChartConfig(),
            persistWith: {localStorageKey: 'toolboxTimeSeriesChart'},
            onPointClick: e => this.onPointClick(e),
            // A function receives the TimeSeriesChartModel, so items can read and act on it.
            contextMenu: (e, {model}) => [
                ...TimeSeriesChartModel.defaults.contextMenu,
                '-',
                {
                    text: 'Show visible range',
                    icon: Icon.calendar(),
                    actionFn: () => {
                        const {min, max} = model.visibleRange ?? {};
                        XH.toast({
                            message: `Showing ${fmtDate(min)} to ${fmtDate(max)}`,
                            icon: Icon.calendar()
                        });
                    }
                }
            ]
        });
    }

    /** The chart's config, from the shared store and the options in the info rail. */
    private priceChartConfig(): TimeSeriesChartConfig {
        const today = LocalDate.today();
        return {
            store: this.store,
            timeField: 'date',
            collapseGaps: this.collapseGaps,
            rebaseFrom: this.rebaseFrom,
            legend: {position: this.legendPosition},
            panes: [
                {id: 'price', size: 3},
                {id: 'volume', size: 1, title: 'Volume'}
            ],
            axes: [
                {
                    id: 'price',
                    pane: 'price',
                    format: v => String(fmtNumber(v, {precision: 0, asHtml: true}))
                },
                {
                    id: 'volume',
                    pane: 'volume',
                    format: v =>
                        String(
                            fmtThousands(v, {
                                precision: 0,
                                label: true,
                                labelCls: null,
                                asHtml: true
                            })
                        )
                }
            ],
            series: [
                {
                    id: 'close',
                    field: 'close',
                    axis: 'price',
                    splitBy: 'symbol',
                    lineWidth: 1.5,
                    format: v => String(fmtNumber(v, {precision: 2, asHtml: true}))
                },
                {
                    id: 'volume',
                    field: 'volume',
                    axis: 'volume',
                    type: 'column',
                    splitBy: 'symbol',
                    excludeFromRebase: true,
                    // Each symbol's volume shows and hides with its price line.
                    linkedTo: 'close',
                    highchartsConfig: {stacking: 'normal'}
                }
            ],
            rangePresets: ['mtd', 'prev3Months', 'prev6Months', 'ytd', 'prev12Months', 'all'],
            range: 'prev6Months',
            showNavigator: true,
            valueLines: [{axis: 'price', value: 100, label: 'Price target', color: 'positive'}],
            timeBands: [
                {
                    from: today.subtract(4, 'months').isoString,
                    to: today.subtract(3, 'months').isoString,
                    label: 'Earnings & guidance',
                    color: 'series4'
                }
            ],
            timeMarkers: [
                {date: today.subtract(6, 'weeks').isoString, label: 'Rebalance', color: 'neutral'}
            ]
        };
    }

    private onPointClick({splitValue, time, value, seriesId}: ChartPointEvent) {
        const isVolume = seriesId.startsWith('volume'),
            fmtValue = fmtNumber(value, {precision: isVolume ? 0 : 2});
        XH.toast({
            message: `${splitValue} on ${fmtDate(time)}: ${isVolume ? 'volume' : 'close'} ${fmtValue}`,
            icon: Icon.chartLine()
        });
    }
}
