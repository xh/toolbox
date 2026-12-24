import {button} from '@xh/hoist/cmp/button';
import type {GridModel} from '@xh/hoist/cmp/grid';
import {grid, gridCountLabel} from '@xh/hoist/cmp/grid';
import {filler, span} from '@xh/hoist/cmp/layout';
import type {LoadSpec} from '@xh/hoist/core';
import {creates, hoistCmp, HoistModel, managed, XH} from '@xh/hoist/core';
import {segmentedControl} from '@xh/hoist/desktop/cmp/input';
import {panel} from '@xh/hoist/desktop/cmp/panel';
import {toolbar} from '@xh/hoist/desktop/cmp/toolbar';
import {Icon} from '@xh/hoist/icon';
import {action, bindable, observableRef} from '@xh/hoist/mobx';
import {pluralize} from '@xh/hoist/utils/js';
import {random, sample} from 'lodash';
import {wrapper, wrapperOption} from '../../common/Wrapper';
import {createPositionsTreeGridModel, loadPositionsAsync} from './helpers/PositionsTreeGrid';

export const selectionPanel = hoistCmp.factory({
    model: creates(() => SelectionPanelModel),

    render({model}) {
        return wrapper({
            title: 'Selection',
            icon: Icon.checkSquare(),
            description: [
                'Grids select whole records with `selModel`, and ranges of cells with',
                '`cellSelectionModel`, as in Excel.',
                '',
                'The `selModel` config sets the record selection mode: `single`, `multiple` or',
                '`disabled`. Read the selected records from `GridModel.selectedRecords`, and',
                'select records from code with `GridModel.selectAsync()`.',
                '',
                'The `cellSelectionModel` config sets the cell selection mode: `singleRange`,',
                '`multipleRanges` or `disabled`. Users drag and Shift+click ranges of cells, and',
                'copy them with Ctrl/Cmd+C. Select cells from code with',
                '`cellSelectionModel.selectRangeAsync()`. Cell selection needs ag-Grid Enterprise.',
                '',
                'With both on, the grid starts in row mode, which works as a grid with only',
                'record selection does. Dragging across cells, or Shift+Left/Right, enters cell',
                'mode, which works as a grid with only cell selection does - no record is',
                'selected. A plain click, or Esc, returns to row mode.',
                '',
                'Both select methods scroll to the selection, first expanding any collapsed rows',
                'and column groups. This tree starts collapsed, and Commission sits in the',
                'collapsed Costs group.'
            ],
            links: [
                {
                    url: '$TB/client-app/src/desktop/tabs/grids/SelectionPanel.ts',
                    notes: 'This example.'
                },
                {
                    url: '$HR/cmp/grid/README.md',
                    text: 'Grid docs',
                    notes: 'Grid component guide, including row and cell range selection.'
                },
                {
                    url: '$HR/cmp/grid/GridCellSelectionModel.ts',
                    notes: 'Cell range selection state and selectRangeAsync().'
                },
                {
                    url: '$HR/data/StoreSelectionModel.ts',
                    notes: 'Record selection state behind selModel.'
                }
            ],
            options: [
                wrapperOption({
                    label: 'Record selection',
                    propName: 'GridConfig.selModel',
                    control: segmentedControl({
                        model,
                        bind: 'selMode',
                        options: [
                            {value: 'single', label: 'single'},
                            {value: 'multiple', label: 'multiple'},
                            {value: 'disabled', label: 'disabled'}
                        ]
                    }),
                    info: "With 'multiple', Ctrl/Cmd+click and Shift+click add records."
                }),
                wrapperOption({
                    label: 'Cell selection',
                    propName: 'GridConfig.cellSelectionModel',
                    stacked: true,
                    control: segmentedControl({
                        model,
                        bind: 'cellSelMode',
                        options: [
                            {value: 'singleRange', label: 'singleRange'},
                            {value: 'multipleRanges', label: 'multipleRanges'},
                            {value: 'disabled', label: 'disabled'}
                        ]
                    }),
                    info: "With 'multipleRanges', Ctrl/Cmd+click adds ranges."
                })
            ],
            children: panel({
                className: 'tb-grid-wrapper-panel',
                tbar: tbar(),
                children: grid({model: model.gridModel}),
                bbar: bbar()
            })
        });
    }
});

