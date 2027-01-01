import {CategoryChartModel} from '@xh/hoist/cmp/chart';
import type {CategoryChartConfig, ChartLegendSpec, ChartPointEvent} from '@xh/hoist/cmp/chart';
import {HoistModel, type LoadSpec, managed, XH} from '@xh/hoist/core';
import {Store} from '@xh/hoist/data';
import type {FormatRef} from '@xh/hoist/format';
import {fmtNumber} from '@xh/hoist/format';
import {Icon} from '@xh/hoist/icon';
import {bindable, observableRef} from '@xh/hoist/mobx';
import {isFinite, uniq} from 'lodash';
import {loadSectorRowsAsync, SECTOR_FIELDS} from './CategoryChartData';

export type CategoryView = 'columns' | 'bars' | 'pie' | 'waterfall';
export type CategoryStacking = 'none' | 'normal' | 'percent';

export class CategoryChartPanelModel extends HoistModel {
    /** Which chart to draw. Each view is a different config, so a change builds a new model. */
    @bindable accessor view: CategoryView = 'columns';
    @bindable accessor stacking: CategoryStacking = 'normal';
    @bindable accessor splitByFund: boolean = true;
    @bindable accessor colorBySign: boolean = false;
    @bindable accessor legendPosition: ChartLegendSpec['position'] = 'bottom';
    @bindable accessor useCategoryColors: boolean = false;

    /** Rows for the chart. Shared by each chart model this panel builds, so a rebuild keeps them. */
    @managed store = new Store({fields: SECTOR_FIELDS, idSpec: () => XH.genId()});

    @managed @observableRef accessor chartModel: CategoryChartModel = this.createChartModel();

    get hasStacking(): boolean {
        return this.view === 'columns' || this.view === 'bars';
    }

    /** True if the return line is on screen - user state, set with show/hideSeries(). */
    get showReturn(): boolean {
        return this.chartModel.resolvedSeries.some(it => it.id === 'ret' && !it.hidden);
    }

    setShowReturn(show: boolean) {
        if (show) {
            this.chartModel.showSeries('ret');
        } else {
            this.chartModel.hideSeries('ret');
        }
    }

    constructor() {
        super();
        this.addReaction(
            {
                // Config keys other than series are fixed once a chart model is built. Build a
                // new one - the user's state comes back from persistence.
                track: () => [
                    this.view,
                    this.stacking,
                    this.splitByFund,
                    this.legendPosition,
                    this.useCategoryColors
                ],
                run: () => {
                    XH.safeDestroy(this.chartModel);
                    this.chartModel = this.createChartModel();
                }
            },
            {
                // A series change applies to the live model, with a series method.
                track: () => this.colorBySign,
                run: colorBySign => {
                    if (!this.hasStacking) return;
                    this.chartModel.updateSeries('pnl', {colorBy: colorBySign ? 'sign' : null});
                }
            }
        );
    }

    override async doLoadAsync(loadSpec: LoadSpec) {
        const rows = await loadSectorRowsAsync({loadSpec});
        if (loadSpec.isStale) return;
        this.store.loadData(rows);
    }

    private createChartModel(): CategoryChartModel {
        return new CategoryChartModel({
            ...this.buildConfig(),
            persistWith: {sessionStorageKey: 'toolboxCategoryChart'},
            onPointClick: e => this.onPointClick(e),
            // A function receives the CategoryChartModel, so items can read and act on it.
            contextMenu: (e, {model}) => [
                ...CategoryChartModel.defaults.contextMenu,
                '-',
                {
                    text: 'Export data as sector-pnl.csv',
                    icon: Icon.fileCsv(),
                    actionFn: () => model.localExportAsync('sector-pnl', 'csv')
                }
            ]
        });
    }

    private onPointClick({category, splitValue, value}: ChartPointEvent) {
        const target = splitValue ? `${splitValue} in ${category}` : category;
        XH.toast({
            message: `${target}: ${fmtNumber(value / 1_000_000, {precision: 1, asHtml: true})}m`,
            icon: Icon.chartBar()
        });
    }

    /**
     * Shades of one blue for the pie, from full strength to pale, by sector in store order. Set
     * with `categoryColors`, which takes any CSS color, keyed by category label.
     */
    private sectorShades(): Record<string, string> {
        const sectors = uniq(
                this.store.records
                    .filter(it => isFinite(it.data.grossMktVal))
                    .map(it => it.data.sector)
            ),
            step = sectors.length > 1 ? 65 / (sectors.length - 1) : 0;
        return Object.fromEntries(
            sectors.map((sector, idx) => [
                sector,
                `color-mix(in oklch, var(--xh-blue) ${Math.round(100 - idx * step)}%, var(--xh-bg))`
            ])
        );
    }

    /** The chart's config, from the shared store and the controls. */
    private buildConfig(): CategoryChartConfig {
        const {store, view, splitByFund, colorBySign, legendPosition, useCategoryColors} = this,
            legend = {position: legendPosition},
            pnlFormat: FormatRef = {name: 'millions', precision: 1, label: true};

        if (view === 'pie') {
            return {
                store,
                title: 'Gross exposure by sector',
                categoryField: 'sector',
                type: 'pie',
                legend,
                series: [{id: 'exposure', field: 'grossMktVal', format: pnlFormat}],
                ...(useCategoryColors ? {categoryColors: this.sectorShades()} : {})
            };
        }

        if (view === 'waterfall') {
            return {
                store,
                title: 'P&L attribution by sector',
                categoryField: 'step',
                categoryTitle: 'Sector',
                type: 'waterfall',
                legend,
                axes: [{id: 'pnl', title: 'P&L', format: pnlFormat}],
                series: [
                    {
                        id: 'attribution',
                        field: 'contribution',
                        colorBy: 'sign',
                        intermediateSumField: 'isSubtotal',
                        sumField: 'isTotal'
                    }
                ]
            };
        }

        const stacking = this.stacking === 'none' ? null : this.stacking;
        return {
            store,
            title: 'P&L by sector',
            subtitle: splitByFund ? 'Split by fund' : null,
            categoryField: 'sector',
            type: view === 'bars' ? 'bar' : 'column',
            legend,
            axes: [
                {id: 'pnl', title: 'P&L', format: pnlFormat},
                {
                    id: 'ret',
                    title: 'Return on gross',
                    side: 'right',
                    format: {name: 'percent', precision: 1}
                }
            ],
            series: [
                {
                    id: 'pnl',
                    axis: 'pnl',
                    ...(splitByFund ? {field: 'fundPnl', splitBy: 'fund'} : {field: 'pnl'}),
                    ...(colorBySign ? {colorBy: 'sign'} : {})
                },
                {
                    id: 'ret',
                    field: 'sectorReturn',
                    axis: 'ret',
                    type: 'line',
                    color: 'neutral',
                    dashStyle: 'dash'
                }
            ],
            ...(stacking ? {stacking} : {}),
            valueLines: [{axis: 'pnl', value: 10_000_000, label: 'Target', color: 'positive'}]
        };
    }
}
