import {button} from '@xh/hoist/cmp/button';
import {chip} from '@xh/hoist/cmp/chip';
import {ExcelFormat, grid, gridCountLabel, GridModel} from '@xh/hoist/cmp/grid';
import {textInput} from '@xh/hoist/cmp/input';
import {code, filler} from '@xh/hoist/cmp/layout';
import type {LoadSpec} from '@xh/hoist/core';
import {creates, hoistCmp, HoistModel, managed, XH} from '@xh/hoist/core';
import {exportButton} from '@xh/hoist/desktop/cmp/button';
import {segmentedControl} from '@xh/hoist/desktop/cmp/input';
import {panel} from '@xh/hoist/desktop/cmp/panel';
import {Icon} from '@xh/hoist/icon';
import {bindable} from '@xh/hoist/mobx';
import type {ExportOptions, ExportSheetSpec} from '@xh/hoist/svc';
import {nameCol} from '../../../core/columns/General';
import {
    commissionCol,
    costCol,
    dayPnlCol,
    mktValCol,
    pnlCol
} from '../../../core/columns/Positions';
import {PortfolioService} from '../../../core/svc/PortfolioService';
import {
    demoGrid,
    demoPanel,
    demoPlayground,
    demoRow,
    demoSection,
    fmtDemoConfig
} from '../../common/Demo';
import {wrapper, wrapperOption, wrapperOptionGroup} from '../../common/Wrapper';

export const gridExportPanel = hoistCmp.factory({
    displayName: 'GridExportPanel',
    model: creates(() => GridExportPanelModel),

    render({model}) {
        const {gridModel} = model;
        return wrapper({
            title: 'Grid Export',
            icon: Icon.fileExcel(),
            description: [
                'Set `enableExport` on a `GridModel` to export it to Excel or CSV. Hoist builds the',
                'file on the server from the grid as the user sees it: its sort, filter, visible',
                'columns, summary row and tree. Values are exported raw, not as rendered, with an',
                'Excel format per column.',
                '',
                "Users export from the grid's context menu, or from an `exportButton`. Code calls",
                '`gridModel.exportAsync()`. All three take `ExportOptions`, which default to the',
                "grid's `exportOptions`.",
                '',
                'A tree grid exports as an Excel outline. The tree must come from the data, as it',
                'does here - AG Grid row groups from `groupBy` are not exported.'
            ],
            options: wrapperOptionGroup({
                label: 'Playground',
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
                        propName: 'ExportOptions.filename',
                        control: textInput({
                            model,
                            bind: 'filename',
                            width: 160,
                            // Hoist adds the extension for the type.
                            rightElement: chip({
                                size: 'compact',
                                minimal: true,
                                children: model.type === 'csv' ? '.csv' : '.xlsx'
                            })
                        })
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
                        children: [
                            demoPlayground({
                                config: fmtDemoConfig<ExportOptions>('gridModel.exportAsync', {
                                    type: model.type,
                                    columns: model.columns,
                                    filename: model.filename
                                }),
                                showValue: false,
                                caption: 'Exports with the options set in the rail.',
                                children: exportButton({
                                    gridModel,
                                    exportOptions: model.exportOptions,
                                    text: 'Export',
                                    outlined: true
                                })
                            }),
                            panel({
                                height: 360,
                                mask: [model.loadObserver],
                                tbar: [
                                    segmentedControl({
                                        model,
                                        bind: 'groupBy',
                                        options: [
                                            {value: 'flat', label: 'Flat'},
                                            {value: 'fundSector', label: '2 levels'},
                                            {value: 'fundSectorTrader', label: '3 levels'}
                                        ]
                                    })
                                ],
                                children: grid({model: gridModel}),
                                bbar: [filler(), gridCountLabel({gridModel, unit: 'position'})]
                            })
                        ]
                    }),
                    demoSection({
                        title: 'Column options',
                        note: 'Set on the Playground grid. Compare the file with the grid.',
                        children: demoGrid({
                            columns: 4,
                            children: COLUMN_NOTES.map(([label, info]) => demoRow({label, info}))
                        })
                    }),
                    demoSection({
                        title: 'Workbook',
                        note: 'The same grid as two sheets with different options.',
                        children: [
                            demoPlayground({
                                config: WORKBOOK_CALL,
                                showValue: false,
                                caption: [
                                    code('getExportSheet()'),
                                    ' builds a sheet without exporting it, to send to a server-side job.'
                                ],
                                children: button({
                                    icon: Icon.download(),
                                    text: 'Export as Workbook',
                                    intent: 'primary',
                                    outlined: true,
                                    onClick: () => model.exportWorkbookAsync()
                                })
                            })
                        ]
                    })
                ]
            })
        });
    }
});

