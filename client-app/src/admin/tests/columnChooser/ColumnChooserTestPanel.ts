import type {ColChooserMode, ColumnOrGroupSpec, ColumnSpec} from '@xh/hoist/cmp/grid';
import {grid, GridModel} from '@xh/hoist/cmp/grid';
import {filler, hframe, span} from '@xh/hoist/cmp/layout';
import {storeFilterField} from '@xh/hoist/cmp/store';
import type {PlainObject} from '@xh/hoist/core';
import {creates, hoistCmp, HoistModel, managed, XH} from '@xh/hoist/core';
import {button} from '@xh/hoist/cmp/button';
import {colChooserButton, exportButton} from '@xh/hoist/desktop/cmp/button';
import {buttonGroupInput, jsonInput} from '@xh/hoist/desktop/cmp/input';
import {switchInput} from '@xh/hoist/cmp/input';
import {panel} from '@xh/hoist/desktop/cmp/panel';
import {toolbarSep} from '@xh/hoist/desktop/cmp/toolbar';
import {Icon} from '@xh/hoist/icon';
import {bindable, computed, observableRef} from '@xh/hoist/mobx';
import type {AddColumnHost} from './AddColumnDialog';
import {addColumnDialog, AddColumnDialogModel} from './AddColumnDialog';
import type {CustomColumn, GridSize, GroupOption} from './generateColumns';
import {
    collectChooserGroups,
    collectGroups,
    generateGridData,
    mergeCustomColumns
} from './generateColumns';

export const columnChooserTestPanel = hoistCmp.factory({
    model: creates(() => ColumnChooserTestModel),
    render({model}) {
        return panel({
            title: 'Tests › Column Chooser',
            icon: Icon.gridPanel(),
            tbar: [
                span('Columns'),
                buttonGroupInput({
                    bind: 'size',
                    children: [
                        button({text: 'Small', value: 'small'}),
                        button({text: 'Medium', value: 'medium'}),
                        button({text: 'Large', value: 'large'})
                    ]
                }),
                toolbarSep(),
                span('Chooser'),
                buttonGroupInput({
                    bind: 'chooserMode',
                    children: [
                        button({text: 'Modal', value: 'modal'}),
                        button({text: 'Docked', value: 'docked'})
                    ]
                }),
                toolbarSep(),
                switchInput({bind: 'lockColumnGroups', label: 'Lock Groups', labelSide: 'left'}),
                switchInput({bind: 'enableColumnPinning', label: 'Pinning', labelSide: 'left'}),
                toolbarSep(),
                button({
                    text: 'Add Column',
                    icon: Icon.add(),
                    onClick: () => model.addColumnModel.open()
                }),
                filler(),
                storeFilterField({gridModel: model.gridModel}),
                colChooserButton({gridModel: model.gridModel, text: 'Choose Columns'}),
                exportButton({gridModel: model.gridModel})
            ],
            children: [
                hframe(
                    // With `mode: 'docked'`, Grid renders the chooser to the right of the grid.
                    panel({flex: 1, children: grid({model: model.gridModel})}),
                    panel({
                        title: 'Column State',
                        icon: Icon.json(),
                        modelConfig: {
                            side: 'right',
                            defaultSize: 380,
                            collapsible: true,
                            resizable: true
                        },
                        children: jsonInput({
                            value: model.columnStateJson,
                            readonly: true,
                            language: 'json',
                            flex: 1,
                            width: '100%'
                        })
                    })
                ),
                addColumnDialog({model: model.addColumnModel})
            ]
        });
    }
});

class ColumnChooserTestModel extends HoistModel implements AddColumnHost {
    @bindable accessor size: GridSize = 'medium';
    @bindable accessor chooserMode: ColChooserMode = 'docked';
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
            enableExport: true,
            useVirtualColumns: true,
            lockColumnGroups: this.lockColumnGroups,
            enableColumnPinning: this.enableColumnPinning,
            columns: mergeCustomColumns(columns, this.customColumns)
        });
    }
}
