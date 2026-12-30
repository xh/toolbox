import {XYChartModel} from '@xh/hoist/cmp/chart';
import type {ChartPointEvent, XYChartConfig} from '@xh/hoist/cmp/chart';
import {HoistModel, type LoadSpec, managed, type PlainObject, XH} from '@xh/hoist/core';
import {Store} from '@xh/hoist/data';
import type {FormatRef} from '@xh/hoist/format';
import {fmtNumber, fmtPercent} from '@xh/hoist/format';
import {Icon} from '@xh/hoist/icon';
import {bindable, observableRef} from '@xh/hoist/mobx';
import {sampleSize} from 'lodash';
import {loadDailyChangeRowsAsync, loadSymbolRowsAsync, XY_FIELDS} from './XYChartData';

export type XYView = 'riskReturn' | 'bubble' | 'daily';

export class XYChartPanelModel extends HoistModel {
    /** Which chart to draw. Each view is a different config, so a change builds a new model. */
    @bindable accessor view: XYView = 'riskReturn';
    @bindable accessor showLabels: boolean = false;
    @bindable accessor logX: boolean = false;
    @bindable accessor showFit: boolean = true;

    /** Rows for the chart. Shared by each chart model this panel builds, so a rebuild keeps them. */
    @managed store = new Store({fields: XY_FIELDS, idSpec: () => XH.genId()});

    @managed @observableRef accessor chartModel: XYChartModel = this.createChartModel();

    /** Every row loaded, so "Sample rows" can load a subset and "Reload" can restore them. */
    private allRows: PlainObject[] = [];

    constructor() {
        super();
        this.addReaction(
            {
                // Config keys other than series are fixed once a chart model is built. Build a
                // new one - the user's state comes back from persistence.
                track: () => [this.view, this.showLabels, this.logX],
                run: () => {
                    XH.safeDestroy(this.chartModel);
                    this.chartModel = this.createChartModel();
                }
            },
            {
                // A series change applies to the live model, with a series method.
                track: () => this.showFit,
                run: showFit => {
                    if (this.view !== 'riskReturn') return;
                    if (showFit) {
                        this.chartModel.addSeries(FIT_SERIES);
                    } else {
                        this.chartModel.removeSeries('fit');
                    }
                }
            }
        );
    }

    override async doLoadAsync(loadSpec: LoadSpec) {
        const [symbolRows, dailyRows] = await Promise.all([
            loadSymbolRowsAsync({loadSpec}),
            loadDailyChangeRowsAsync({loadSpec})
        ]);
        if (loadSpec.isStale) return;
        this.allRows = [...symbolRows, ...dailyRows];
        this.store.loadData(this.allRows);
    }

    /** Load a random half of the rows, to show how a load replaces the points on screen. */
    sampleRows() {
        this.store.loadData(sampleSize(this.allRows, Math.ceil(this.allRows.length / 2)));
    }

    private createChartModel(): XYChartModel {
        return new XYChartModel({
            ...this.buildConfig(),
            persistWith: {sessionStorageKey: 'toolboxXYChart'},
            onPointClick: e => this.onPointClick(e)
        });
    }

    private onPointClick({record, x, value, size}: ChartPointEvent) {
        const name = record?.data.symbol ?? 'Point',
            millions = (v: number) => `${fmtNumber(v / 1_000_000, {precision: 1, asHtml: true})}m`,
            pct = (v: number) => fmtPercent(v, {precision: 1, asHtml: true}),
            parts = {
                riskReturn: [`${millions(x)} gross`, `${pct(value)} return`],
                bubble: [`${pct(x)} return`, `${millions(value)} P&L`, `${millions(size)} gross`],
                daily: [`${pct(value)} change`]
            }[this.view];
        XH.toast({
            message: `${name}: ${parts.filter(Boolean).join(', ')}`,
            icon: Icon.chartLine()
        });
    }

    /** The chart's config, from the shared store and the controls. */
    private buildConfig(): XYChartConfig {
        const {store, view, showLabels, logX} = this,
            millions: FormatRef = {name: 'millions', precision: 1, label: true},
            pct: FormatRef = {name: 'percent', precision: 1};

        if (view === 'daily') {
            return {
                store,
                title: 'Daily price change',
                subtitle: 'One point per day and symbol, on a date axis',
                xField: 'date',
                labelField: 'symbol',
                axes: [{id: 'change', format: {name: 'percent', precision: 1}}],
                series: [{id: 'change', field: 'change', splitBy: 'symbol', marker: {radius: 3}}],
                valueLines: [{value: 0}]
            };
        }

        if (view === 'bubble') {
            return {
                store,
                title: 'P&L against return, sized by exposure',
                xField: 'ret',
                xAxis: {format: pct},
                labelField: 'symbol',
                axes: [{id: 'pnl', format: millions}],
                series: [
                    {
                        id: 'symbols',
                        type: 'bubble',
                        field: 'pnl',
                        sizeField: 'gross',
                        sizeFormat: millions,
                        splitBy: 'region',
                        showLabels
                    }
                ],
                valueLines: [{value: 0}],
                xLines: [{value: 0}]
            };
        }

        return {
            store,
            title: 'Return against exposure',
            subtitle: 'One point per symbol, with a fitted line',
            xField: 'gross',
            xAxis: {format: millions, ...(logX ? {type: 'logarithmic'} : {})},
            labelField: 'symbol',
            axes: [{id: 'ret', title: 'Return', format: pct}],
            series: [
                {id: 'symbols', field: 'ret', splitBy: 'sector', showLabels},
                ...(this.showFit ? [FIT_SERIES] : [])
            ],
            valueLines: [{value: 0, label: 'Break even'}],
            xLines: [{value: 50_000_000, label: 'Large position', color: 'negative'}]
        };
    }
}

const FIT_SERIES = {
    id: 'fit',
    type: 'line' as const,
    field: 'fit',
    name: 'Fitted line',
    color: 'neutral',
    dashStyle: 'dash' as const,
    marker: {radius: 2}
};