/** Which Playground column shows which column-level export option. */
const COLUMN_NOTES: Array<[string, string]> = [
    ['exportName', "Commission exports with the header 'Commission (k)'."],
    ['exportValue (field)', "Long shows a check, and exports the 'side' field: Long or Short."],
    ['exportValue (function)', 'Commission exports in thousands.'],
    ['excelFormat (fixed)', 'Mkt Value shows millions, and exports whole dollars as a ledger.'],
    ['excelFormat (function)', 'P&L picks a format per cell: green gains, red losses.'],
    ['excelWidth', 'Name exports 30 characters wide.'],
    ['excludeFromExport', 'The Day trend arrow column never exports.'],
    ['Hidden column', 'Cost Basis is hidden, so it exports only with Columns set to All.']
];

const GROUP_BY_DIMS = {
    flat: ['symbol'],
    fundSector: ['fund', 'sector'],
    fundSectorTrader: ['fund', 'sector', 'trader']
};

const GAIN_FORMAT = '[Color10]#,##0_)',
    LOSS_FORMAT = '[Red](#,##0)';

const WORKBOOK_SHEETS = [
    {name: 'Visible', type: 'excelTable', columns: 'VISIBLE', tabColor: '#4472C4'},
    {name: 'All Columns', type: 'excel', columns: 'ALL', tabColor: '#ED7D31'}
] as const;

const WORKBOOK_CALL = [
    'XH.gridExportService.exportWorkbookAsync(',
    '    [',
    ...WORKBOOK_SHEETS.map(
        ({name, type, columns, tabColor}) =>
            `        {gridModel, name: '${name}', type: '${type}', columns: '${columns}', tabColor: '${tabColor}'},`
    ),
    '    ],',
    "    {filename: 'Positions Workbook'}",
    ')'
].join('\n');

class GridExportPanelModel extends HoistModel {
    @bindable accessor groupBy: keyof typeof GROUP_BY_DIMS = 'fundSectorTrader';
    @bindable accessor type: ExportOptions['type'] = 'excelTable';
    @bindable accessor columns: 'VISIBLE' | 'ALL' = 'VISIBLE';
    @bindable accessor filename: string = 'Positions';

    @managed gridModel: GridModel = new GridModel({
        treeMode: true,
        showSummary: true,
        enableExport: true,
        sortBy: 'pnl|desc|abs',
        emptyText: 'No positions.',
        store: {
            loadRootAsSummary: true,
            fields: [{name: 'side', type: 'string'}],
            processRawData: it => ({
                ...it,
                isLong: it.mktVal >= 0,
                side: it.mktVal < 0 ? 'Short' : 'Long'
            })
        },
        columns: [
            {...nameCol, isTreeColumn: true, excelWidth: 30},
            {
                field: {name: 'isLong', type: 'bool'},
                headerName: 'Long',
                align: 'center',
                width: 70,
                renderer: v => (v ? Icon.check() : null),
                exportValue: 'side'
            },
            {...mktValCol, excelFormat: ExcelFormat.LEDGER},
            {...pnlCol, excelFormat: v => (v < 0 ? LOSS_FORMAT : GAIN_FORMAT)},
            dayPnlCol,
            {
                colId: 'dayTrend',
                field: {name: 'dayPnl', type: 'number'},
                headerName: 'Day trend',
                align: 'center',
                width: 90,
                renderer: v =>
                    v > 0
                        ? Icon.arrowUp({intent: 'success'})
                        : v < 0
                          ? Icon.arrowDown({intent: 'danger'})
                          : null,
                excludeFromExport: true
            },
            {
                ...commissionCol,
                exportName: 'Commission (k)',
                exportValue: v => (v == null ? null : Math.round(v / 1000))
            },
            {...costCol, hidden: true}
        ]
    });

    get exportOptions(): ExportOptions {
        const {type, columns, filename} = this;
        return {type, columns, filename};
    }

    constructor() {
        super();
        this.addReaction({
            track: () => this.groupBy,
            run: () => this.loadAsync()
        });
    }

    async exportWorkbookAsync() {
        const {gridModel} = this,
            sheets: ExportSheetSpec[] = WORKBOOK_SHEETS.map(it => ({gridModel, ...it}));
        await XH.gridExportService
            .exportWorkbookAsync(sheets, {filename: 'Positions Workbook', track: true})
            .catchDefault();
    }

    override async doLoadAsync(loadSpec: LoadSpec) {
        const positions = await XH.getService(PortfolioService).getPositionsAsync(
            GROUP_BY_DIMS[this.groupBy],
            true
        );
        if (loadSpec.isStale) return;
        this.gridModel.loadData(positions);
    }
}
