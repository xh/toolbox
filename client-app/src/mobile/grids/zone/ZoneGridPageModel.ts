import {HoistModel, managed, XH} from '@xh/hoist/core';
import {bindableRef, runInAction} from '@xh/hoist/mobx';
import {ZoneGridModel} from '@xh/hoist/cmp/zoneGrid';
import {wait} from '@xh/hoist/promise';
import {activeCol} from '../../../core/columns/General';
import {cityCol, companyCol} from '../../../core/columns/Demographics';
import {
    profitLossCol,
    tradeDateCol,
    tradeVolumeCol,
    winLoseCol
} from '../../../core/columns/Trades';

export class ZoneGridPageModel extends HoistModel {
    @bindableRef accessor dateLoaded: Date = null;

    @managed
    zoneGridModel: ZoneGridModel = new ZoneGridModel({
        persistWith: {sessionStorageKey: 'toolboxSampleZoneGrid'},
        sortBy: 'profit_loss|desc|abs',
        zoneMapperModel: true,
        onRowClicked: ({data: record}) => {
            const {id} = record;
            XH.appendRoute('gridDetail', {id});
        },
        store: {
            processRawData: r => {
                const pnl = r.profit_loss;
                return {
                    winLose: pnl > 0 ? 'Winner' : pnl < 0 ? 'Loser' : 'Flat',
                    ...r
                };
            }
        },
        columns: [
            companyCol,
            winLoseCol,
            cityCol,
            profitLossCol,
            {...tradeVolumeCol, headerName: 'Vol'},
            tradeDateCol,
            activeCol
        ],
        mappings: {
            tl: 'company',
            tr: 'profit_loss',
            bl: ['city', 'trade_date'],
            br: {field: 'trade_volume', showLabel: true}
        },
        limits: {
            tl: {min: 1, max: 1, only: ['company', 'city']},
            tr: {max: 1},
            bl: {max: 4},
            br: {max: 1}
        }
    });

    override async doLoadAsync() {
        await wait(500);
        const {trades} = await XH.fetchJson({url: 'trade'});
        this.zoneGridModel.loadData(trades);
        runInAction(() => (this.dateLoaded = new Date()));
    }
}
