import type {Locator} from '@playwright/test';
import type {GridModel} from '@xh/hoist/cmp/grid';
import type {StoreRecordId} from '@xh/hoist/data';
import {HoistComponent} from './HoistComponent';

/** Grid state read from the model in one round trip. */
export interface GridState {
    /** Records that pass the store filter, children included. */
    recordCount: number;
    /** Ids of the selected records, in selection order. */
    selectedIds: StoreRecordId[];
    /** Sorters as strings, e.g. `['profit_loss|desc|abs']`. */
    sortBy: string[];
    /** Column ids the grid groups by, outermost first. Empty when ungrouped. */
    groupBy: string[];
    /** Ids of the columns AG Grid displays, left to right, pinned columns included. */
    visibleColIds: string[];
    /**
     * Ids of the records in display order, after sort and filter. Leaf rows only: group rows are
     * left out, and so are records under a collapsed group. Read through the AG Grid API, so it
     * includes rows that are not rendered.
     */
    displayedIds: StoreRecordId[];
}

/** A store record, with its data serialized as JSON, e.g. dates as strings. */
export interface GridRecord<T = Record<string, any>> {
    id: StoreRecordId;
    data: T;
}

export type ClickModifier = 'Alt' | 'Control' | 'ControlOrMeta' | 'Meta' | 'Shift';

/**
 * Drives a Hoist `Grid`, found by the `testId` given to the `grid()` component.
 *
 * Actions go through the DOM. State and setup go through the `GridModel` Hoist registers for the
 * testId. Methods that change state through the model say so in their name, e.g.
 * {@link selectViaModelAsync}, so a spec reads clearly about what it drives and what it sets up.
 *
 * AG Grid renders only the rows in view. Locators for a row or cell find nothing for a row out of
 * view - {@link scrollToRecordAsync} brings it in. Row actions scroll for you.
 */
export class GridHelper extends HoistComponent<GridModel> {
    //------------------
    // Locators
    //------------------
    /**
     * The row of a record. AG Grid renders each row as one element that holds all its cells,
     * pinned columns included.
     */
    row(id: StoreRecordId): Locator {
        // Hoist sets AG Grid's row id to `StoreRecord.agId`, which is the record id with a prefix.
        return this.root.locator(`.ag-row[row-id=${cssString(`ag_${id}`)}]`);
    }

    /** The row rendered at a display index, counted from 0 at the top. */
    rowAt(index: number): Locator {
        return this.root.locator(`.ag-row[row-index="${index}"]`);
    }

    /** One cell of the row rendered at a display index. */
    cellAt(index: number, colId: string): Locator {
        return this.rowAt(index).locator(`.ag-cell[col-id=${cssString(colId)}]`);
    }

    /** One cell of a record's row. */
    cell(id: StoreRecordId, colId: string): Locator {
        return this.row(id).locator(`.ag-cell[col-id=${cssString(colId)}]`);
    }

    /** A column's header cell. */
    header(colId: string): Locator {
        return this.root.locator(`.ag-header-cell[col-id=${cssString(colId)}]`);
    }

    /** Group rows that are rendered. */
    groupRows(): Locator {
        return this.root.locator('.ag-row-group');
    }

    /** The grid's context menu, while it is open. AG Grid renders it outside the grid. */
    contextMenu(): Locator {
        return this.page.getByRole('menu', {name: 'Context Menu'});
    }

    //------------------
    // State
    //------------------
    /** Read the grid's state from its model, in one round trip. */
    async getStateAsync(): Promise<GridState> {
        return this.withModelAsync(model => {
            const {agApi, store, sortBy, groupBy} = model,
                displayedIds = [],
                visibleColIds = [];
            if (agApi && !agApi.isDestroyed()) {
                for (let i = 0, n = agApi.getDisplayedRowCount(); i < n; i++) {
                    const node = agApi.getDisplayedRowAtIndex(i);
                    if (node && !node.group && node.data) displayedIds.push(node.data.id);
                }
                agApi.getAllDisplayedColumns().forEach(it => visibleColIds.push(it.getColId()));
            }
            return {
                recordCount: store.count,
                selectedIds: [...model.selectedIds],
                sortBy: sortBy.map(it => it.toString()),
                groupBy: [...(groupBy ?? [])],
                visibleColIds,
                displayedIds
            };
        });
    }

