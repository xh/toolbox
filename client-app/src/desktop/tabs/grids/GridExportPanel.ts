import {button} from '@xh/hoist/cmp/button';
import type {GridModel} from '@xh/hoist/cmp/grid';
import {ExcelFormat, grid, gridCountLabel} from '@xh/hoist/cmp/grid';
import {textInput} from '@xh/hoist/cmp/input';
import {code, filler, span} from '@xh/hoist/cmp/layout';
import type {LoadSpec} from '@xh/hoist/core';
import {creates, hoistCmp, HoistModel, managed, XH} from '@xh/hoist/core';
import {exportButton} from '@xh/hoist/desktop/cmp/button';
import {segmentedControl} from '@xh/hoist/desktop/cmp/input';
import {panel} from '@xh/hoist/desktop/cmp/panel';
import {Icon} from '@xh/hoist/icon';
import {bindable} from '@xh/hoist/mobx';
import type {ExportOptions} from '@xh/hoist/svc';
import {LocalDate} from '@xh/hoist/utils/datetime';
import {activeCol} from '../../../core/columns/General';
import {cityCol, companyCol} from '../../../core/columns/Demographics';
import {profitLossCol, tradeVolumeCol, winLoseCol} from '../../../core/columns/Trades';
import {demoFrame, demoPanel, demoRow, demoSection} from '../../common/Demo';
import {wrapper, wrapperOption, wrapperOptionGroup} from '../../common/Wrapper';
import {
    createPositionsTreeGridModel,
    loadPositionsAsync,
    positionsTreeGridFrame
} from './helpers/PositionsTreeGrid';
import {createTradesGridModel} from './helpers/TradesGrid';

export const gridExportPanel = hoistCmp.factory({
    displayName: 'GridExportPanel',
    model: creates(() => GridExportPanelModel),

    render({model}) {
        const {tradesGridModel, loadObserver} = model;
        return wrapper({
            title: 'Grid Export',
            icon: Icon.fileExcel(),
            description: [
                'Set `enableExport` on a `GridModel` to export it to Excel or CSV. Hoist builds the',
                'file on the server from the grid as the user sees it: its sort, filter, visible',
                'columns, summary rows and tree. Values are exported raw, not as rendered, with an',
                'Excel format per column.',
                '',
                "Users export from the grid's context menu, or from an `exportButton`. Code calls",
                '`gridModel.exportAsync()`. All three take `ExportOptions`, which default to the',
                "grid's `exportOptions`.",
                '',
                'Columns tune their export with `exportName`, `exportValue`, `excelFormat`,',
                '`excelWidth` and `excludeFromExport`.'
            ],
            options: wrapperOptionGroup({
                label: 'Export options',
                info: "Drive the Playground grid's export button.",
                intent: 'primary',
                icon: Icon.experiment(),
                children: [
                    wrapperOption({
                        label: 'Type',
                        info: 'Excel as a formatted table or a plain sheet, or CSV.',
                        propName: 'ExportOptions.type',
                        control: segmentedControl({
                            model,
                            bind: 'type',
                            options: [
                                {value: 'excelTable', label: 'Table'},
                                {value: 'excel', label: 'Excel'},
                                {value: 'csv', label: 'CSV'}
                            ]
                        })
                    }),
                    wrapperOption({
                        label: 'Columns',
                        info: 'ALL adds hidden columns. A list of column IDs also works.',
                        propName: 'ExportOptions.columns',
                        control: segmentedControl({
                            model,
                            bind: 'columns',
                            options: [
                                {value: 'VISIBLE', label: 'Visible'},
                                {value: 'ALL', label: 'All'}
                            ]
                        })
                    }),
                    wrapperOption({
                        label: 'Filename',
                        info: 'Without the extension. May also be a function of the GridModel.',
                        propName: 'ExportOptions.filename',
                        control: textInput({model, bind: 'filename', width: 140})
                    })
                ]
            }),
            links: [
                {
                    url: '$TB/client-app/src/desktop/tabs/grids/GridExportPanel.ts',
                    notes: 'This example.'
                },
                {
                    url: '$HR/svc/README.md#gridexportservice',
                    text: 'GridExportService docs',
                    notes: 'Single-grid and workbook exports.'
                },
                {
                    url: '$HR/svc/GridExportService.ts',
                    notes: 'Hoist service, ExportOptions and workbook types.'
                },
                {
                    url: '$HR/cmp/grid/columns/Column.ts',
                    text: 'Column config',
                    notes: 'Per-column export options.'
                },
                {
                    url: 'https://github.com/xh/hoist-core/blob/develop/grails-app/services/io/xh/hoist/export/GridExportImplService.groovy',
                    text: 'GridExportImplService',
                    notes: 'hoist-core service that writes the file.'
                }
            ],
            children: demoPanel({
                children: [
                    demoSection({
                        title: 'Playground',
                        intent: 'primary',
                        note: 'Right-click the grid for its Export to Excel and Export to CSV items.',
                        children: demoFrame({
                            label: 'Trades',
                            info: code(model.exportCall),
                            children: panel({
                                height: 360,
                                mask: [loadObserver],
                                tbar: [
                                    span('Export with the options set in the rail:'),
                                    exportButton({
                                        gridModel: tradesGridModel,
                                        exportOptions: model.exportOptions,
                                        text: 'Export'
                                    })
                                ],
                                children: grid({model: tradesGridModel}),
                                bbar: [
                                    filler(),
                                    gridCountLabel({gridModel: tradesGridModel, unit: 'trade'})
                                ]
                            })
                        })
                    }),
                    demoSection({
                        title: 'Column options',
                        note: 'Set on the Playground grid. Compare the file with the grid.',
                        children: COLUMN_NOTES.map(([label, info]) => demoRow({label, info}))
                    }),
                    demoSection({
                        title: 'Tree grid',
                        children: positionsTreeGridFrame({
                            gridModel: model.positionsGridModel,
                            label: 'Positions',
                            info: 'Its export keeps the tree as an Excel outline, with every row. Right-click to export.',
                            mask: [loadObserver]
                        })
                    }),
                    demoSection({
                        title: 'Workbook',
                        children: demoRow({
                            label: 'Several grids in one file',
                            info: [
                                code('XH.gridExportService.exportWorkbookAsync()'),
                                " writes one sheet per grid, each named and with its own tab color, and each matching that grid's Excel export. ",
                                code('getExportSheet()'),
                                ' builds a sheet without exporting it, to send to a server-side job.'
                            ],
                            children: button({
                                icon: Icon.download(),
                                text: 'Export Both as Workbook',
                                intent: 'primary',
                                outlined: true,
                                onClick: () => model.exportWorkbookAsync()
                            })
                        })
                    })
                ]
            })
        });
    }
});

