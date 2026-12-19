import {createRef} from 'react';
import type {ColumnOrGroupSpec, ColumnRenderer, ColumnSpec, GridConfig} from '@xh/hoist/cmp/grid';
import {GridModel} from '@xh/hoist/cmp/grid';
import {GroupingChooserModel} from '@xh/hoist/cmp/grouping';
import {br, div, filler, fragment, hbox, vbox} from '@xh/hoist/cmp/layout';
import {HoistModel, managed, XH} from '@xh/hoist/core';
import {actionCol, calcActionColWidth} from '@xh/hoist/desktop/cmp/grid';
import {fmtDate, fmtMillions, fmtNumber} from '@xh/hoist/format';
import {Icon} from '@xh/hoist/icon';
import {observable, runInAction} from '@xh/hoist/mobx';
import type {StoreRecord} from '@xh/hoist/data';
import {isEmpty} from 'lodash';
import './SampleGrid.scss';
import {activeCol} from '../../../core/columns/General';
import {cityCol, companyCol} from '../../../core/columns/Demographics';
import {
    dayOfWeekCol,
    profitLossCol,
    profitLossRenderer,
    tradeDateCol,
    tradeDateRenderer,
    tradeVolumeCol,
    tradeVolumeRenderer,
    winLoseCol
} from '../../../core/columns/Trades';

/** How the trade columns turn values into cell content - see `SampleGridModel.cellFormatting`. */
export type CellFormatting = 'textRenderer' | 'renderer';

export class SampleGridModel extends HoistModel {
    /**
     * 'textRenderer' to show the Volume, P&L and Date columns as plain text cells, through their
     * `Column.textRenderer`. 'renderer' to show them through renderers with the same options, as a
     * React component per cell. Both should look identical. Change it with `setCellFormatting`.
     */
    @observable accessor cellFormatting: CellFormatting = 'textRenderer';

    panelRef = createRef<HTMLDivElement>();

    private columnAnimationPaused = false;

    viewDetailsAction = {
        text: 'View Details',
        icon: Icon.search(),
        testId: 'view-details-action',
        tooltip: 'View details on the selected company',
        recordsRequired: 1,
        displayFn: ({record}) =>
            record ? {tooltip: `View details for ${record.data.company}`} : null,
        actionFn: ({record}) => this.showInfoToast(record)
    };

    terminateAction = {
        text: 'Terminate',
        icon: Icon.skull({intent: 'danger'}),
        testId: 'terminate-action',
        intent: 'danger',
        tooltip: 'Terminate this company.',
        recordsRequired: 1,
        actionFn: ({record}) => this.showTerminateToast(record),
        displayFn: ({record}) => {
            if (!record) return null;
            if (record.data.city === 'New York') {
                return {
                    disabled: true,
                    tooltip: 'New York companies cannot be terminated at this time.'
                };
            }

            return {
                tooltip: `Terminate ${record.data.company}`
            };
        },
        items: [
            {
                text: 'via Hostile Takeover',
                tooltip:
                    'This will send an aggressive sounding hostile takeover letter to their board.',
                recordsRequired: 1,
                actionFn: ({record}) => this.showTerminateToast(record, 'hostile takeover')
            },
            {
                text: 'via Friendly Merger Proposal',
                tooltip: 'Try this first.',
                recordsRequired: 1,
                items: [
                    {
                        text: 'over Lunch',
                        tooltip: 'This will send a lunch invitation to their CEO.',
                        recordsRequired: 1,
                        actionFn: ({record}) =>
                            this.showTerminateToast(record, 'friendly merger proposal during lunch')
                    },
                    {
                        text: 'at Golf',
                        tooltip: 'This will send a golf outing invitation to their CEO.',
                        recordsRequired: 1,
                        actionFn: ({record}) =>
                            this.showTerminateToast(record, 'friendly merger proposal during golf')
                    }
                ]
            }
        ]
    };

    @managed gridModel: GridModel;
    @managed groupingChooserModel: GroupingChooserModel;

