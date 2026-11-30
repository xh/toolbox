import {grid, GridModel} from '@xh/hoist/cmp/grid';
import {div, filler, span} from '@xh/hoist/cmp/layout';
import type {SizingMode} from '@xh/hoist/core';
import {creates, hoistCmp, HoistModel, XH} from '@xh/hoist/core';
import {
    booleanEditor,
    dateEditor,
    numberEditor,
    selectEditor,
    textEditor
} from '@xh/hoist/desktop/cmp/grid';
import {buttonGroupInput} from '@xh/hoist/desktop/cmp/input';
import {button} from '@xh/hoist/cmp/button';
import {panel} from '@xh/hoist/desktop/cmp/panel';
import {bindable, bindableRef} from '@xh/hoist/mobx';
import {LocalDate} from '@xh/hoist/utils/datetime';
import type {ReactElement} from 'react';
import './InputLabPanel.scss';

/**
 * Input States lab - Grid editors. One grid in the chosen sizing mode, with row 0 in full-row
 * editing and the rows below as the reference for cell text. Includes narrow Number and Date
 * columns and a Select holding a long value. Hidden route: /app/forms/inputLabGrid.
 *
 * The harness switches modes with `window.ilGridMode(mode)`, which rebuilds the grid and starts
 * editing again.
 */
export const inputLabGridPanel = hoistCmp.factory({
    displayName: 'InputLabGridPanel',
    model: creates(() => InputLabGridModel),

    render({model}) {
        return panel({
            className: 'tb-input-lab',
            tbar: [
                span('Sizing mode'),
                buttonGroupInput({
                    bind: 'mode',
                    items: MODES.map(m => button({text: m, value: m}))
                }),
                filler(),
                span(`Editing row 0: ${model.editing ? 'yes' : 'no'}`)
            ],
            item: div({
                style: {display: 'flex', width: 1300, height: 260},
                item: grid({key: model.gridModel.xhId, model: model.gridModel})
            })
        });
    }
});

const MODES: SizingMode[] = ['tiny', 'compact', 'standard', 'large'];
const OPTIONS = ['Alpha', 'Bravo', 'Charlie', 'A long category name that will not fit'];

class InputLabGridModel extends HoistModel {
    @bindable accessor mode: SizingMode = 'standard';
    @bindable accessor editing = false;
    @bindableRef accessor gridModel: GridModel = this.createGridModel();

    constructor() {
        super();
        (window as any).ilGridMode = (m: SizingMode) => (this.mode = m);
        this.addReaction({
            track: () => this.mode,
            run: () => {
                this.editing = false;
                const old = this.gridModel;
                this.gridModel = this.createGridModel();
                XH.safeDestroy(old);
            }
        });
        this.addReaction({
            track: () => [this.gridModel, this.gridModel.isReady],
            run: ([gm, ready]) => {
                if (!ready) return;
                (gm as GridModel)
                    .beginEditAsync({record: (gm as GridModel).store.records[0]})
                    .then(() => (this.editing = true))
                    .catch(e => XH.handleException(e, {showAlert: false}));
            }
        });
    }

    override destroy() {
        delete (window as any).ilGridMode;
        XH.safeDestroy(this.gridModel);
        super.destroy();
    }

    private createGridModel() {
        const row = (id: number, name: string) => ({
            id,
            name,
            amount: 12345.67,
            category: id === 1 ? OPTIONS[3] : 'Bravo',
            date: LocalDate.get('2026-01-15'),
            active: true,
            amountNarrow: 1234567,
            dateNarrow: LocalDate.get('2026-01-15'),
            categoryLong: OPTIONS[3]
        });
        const editable = (field: string, editor: (p: any) => ReactElement, width = 140) => ({
            field,
            width,
            editable: true,
            editor
        });
        return new GridModel({
            sizingMode: this.mode,
            fullRowEditing: true,
            clicksToEdit: 2,
            store: {
                data: [row(1, 'First record'), row(2, 'Second record'), row(3, 'Third record')],
                fields: [
                    {name: 'name', type: 'string'},
                    {name: 'amount', type: 'number'},
                    {name: 'category', type: 'string'},
                    {name: 'date', type: 'localDate'},
                    {name: 'active', type: 'bool'},
                    {name: 'amountNarrow', type: 'number'},
                    {name: 'dateNarrow', type: 'localDate'},
                    {name: 'categoryLong', type: 'string'}
                ]
            },
            columns: [
                editable('name', textEditor),
                editable('amount', numberEditor),
                editable('category', p =>
                    selectEditor({...p, inputProps: {...p.inputProps, options: OPTIONS}})
                ),
                editable('date', dateEditor),
                editable('active', booleanEditor, 80),
                editable('amountNarrow', numberEditor, 60),
                editable('dateNarrow', dateEditor, 60),
                editable(
                    'categoryLong',
                    p => selectEditor({...p, inputProps: {...p.inputProps, options: OPTIONS}}),
                    120
                )
            ]
        });
    }
}