const tbar = hoistCmp.factory<SelectionPanelModel>(({model}) =>
    toolbar(
        span('Select random'),
        button({
            icon: Icon.list(),
            text: 'Row',
            disabled: !model.gridModel.selModel.isEnabled,
            onClick: () => model.selectRandomRowAsync()
        }),
        button({
            icon: Icon.square(),
            text: 'Cell',
            disabled: !model.canSelectCells,
            onClick: () => model.selectRandomCellAsync()
        }),
        button({
            icon: Icon.grid(),
            text: 'Range',
            disabled: !model.canSelectCells,
            onClick: () => model.selectRandomRangeAsync()
        }),
        '-',
        button({
            icon: Icon.crosshairs(),
            text: 'Scroll to selection',
            onClick: () => model.scrollToSelectionAsync()
        })
    )
);

const bbar = hoistCmp.factory<SelectionPanelModel>(({model}) =>
    toolbar(
        span(model.selectionSummary),
        filler(),
        gridCountLabel({gridModel: model.gridModel, unit: 'position'})
    )
);

type SelMode = 'single' | 'multiple' | 'disabled';
type CellSelMode = 'singleRange' | 'multipleRanges' | 'disabled';

class SelectionPanelModel extends HoistModel {
    @bindable accessor selMode: SelMode = 'single';
    @bindable accessor cellSelMode: CellSelMode = 'disabled';

    @managed @observableRef accessor gridModel: GridModel = this.createGridModel();

    get canSelectCells(): boolean {
        return !!this.gridModel.cellSelectionModel?.isEnabled;
    }

    get selectionSummary(): string {
        const {selectedRecords, cellSelectionModel} = this.gridModel,
            ret = [`${pluralize('record', selectedRecords.length, true)} selected`];
        if (cellSelectionModel?.isEnabled) {
            const {ranges, activeCell, isCellMode} = cellSelectionModel;
            ret.push(isCellMode ? 'cell mode' : 'row mode');
            ret.push(pluralize('cell range', ranges.length, true));
            if (activeCell) {
                ret.push(
                    `active cell: ${activeCell.record.data.name} / ${activeCell.column.displayName}`
                );
            }
        }
        return ret.join(' | ');
    }

    constructor() {
        super();
        this.addReaction({
            track: () => [this.selMode, this.cellSelMode],
            run: () => this.rebuildGrid()
        });
    }

    override async doLoadAsync(loadSpec: LoadSpec) {
        await loadPositionsAsync(this.gridModel);
    }

    async selectRandomRowAsync() {
        await this.gridModel.selectAsync(sample(this.gridModel.store.allRecords));
    }

    async selectRandomCellAsync() {
        const {gridModel} = this;
        await gridModel.cellSelectionModel.selectRangeAsync({
            records: sample(gridModel.store.allRecords),
            columns: sample(this.colIds)
        });
    }

    // Three neighboring sibling rows, in display order, by two neighboring columns.
    async selectRandomRangeAsync() {
        const {gridModel, colIds} = this,
            {store} = gridModel,
            parent = sample(
                store.allRecords.filter(it => store.getChildrenById(it.id).length >= 3)
            ),
            siblings = gridModel.getSortedRecords().filter(it => it.parentId === parent.id),
            row = random(siblings.length - 3),
            col = random(colIds.length - 2);
        await gridModel.cellSelectionModel.selectRangeAsync({
            records: siblings.slice(row, row + 3),
            columns: colIds.slice(col, col + 2)
        });
    }

    async scrollToSelectionAsync() {
        const {gridModel} = this,
            activeCell = gridModel.cellSelectionModel?.activeCell;
        if (activeCell) {
            await gridModel.ensureColumnVisibleAsync(activeCell.column.colId);
            await gridModel.ensureRecordsVisibleAsync(activeCell.record);
        } else {
            await gridModel.ensureSelectionVisibleAsync();
        }
    }

    //------------------------
    // Implementation
    //------------------------
    private get colIds(): string[] {
        return this.gridModel.getVisibleLeafColumns().map(it => it.colId);
    }

    private createGridModel(): GridModel {
        return createPositionsTreeGridModel({
            selModel: this.selMode,
            cellSelectionModel: this.cellSelMode
        });
    }

    @action
    private rebuildGrid() {
        XH.safeDestroy(this.gridModel);
        this.gridModel = this.createGridModel();
        this.loadAsync();
    }
}