    constructor({gridConfig}: {gridConfig?: Partial<GridConfig>} = {}) {
        super();

        this.gridModel = new GridModel({
            selModel: {mode: 'multiple'},
            sortBy: 'profit_loss|desc|abs',
            emptyText: 'No records found...',
            colChooserModel: true,
            enableExport: true,
            exportOptions: {
                columns: ['id', 'company', 'VISIBLE'],
                filename: 'hoist-sample-export',
                track: true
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
            contextMenu: [
                // A heading's displayFn gets the same ActionFnData as the actions beside it, so it
                // can name the clicked record. Falls back to its static text over empty space.
                {
                    heading: 'Company',
                    displayFn: ({record}) => (record ? {heading: record.data.company} : null)
                },
                this.viewDetailsAction,
                this.terminateAction,

                // Hidden unless more than one row is selected - taking its heading with it, since
                // headings left with no items below them are dropped.
                {heading: 'Selection'},
                {
                    text: 'Compare Selected',
                    icon: Icon.balanceScale(),
                    displayFn: ({selectedRecords}) => ({hidden: selectedRecords.length < 2}),
                    actionFn: ({selectedRecords}) => this.showCompareToast(selectedRecords)
                },

                {heading: 'Grid'},
                ...GridModel.defaults.contextMenu
            ],
            levelLabels: () => {
                return [...this.groupingChooserModel.valueDisplayNames, 'Company'];
            },
            groupSortFn: (a, b, groupField, {gridModel}) => {
                if (groupField === 'winLose') {
                    if (a === b) return 0;
                    return a === 'Winner' ? -1 : 1;
                }
                return gridModel.defaultGroupSortFn(a, b);
            },
            restoreDefaultsFn: () => this.restoreDefaultsFn(),
            colDefaults: {
                tooltip: (v, {record}) => {
                    if (record.isSummary) return null;
                    const {company, city, trade_date, profit_loss, trade_volume} = record.data;
                    return vbox({
                        className: 'tb-sample-grid-tooltip',
                        children: [
                            div({className: 'company', children: company}),
                            hbox({
                                className: 'city-and-date tooltip-row',
                                children: [city, filler(), fmtDate(trade_date)]
                            }),
                            hbox({
                                className: 'tooltip-row',
                                children: [
                                    'P&L',
                                    filler(),
                                    fmtNumber(profit_loss, {
                                        precision: 0,
                                        ledger: true,
                                        colorSpec: true
                                    })
                                ]
                            }),
                            hbox({
                                className: 'tooltip-row',
                                children: [
                                    'Volume',
                                    filler(),
                                    fmtMillions(trade_volume, {precision: 1, label: true})
                                ]
                            })
                        ]
                    });
                }
            },
            columns: this.createColumns(),
            ...gridConfig
        });

        this.groupingChooserModel = new GroupingChooserModel({
            bind: this.gridModel,
            allowEmpty: true,
            commitOnChange: true,
            dimensions: [
                {name: 'city'},
                {name: 'winLose', displayName: 'Win/Lose'},
                {name: 'trade_date'}
            ],
            initialValue: []
        });
    }

    /**
     * Switch the trade columns to the given path. Call it outside any action or reaction, so the
     * grid applies each column change before `swapCellFormatting` hides grouped columns again.
     */
    setCellFormatting(value: CellFormatting) {
        if (value === this.cellFormatting) return;
        runInAction(() => (this.cellFormatting = value));
        this.swapCellFormatting();
    }

    override async doLoadAsync(loadSpec) {
        const {trades} = await XH.fetchJson({url: 'trade'}),
            {gridModel} = this;

        gridModel.loadData(trades);
        await gridModel.preSelectFirstAsync();
    }

    private createColumns(): ColumnOrGroupSpec[] {
        // A renderer wins over a text renderer, so adding one is all it takes to switch paths.
        const withRenderer = (col: ColumnSpec, renderer: ColumnRenderer): ColumnSpec =>
            this.cellFormatting === 'renderer' ? {...col, renderer} : {...col};

        return [
            {field: 'id', hidden: true},
            {
                ...actionCol,
                width: calcActionColWidth(2),
                actionsShowOnHoverOnly: true,
                actions: [this.viewDetailsAction, this.terminateAction],
                pinned: 'left'
            },
            {
                ...companyCol,
                headerName: ({gridModel}) => {
                    let ret = 'Company';
                    if (gridModel.selectedRecord) {
                        ret += ` (${gridModel.selectedRecord.data.company})`;
                    }
                    return ret;
                },
                exportName: 'Company'
            },
            {...winLoseCol, hidden: true},
            {
                ...cityCol,
                tooltip: (val, {record}) => `${record.data.company} is located in ${val}`
            },
            withRenderer(tradeVolumeCol, tradeVolumeRenderer),
            withRenderer(profitLossCol, profitLossRenderer),
            {...dayOfWeekCol, hidden: true},
            withRenderer(tradeDateCol, tradeDateRenderer),
            {
                ...activeCol,
                tooltip: (active, {record}) => (active ? `${record.data.company} is active` : ''),
                pinned: 'right'
            }
        ];
    }

    // Rebuild the columns on the other path, keeping their order, widths and visibility.
    private swapCellFormatting() {
        const {gridModel} = this,
            {agApi, columnState, groupBy} = gridModel,
            isGrouped = agApi && !isEmpty(groupBy);

        // `setColumns` and `setColumnState` each re-show a column hidden by grouping, and Hoist
        // hides it again only when `groupBy` changes. So hide it below, in the same event, and
        // React renders the header once without it. Pause AG Grid's column animation until the
        // next frame too, or the other columns slide back from where the re-shown column put them.
        // A second swap in that frame keeps the first pause, so the original setting comes back.
        if (isGrouped && !this.columnAnimationPaused) {
            const suppress = agApi.getGridOption('suppressColumnMoveAnimation');
            this.columnAnimationPaused = true;
            agApi.setGridOption('suppressColumnMoveAnimation', true);
            window.requestAnimationFrame(() => {
                this.columnAnimationPaused = false;
                if (!agApi.isDestroyed()) {
                    agApi.setGridOption('suppressColumnMoveAnimation', suppress);
                }
            });
        }

        gridModel.setColumns(this.createColumns());
        gridModel.setColumnState(columnState);

        if (isGrouped) {
            agApi.applyColumnState({state: groupBy.map(colId => ({colId, hide: true}))});
        }
    }

    private showInfoToast(rec: StoreRecord) {
        XH.toast({
            message: fragment(
                `You asked for ${rec.data.company} details.`,
                br(),
                `They are based in ${rec.data.city}.`
            ),
            icon: Icon.info(),
            intent: 'primary',
            containerRef: this.panelRef.current
        });
    }

    private showCompareToast(recs: StoreRecord[]) {
        XH.toast({
            message: `You asked to compare ${recs.length} companies.`,
            icon: Icon.balanceScale(),
            intent: 'primary',
            containerRef: this.panelRef.current
        });
    }

    private showTerminateToast(rec: StoreRecord, terminationMethod: string = '') {
        if (terminationMethod) {
            terminationMethod = ' via ' + terminationMethod;
        }

        XH.toast({
            message: `You asked to terminate ${rec.data.company}${terminationMethod}. Sorry, ${rec.data.company}!`,
            icon: Icon.skull(),
            intent: 'danger',
            containerRef: this.panelRef.current
        });
    }

    private restoreDefaultsFn() {
        // Reset defaults to Display Options panel
        this.groupingChooserModel.setValue([]);
        this.gridModel.sizingMode = XH.sizingMode;
        this.gridModel.hideHeaders = false;
        this.gridModel.stripeRows = true;
        this.gridModel.rowBorders = false;
        this.gridModel.cellBorders = false;
        this.gridModel.showHover = false;
        this.gridModel.showCellFocus = false;
        this.gridModel.emptyText = 'No records found...';
        this.setCellFormatting('textRenderer');
    }
}
