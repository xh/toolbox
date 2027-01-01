import type {ColChooserMode, ColumnOrGroupSpec, ColumnSpec} from '@xh/hoist/cmp/grid';
import {GridModel} from '@xh/hoist/cmp/grid';
import type {PlainObject} from '@xh/hoist/core';
import {HoistModel, managed, XH} from '@xh/hoist/core';
import {bindable, computed, observableRef} from '@xh/hoist/mobx';
import type {AddColumnHost} from './AddColumnDialog';
import {AddColumnDialogModel} from './AddColumnDialog';
import type {CustomColumn, GridSize, GroupOption} from './generateColumns';
import {
    collectChooserGroups,
    collectGroups,
    generateGridData,
    mergeCustomColumns
} from './generateColumns';

export class ColumnChooserTestModel extends HoistModel implements AddColumnHost {
    @bindable accessor size: GridSize = 'medium';
    @bindable accessor chooserMode: ColChooserMode = 'modal';
    @bindable accessor lockColumnGroups = true;
    @bindable accessor enableColumnPinning = true;

    @observableRef accessor customColumns: CustomColumn[] = [];
    @managed @observableRef accessor gridModel: GridModel;
    @managed addColumnModel = new AddColumnDialogModel(this);

    private baseColumns: ColumnOrGroupSpec[] = [];
    private records: PlainObject[] = [];

    @computed
    get columnStateJson(): string {
        return JSON.stringify(this.gridModel.columnState, null, 2);
    }

    /** Generated groups (id + header label) + any new groups created via the Add Column form. */
    get groupOptions(): GroupOption[] {
        const base = collectGroups(this.baseColumns),
            baseIds = new Set(base.map(o => o.value)),
            custom = this.customColumns.map(c => c.group).filter(g => g && !baseIds.has(g));
        return [...base, ...Array.from(new Set(custom)).map(g => ({value: g, label: g}))];
    }

    /** Generated chooser groups + any new ones created via the Add Column form. */
    get chooserGroupIds(): string[] {
        const base = collectChooserGroups(this.baseColumns),
            custom = this.customColumns
                .map(c => c.spec.chooserGroup)
                .filter(g => g && !base.includes(g));
        return [...base, ...Array.from(new Set(custom))];
    }

    constructor() {
        super();
        this.gridModel = this.createGridModel();

        this.addReaction({
            track: () => [
                this.size,
                this.chooserMode,
                this.lockColumnGroups,
                this.enableColumnPinning,
                this.customColumns
            ],
            run: () => {
                XH.safeDestroy(this.gridModel);
                this.gridModel = this.createGridModel();
                this.loadAsync().catchDefault();
            }
        });
    }

    addColumn(spec: ColumnSpec, group: string) {
        this.customColumns = [...this.customColumns, {spec, group}];
    }

    override async doLoadAsync() {
        this.gridModel.loadData(this.records);
    }

    private createGridModel(): GridModel {
        const {columns, records} = generateGridData(this.size);
        this.baseColumns = columns;
        this.records = records;
        return new GridModel({
            store: {idSpec: 'id'},
            emptyText: 'No records found...',
            colChooserModel: {
                mode: this.chooserMode,
                columnLibrary: true,
                panelConfig: {defaultSize: 600}
            },
            useVirtualColumns: true,
            lockColumnGroups: this.lockColumnGroups,
            enableColumnPinning: this.enableColumnPinning,
            columns: mergeCustomColumns(columns, this.customColumns)
        });
    }
}
