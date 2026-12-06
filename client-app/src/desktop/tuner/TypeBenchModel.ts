import {FormModel} from '@xh/hoist/cmp/form';
import {GridModel} from '@xh/hoist/cmp/grid';
import type {SizingMode} from '@xh/hoist/core';
import {HoistModel, managed, XH} from '@xh/hoist/core';
import {required} from '@xh/hoist/data';
import {companyCol} from '../../core/columns/Demographics';
import {profitLossCol, tradeDateCol, tradeVolumeCol} from '../../core/columns/Trades';

export const BENCH_MODES: SizingMode[] = ['tiny', 'compact', 'standard', 'large'];

/**
 * Model for the Type Bench, a dev-only page that shows the four grid sizing modes side by side,
 * with controls and text roles under them. Use it with the Type Tuner.
 */
export class TypeBenchModel extends HoistModel {
    @managed
    gridModels: GridModel[] = BENCH_MODES.map(
        sizingMode =>
            new GridModel({
                sizingMode,
                store: {idSpec: 'id'},
                sortBy: 'profit_loss|desc|abs',
                emptyText: 'No trades found.',
                autosizeOptions: {mode: 'managed'},
                // No flex or minimum widths, so each column fits its text and a denser mode
                // visibly takes less room.
                columns: [
                    {field: 'id', hidden: true},
                    {...companyCol, flex: null, minWidth: null},
                    profitLossCol,
                    tradeVolumeCol,
                    tradeDateCol
                ]
            })
    );

    @managed
    formModel = new FormModel({
        fields: [
            {name: 'company', displayName: 'Company', rules: [required]},
            {name: 'city', displayName: 'City', initialValue: 'Brooklyn'}
        ]
    });

    constructor() {
        super();
        // A pick changes text size and padding, so fit the columns again.
        this.addReaction({
            track: () => {
                const tuner = window['xhTypeTuner'];
                return [tuner?.picks, tuner?.showTuned];
            },
            run: () => this.autosizeAsync(),
            delay: 500
        });
    }

    /** Fit the columns once any font that a pick loads is ready. */
    async autosizeAsync() {
        await document.fonts.ready;
        await Promise.all(this.gridModels.map(it => it.autosizeAsync()));
    }

    override async doLoadAsync() {
        const {trades} = await XH.fetchJson({url: 'trade'});
        this.gridModels.forEach(it => it.loadData(trades.slice(0, 60)));
        await this.formModel.validateAsync();
    }
}
