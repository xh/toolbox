import {HoistModel, managed, XH} from '@xh/hoist/core';
import {GridModel} from '@xh/hoist/cmp/grid';
import {bindableRef, runInAction} from '@xh/hoist/mobx';
import {wait} from '@xh/hoist/promise';
import {cityCol, companyCol} from '../../core/columns/Demographics';
import {profitLossCol, tradeVolumeCol} from '../../core/columns/Trades';

export class GridPageModel extends HoistModel {
    @bindableRef accessor dateLoaded: Date = null;

    @managed
    gridModel: GridModel = new GridModel({
        persistWith: {sessionStorageKey: 'toolboxSampleGrid'},
        sortBy: ['profit_loss|desc|abs'],
        colChooserModel: true,
        onRowClicked: ({data: record}) => {
            const {id} = record;
            XH.appendRoute('gridDetail', {id});
        },
        columns: [
            {
                ...companyCol,
                pinned: true,
                hideable: false,
                width: 170,
                autosizeMaxWidth: 200,
                flex: null
            },
            {...cityCol},
            {...profitLossCol},
            {...tradeVolumeCol}
        ]
    });

    override async doLoadAsync(loadSpec) {
        await wait(500);
        const customers = await XH.fetchJson({url: 'customer'});
        this.gridModel.loadData(customers);
        runInAction(() => (this.dateLoaded = new Date()));
    }
}
