import {grid, GridModel} from '@xh/hoist/cmp/grid';
import {div} from '@xh/hoist/cmp/layout';
import type {SizingMode} from '@xh/hoist/core';
import {creates, hoistCmp, HoistModel, XH} from '@xh/hoist/core';
import {
    booleanEditor,
    dateEditor,
    numberEditor,
    selectEditor,
    textAreaEditor,
    textEditor
} from '@xh/hoist/desktop/cmp/grid';
import {panel} from '@xh/hoist/desktop/cmp/panel';
import {bindableRef} from '@xh/hoist/mobx';
import {LocalDate} from '@xh/hoist/utils/datetime';
import type {ReactElement} from 'react';
import './InputLabPanel.scss';

/**
 * Input States lab - Grid editing harness. One grid holding every inline editor, driven by the
 * input-layout runner through `window.ilGE`. Hidden route: /app/forms/inputLabGridEdit.
 *
 * - `configure({mode, fullRow, clicksToEdit, enterDown})` rebuilds the grid and resolves when it
 *   is ready. `enterDown` makes Enter move to the cell below.
 * - `beginEdit(row, colId?)` starts an edit (the whole row in full-row mode), `endEdit()` stops it.
 * - `value(row, field)` reads a record value. `reset()` restores the original data.
 *
 * Row 1 holds an invalid Amount (a rule wants it positive), row 3's Name is not editable, Locked is
 * never editable, Toggle is a Boolean editor with quickToggle, and Notes and Wide Select are popups.
 */
export const inputLabGridEditPanel = hoistCmp.factory({
    displayName: 'InputLabGridEditPanel',
    model: creates(() => InputLabGridEditModel),

    render({model}) {
        const {gridModel, enterDown} = model;
        return panel({
            className: 'tb-input-lab',
            item: div({
                style: {display: 'flex', width: 1560, height: 220},
                item: grid({
                    key: gridModel.xhId,
                    model: gridModel,
                    agOptions: enterDown
                        ? {enterNavigatesVertically: true, enterNavigatesVerticallyAfterEdit: true}
                        : {}
                })
            })
        });
    }
});

const OPTIONS = [
    'Alpha',
    'Bravo',
    'Charlie',
    'Charlotte',
    'Delta',
    'A long category name that will not fit'
];

interface GridEditConfig {
    mode?: SizingMode;
    fullRow?: boolean;
    clicksToEdit?: number;
    enterDown?: boolean;
}

const ROWS = () =>
    [1, 2, 3, 4].map(id => ({
        id,
        name: ['First record', 'Second record', 'Locked name', 'Fourth record'][id - 1],
        amount: id === 2 ? -5 : 12345.67,
        category: id === 1 ? 'Bravo' : 'Alpha',
        date: LocalDate.get('2026-01-15'),
        active: true,
        toggle: false,
        notes: 'A note',
        selectWide: 'Bravo',
        locked: 'Read-only',
        amountNarrow: 1234567,
        dateNarrow: LocalDate.get('2026-01-15')
    }));

class InputLabGridEditModel extends HoistModel {
    @bindableRef accessor gridModel: GridModel;
    enterDown = false;

    private editConfig: GridEditConfig = {mode: 'standard', fullRow: false, clicksToEdit: 2};

    constructor() {
        super();
        this.gridModel = this.createGridModel();
        (window as any).ilGE = {
            configure: (cfg: GridEditConfig) => this.configureAsync(cfg),
            beginEdit: (row: number, colId?: string) =>
                this.gridModel.beginEditAsync({record: this.gridModel.store.records[row], colId}),
            endEdit: () => this.gridModel.endEditAsync(),
            value: (row: number, field: string) => this.gridModel.store.records[row]?.data[field],
            reset: () => this.configureAsync({})
        };
    }

    override destroy() {
        delete (window as any).ilGE;
        XH.safeDestroy(this.gridModel);
        super.destroy();
    }

    private async configureAsync(cfg: GridEditConfig) {
        this.editConfig = {...this.editConfig, ...cfg};
        this.enterDown = !!this.editConfig.enterDown;
        const old = this.gridModel;
        this.gridModel = this.createGridModel();
        XH.safeDestroy(old);
        // Wait for the grid to render, then validate so the invalid cell shows.
        for (let i = 0; i < 80 && !this.gridModel.isReady; i++)
            await new Promise(r => setTimeout(r, 50));
        await this.gridModel.store.validateAsync();
        return true;
    }

    private createGridModel() {
        const {mode, fullRow, clicksToEdit} = this.editConfig;
        const col = (field: string, editor: (p: any) => ReactElement, width = 130, extra = {}) => ({
            field,
            width,
            editable: true,
            editor,
            ...extra
        });
        const selectOf =
            (inputProps = {}) =>
            (p: any) =>
                selectEditor({
                    ...p,
                    inputProps: {...p.inputProps, options: OPTIONS, ...inputProps}
                });
        return new GridModel({
            sizingMode: mode,
            fullRowEditing: fullRow,
            clicksToEdit,
            store: {
                data: ROWS(),
                fields: [
                    {name: 'name', type: 'string'},
                    {
                        name: 'amount',
                        type: 'number',
                        rules: [({value}) => (value < 0 ? 'Amount must be positive' : null)]
                    },
                    {name: 'category', type: 'string'},
                    {name: 'date', type: 'localDate'},
                    {name: 'active', type: 'bool'},
                    {name: 'toggle', type: 'bool'},
                    {name: 'notes', type: 'string'},
                    {name: 'selectWide', type: 'string'},
                    {name: 'locked', type: 'string'},
                    {name: 'amountNarrow', type: 'number'},
                    {name: 'dateNarrow', type: 'localDate'}
                ]
            },
            columns: [
                col('name', textEditor, 140, {editable: ({record}) => record.id !== 3}),
                col('amount', numberEditor, 120, {align: 'right'}),
                col('category', selectOf(), 130),
                col('date', dateEditor, 130),
                col('active', p => booleanEditor({...p, quickToggle: false}), 80),
                col('toggle', p => booleanEditor({...p, quickToggle: true}), 80),
                col('notes', textAreaEditor, 140, {editorIsPopup: true}),
                col('selectWide', selectOf({width: 600}), 130, {editorIsPopup: true}),
                {field: 'locked', width: 110, editable: false},
                col('amountNarrow', numberEditor, 60, {align: 'right'}),
                col('dateNarrow', dateEditor, 60)
            ]
        });
    }
}
