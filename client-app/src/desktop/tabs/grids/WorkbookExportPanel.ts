import {button} from '@xh/hoist/cmp/button';
import type {GridModel} from '@xh/hoist/cmp/grid';
import {hbox} from '@xh/hoist/cmp/layout';
import type {LoadSpec} from '@xh/hoist/core';
import {creates, hoistCmp, HoistModel, managed, XH} from '@xh/hoist/core';
import type {ExportSheetSpec} from '@xh/hoist/svc';
import {Icon} from '@xh/hoist/icon';
import {demoPanel, demoRow, demoSection} from '../../common/Demo';
import {wrapper} from '../../common/Wrapper';
import {
    createPositionsTreeGridModel,
    loadPositionsAsync,
    positionsTreeGridFrame
} from './helpers/PositionsTreeGrid';
import {createTradesGridModel, tradesGridFrame} from './helpers/TradesGrid';

export const workbookExportPanel = hoistCmp.factory({
    displayName: 'WorkbookExportPanel',
    model: creates(() => WorkbookExportPanelModel),

    render({model}) {
        const mask = [model.loadObserver];
        return wrapper({
            title: 'Workbook Export',
            icon: Icon.fileExcel(),
            description: [
                '`GridExportService.exportWorkbookAsync()` exports several grids to one Excel',
                "workbook, one sheet per grid. Each sheet matches that grid's own Excel export:",
                'columns, formats, summary rows, tree outline, table style and widths.',
                '',
                'Each sheet names its grid, and may name the report it belongs to. Sheets of one',
                'report share a tab colour. A workbook that merges several reports also starts',
                'each sheet name with its report. Grids with no data are skipped.',
                '',
                'Use `getExportSheet()` to build a sheet without exporting it, for example to send',
                'it to a server-side job that emails the workbook.'
            ],
            links: [
                {
                    url: '$TB/client-app/src/desktop/tabs/grids/WorkbookExportPanel.ts',
                    notes: 'This example.'
                },
                {
                    url: '$HR/svc/README.md#gridexportservice',
                    text: 'GridExportService docs',
                    notes: 'Single-grid and multi-grid exports.'
                },
                {url: '$HR/svc/GridExportService.ts', notes: 'Hoist service and payload types.'},
                {
                    url: 'https://github.com/xh/hoist-core/blob/develop/grails-app/services/io/xh/hoist/export/GridExportImplService.groovy',
                    text: 'GridExportImplService',
                    notes: 'hoist-core service that renders the workbook.'
                }
            ],
            children: demoPanel({
                children: [
                    demoSection({
                        title: 'Export',
                        intent: 'primary',
                        note: 'Compare each sheet with its grid\'s own "Export to Excel" (right-click a grid).',
                        children: [
                            demoRow({
                                label: 'One workbook per report',
                                info: 'The report name is the file name. Each sheet is named for its grid.',
                                children: hbox({
                                    gap: 6,
                                    children: [
                                        button({
                                            icon: Icon.download(),
                                            text: 'Portfolio',
                                            outlined: true,
                                            onClick: () =>
                                                model.exportAsync(
                                                    model.portfolioSheets,
                                                    'Portfolio'
                                                )
                                        }),
                                        button({
                                            icon: Icon.download(),
                                            text: 'Trading',
                                            outlined: true,
                                            onClick: () =>
                                                model.exportAsync(model.tradingSheets, 'Trading')
                                        })
                                    ]
                                })
                            }),
                            demoRow({
                                label: 'Both reports in one workbook',
                                info: "Each sheet is named 'Report - Grid', and sheets of one report share a tab colour.",
                                children: hbox({
                                    gap: 6,
                                    children: button({
                                        icon: Icon.download(),
                                        text: 'All Reports',
                                        intent: 'primary',
                                        outlined: true,
                                        onClick: () =>
                                            model.exportAsync(
                                                [...model.portfolioSheets, ...model.tradingSheets],
                                                'All Reports'
                                            )
                                    })
                                })
                            })
                        ]
                    }),
                    demoSection({
                        title: 'Portfolio Report',
                        children: positionsTreeGridFrame({
                            gridModel: model.positionsGridModel,
                            label: "Sheet 'Positions'",
                            info: 'A tree grid. Its sheet keeps the tree as an Excel outline.',
                            mask
                        })
                    }),
                    demoSection({
                        title: 'Trading Report',
                        children: [
                            tradesGridFrame({
                                gridModel: model.winnersGridModel,
                                label: "Sheet 'Winners'",
                                info: 'Trades with a profit, sorted by absolute P&L.',
                                mask
                            }),
                            tradesGridFrame({
                                gridModel: model.losersGridModel,
                                label: "Sheet 'Losers'",
                                info: 'Trades with a loss. Shares the Trading tab colour with Winners.',
                                mask
                            })
                        ]
                    })
                ]
            })
        });
    }
});

class WorkbookExportPanelModel extends HoistModel {
    @managed positionsGridModel: GridModel = createPositionsTreeGridModel({enableExport: true});
    @managed winnersGridModel: GridModel = createTradesGridModel({enableExport: true});
    @managed losersGridModel: GridModel = createTradesGridModel({enableExport: true});

    get portfolioSheets(): ExportSheetSpec[] {
        return [{gridModel: this.positionsGridModel, name: 'Positions', report: 'Portfolio'}];
    }

    get tradingSheets(): ExportSheetSpec[] {
        return [
            {gridModel: this.winnersGridModel, name: 'Winners', report: 'Trading'},
            {gridModel: this.losersGridModel, name: 'Losers', report: 'Trading'}
        ];
    }

    async exportAsync(sheets: ExportSheetSpec[], filename: string) {
        await XH.gridExportService
            .exportWorkbookAsync(sheets, {filename, track: true})
            .catchDefault();
    }

    override async doLoadAsync(loadSpec: LoadSpec) {
        const [{trades}] = await Promise.all([
            XH.fetchJson({url: 'trade'}, {loadSpec}),
            loadPositionsAsync(this.positionsGridModel)
        ]);
        this.winnersGridModel.loadData(trades.filter(it => it.profit_loss > 0));
        this.losersGridModel.loadData(trades.filter(it => it.profit_loss < 0));
    }
}
