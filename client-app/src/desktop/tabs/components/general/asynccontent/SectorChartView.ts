import {categoryChart, CategoryChartModel} from '@xh/hoist/cmp/chart';
import type {LoadSpec} from '@xh/hoist/core';
import {creates, hoistCmp, HoistModel, managed, XH} from '@xh/hoist/core';
import {Store} from '@xh/hoist/data';
import {loadSectorRowsAsync, SECTOR_FIELDS} from '../../charts/CategoryChartData';

/**
 * The Playground's view. Only a dynamic `import()` loads this module, so the build gives it its
 * own chunk. The view loads its data in its model, as any other view does.
 */
export const sectorChartView = hoistCmp.factory({
    displayName: 'SectorChartView',
    model: creates(() => SectorChartViewModel),
    render() {
        return categoryChart();
    }
});

class SectorChartViewModel extends HoistModel {
    @managed store = new Store({fields: SECTOR_FIELDS, idSpec: () => XH.genId()});

    @managed chartModel = new CategoryChartModel({
        store: this.store,
        title: 'P&L by sector',
        categoryField: 'sector',
        type: 'bar',
        axes: [{id: 'pnl', format: {name: 'millions', precision: 0, label: true}}],
        series: [{id: 'pnl', field: 'pnl', colorBy: 'sign'}]
    });

    override async doLoadAsync(loadSpec: LoadSpec) {
        const rows = await loadSectorRowsAsync({loadSpec});
        if (!loadSpec.isStale) this.store.loadData(rows);
    }
}