    /**
     * Read the store's records from the model, for specs to compute expected values from. Records
     * that the store filter hides are included only with `all`.
     */
    async getRecordsAsync<T = Record<string, any>>({all = false} = {}): Promise<GridRecord<T>[]> {
        return this.withModelAsync((model, includeAll) => {
            const {store} = model,
                records = includeAll ? store.allRecords : store.records;
            // JSON drops what cannot cross to the test, and keeps types like LocalDate as
            // their string form.
            return JSON.parse(JSON.stringify(records.map(it => ({id: it.id, data: it.data}))));
        }, all);
    }

    //------------------
    // Actions
    //------------------
    /**
     * Click a record's row, scrolling it into view first if it is not rendered. Click a given
     * column's cell with `colId`, e.g. to avoid a cell with buttons in it.
     */
    async clickRowAsync(
        id: StoreRecordId,
        opts: {colId?: string; modifiers?: ClickModifier[]} = {}
    ): Promise<void> {
        await this.ensureRenderedAsync(id);
        const target = opts.colId ? this.cell(id, opts.colId) : this.row(id);
        await target.click({modifiers: opts.modifiers});
    }

    /**
     * Right-click a record's row and wait for the context menu, which is returned. The grid selects
     * the row first, unless it is already part of the selection.
     */
    async openContextMenuAsync(id: StoreRecordId, opts: {colId?: string} = {}): Promise<Locator> {
        await this.ensureRenderedAsync(id);
        const target = opts.colId ? this.cell(id, opts.colId) : this.row(id);
        await target.click({button: 'right'});
        const menu = this.contextMenu();
        await menu.waitFor();
        return menu;
    }

    /**
     * Click a column header, which moves its sort to the next step. Shift adds the column to the
     * existing sort.
     *
     * Hoist debounces header clicks by 300ms, and a second click inside that window replaces the
     * first. Check the result of one click, e.g. with `toHaveSortBy`, before the next.
     */
    async clickHeaderAsync(colId: string, opts: {modifiers?: ClickModifier[]} = {}): Promise<void> {
        await this.header(colId).click({modifiers: opts.modifiers});
    }

    /**
     * Scroll a record's row into view, expanding collapsed groups above it, and wait until it is
     * rendered. Uses `GridModel.ensureRecordsVisibleAsync()`, as scrolling is not under test.
     */
    async scrollToRecordAsync(id: StoreRecordId): Promise<void> {
        const found = await this.withModelAsync(async (model, recId) => {
            const rec = model.store.getById(recId);
            if (!rec) return false;
            await model.ensureRecordsVisibleAsync(rec);
            return true;
        }, id);
        if (!found) throw new Error(`${this.description}: no record with id ${id} in the store.`);
        await this.row(id).waitFor();
    }

    //------------------
    // Setup through the model
    //------------------
    /** Select records by id through the model, replacing the selection, and scroll to them. */
    async selectViaModelAsync(ids: StoreRecordId[]): Promise<void> {
        await this.withModelAsync((model, recIds) => model.selectAsync(recIds), ids);
    }

    //------------------
    // Implementation
    //------------------
    private async ensureRenderedAsync(id: StoreRecordId): Promise<void> {
        if (!(await this.row(id).count())) await this.scrollToRecordAsync(id);
    }
}

/** A value as a quoted CSS string, for attribute selectors. */
function cssString(value: string): string {
    return `"${value.replace(/["\\]/g, '\\$&')}"`;
}