/** Which Playground column shows which column-level export option. */
const COLUMN_NOTES: Array<[string, string]> = [
    ['exportName', "Win/Lose exports with the header 'Result'."],
    ['exportValue (field)', "Age shows days since the trade, and exports the trade's date."],
    ['exportValue (function)', "City exports '(none)' where the grid shows a blank."],
    [
        'excelFormat (fixed)',
        'Volume shows millions in the grid, and exports whole shares as #,##0.'
    ],
    [
        'excelFormat (function)',
        'P&L picks a format per cell, and shows moves of 5m or more in blue.'
    ],
    ['excelWidth', 'Company exports 40 characters wide.'],
    ['excludeFromExport', 'The Active check column never exports.'],
    ['Hidden column', 'ID is hidden, so it exports only with Columns set to All.']
];

const BIG_PNL = 5_000_000,
    BIG_PNL_FORMAT = '[Blue]#,##0_);[Blue](#,##0)';

class GridExportPanelModel extends HoistModel {
    @bindable accessor type: ExportOptions['type'] = 'excelTable';
    @bindable accessor columns: 'VISIBLE' | 'ALL' = 'VISIBLE';
    @bindable accessor filename: string = 'Trades';

    @managed tradesGridModel: GridModel = createTradesGridModel({
        enableExport: true,
        showSummary: true,
        columns: [
            {field: 'id', headerName: 'ID', hidden: true},
            {...activeCol, excludeFromExport: true},
            {...companyCol, excelWidth: 40},
            {...cityCol, exportValue: v => v ?? '(none)'},
            {...winLoseCol, headerName: 'Win/Lose', exportName: 'Result'},
            tradeVolumeCol,
            {
                ...profitLossCol,
                excelFormat: v =>
                    Math.abs(v) >= BIG_PNL ? BIG_PNL_FORMAT : ExcelFormat.LEDGER_COLOR
            },
            {
                field: {name: 'age', type: 'int'},
                headerName: 'Age',
                width: 80,
                align: 'right',
                renderer: v => (v == null ? '' : `${v}d`),
                exportName: 'Trade Date',
                exportValue: 'trade_date'
            },
            {field: {name: 'trade_date', type: 'localDate'}, hidden: true, excludeFromExport: true}
        ]
    });

    @managed positionsGridModel: GridModel = createPositionsTreeGridModel({enableExport: true});

    get exportOptions(): ExportOptions {
        const {type, columns, filename} = this;
        return {type, columns, filename};
    }

    get exportCall(): string {
        const {type, columns, filename} = this;
        return `gridModel.exportAsync({type: '${type}', columns: '${columns}', filename: '${filename}'})`;
    }

    async exportWorkbookAsync() {
        await XH.gridExportService
            .exportWorkbookAsync(
                [
                    {gridModel: this.tradesGridModel, name: 'Trades', tabColor: '#4472C4'},
                    {gridModel: this.positionsGridModel, name: 'Positions', tabColor: '#ED7D31'}
                ],
                {filename: 'Trades and Positions', track: true}
            )
            .catchDefault();
    }

    override async doLoadAsync(loadSpec: LoadSpec) {
        const today = LocalDate.today(),
            [{trades, summary}] = await Promise.all([
                XH.fetchJson({url: 'trade'}, {loadSpec}),
                loadPositionsAsync(this.positionsGridModel)
            ]);
        this.tradesGridModel.loadData(
            trades.map(it => ({...it, age: today.diff(LocalDate.get(it.trade_date), 'days')})),
            summary
        );
    }
}
