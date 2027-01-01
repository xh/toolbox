import type {StoreRecordId} from '@xh/hoist/data';
import type {GridHelper, GridRecord} from '../hoist/GridHelper';
import {expect, test} from '../hoist/test';

/** Fields of the Standard Grid's trade records that these specs read. */
interface Trade {
    company: string;
    city: string;
}

/**
 * Behavior of the Standard Grid demo. Expected values come from the grid's records, never from
 * literal server data. Nothing here writes server state: the demo's grid has no persistence.
 */
test.describe('standard grid', {tag: ['@behavior', '@grids', '@desktop']}, () => {
    // The grid sorts strings with `localeCompare`, so pin the locale the expected order uses.
    test.use({locale: 'en-US'});

    let grid: GridHelper;

    test.beforeEach(async ({hoist}) => {
        await hoist.openRouteAsync('app', 'default.grids.standard');
        grid = hoist.grid('standard-grid');
        await expect(grid).not.toHaveRecordCount(0);
    });

    test('loads its records, and the count label agrees', async () => {
        const records = await grid.getRecordsAsync<Trade>({all: true}),
            {recordCount, displayedIds} = await grid.getStateAsync(),
            company = companyLookup(records);

        expect(recordCount).toBe(records.length);
        expect(displayedIds.length).toBe(recordCount);
        await expect(grid.sub('count-label')).toHaveText(countLabel(recordCount));
        await expect(grid.cellAt(0, 'company')).toHaveText(company(displayedIds[0]));
    });

    test('a header click sorts, and a second click reverses', async () => {
        const records = await grid.getRecordsAsync<Trade>(),
            company = companyLookup(records),
            asc = records.map(it => it.data.company).sort(compareText),
            displayedCompanies = async () => (await grid.getStateAsync()).displayedIds.map(company);

        await expect(grid).not.toHaveSortBy('company|asc');

        await grid.clickHeaderAsync('company');
        await expect(grid).toHaveSortBy('company|asc');
        await expect.poll(displayedCompanies).toEqual(asc);
        await expectTopCompanies(grid, asc);

        await grid.clickHeaderAsync('company');
        await expect(grid).toHaveSortBy('company|desc');
        const desc = [...asc].reverse();
        await expect.poll(displayedCompanies).toEqual(desc);
        await expectTopCompanies(grid, desc);
    });

    test('row clicks select, and modifier clicks build a multi-selection', async () => {
        const company = companyLookup(await grid.getRecordsAsync<Trade>()),
            {displayedIds: ids} = await grid.getStateAsync(),
            selBar = grid.sub('selection-bar'),
            header = grid.header('company'),
            countText = grid.sub('count-label');

        await grid.clickRowAsync(ids[1], {colId: 'company'});
        await expect(grid).toHaveSelectedIds([ids[1]]);
        await expect(selBar).toHaveText(`Selected ${company(ids[1])}`);
        await expect(header).toHaveText(`Company (${company(ids[1])})`);

        // Shift extends from the last clicked row.
        await grid.clickRowAsync(ids[4], {colId: 'company', modifiers: ['Shift']});
        await expect(grid).toHaveSelectedIds(ids.slice(1, 5));
        await expect(selBar).toHaveText('Selected 4 companies');
        await expect(header).toHaveText('Company');
        await expect(countText).toHaveText(/\(4 selected\)$/);

        // Ctrl or Meta toggles one row, in or out.
        await grid.clickRowAsync(ids[7], {colId: 'company', modifiers: ['ControlOrMeta']});
        await expect(grid).toHaveSelectedIds([...ids.slice(1, 5), ids[7]]);
        await grid.clickRowAsync(ids[2], {colId: 'company', modifiers: ['ControlOrMeta']});
        await expect(grid).toHaveSelectedIds([ids[1], ids[3], ids[4], ids[7]]);
        await expect(selBar).toHaveText('Selected 4 companies');
    });

    test('the filter field filters rows, and clearing it restores them', async () => {
        const records = await grid.getRecordsAsync<Trade>({all: true}),
            term = pickCity(records),
            // The field matches the start of any word in a visible column. The other visible
            // columns show numbers, dates and a flag, which a city name cannot match.
            match = new RegExp(`(^|\\W)${escapeRegExp(term)}`, 'i'),
            expected = records
                .filter(it => match.test(it.data.company) || match.test(it.data.city))
                .map(it => it.id),
            filterField = grid.sub('filter-field'),
            displayedIds = async () => sortIds((await grid.getStateAsync()).displayedIds);

        await filterField.fill(term);
        await expect(grid).toHaveRecordCount(expected.length);
        await expect.poll(displayedIds).toEqual(sortIds(expected));
        await expect(grid.sub('count-label')).toHaveText(countLabel(expected.length));

        await grid.sub('filter-field-clear-btn').click();
        await expect(filterField).toHaveValue('');
        await expect(grid).toHaveRecordCount(records.length);
        await expect(grid.sub('count-label')).toHaveText(countLabel(records.length));
    });

    test('the grouping chooser groups by a dimension', async ({page}) => {
        const cities = new Set((await grid.getRecordsAsync<Trade>()).map(it => it.data.city)),
            chooser = grid.sub('grouping-chooser'),
            editor = grid.sub('grouping-chooser-editor');

        await expect(grid).toHaveGroupBy([]);
        await chooser.click();
        await expect(editor).toBeVisible();
        await editor.getByRole('combobox').click();
        await page.getByRole('option', {name: 'City', exact: true}).click();

        await expect(grid).toHaveGroupBy(['city']);
        await chooser.click();
        await expect(editor).toBeHidden();
        await expect(chooser).toHaveText('City');

        await expect(grid.groupRows().first()).toBeVisible();
        const groupTexts = await grid.groupRows().allInnerTexts();
        for (const text of groupTexts) {
            expect(
                [...cities].some(city => text.startsWith(city)),
                text
            ).toBe(true);
        }
    });

    test('the context menu shows details for the clicked row', async ({hoist}) => {
        const company = companyLookup(await grid.getRecordsAsync<Trade>()),
            {displayedIds: ids} = await grid.getStateAsync(),
            id = ids[2];

        const menu = await grid.openContextMenuAsync(id, {colId: 'company'});
        await expect(grid).toHaveSelectedIds([id]);
        // The menu's heading names the clicked row.
        await expect(menu.getByRole('menuitem', {name: company(id), exact: true})).toBeVisible();

        await menu.getByTestId('view-details-action').click();
        await expect(menu).toBeHidden();
        await expect(hoist.toast(`You asked for ${company(id)} details.`)).toBeVisible();
        await hoist.dismissToastAsync(company(id));
    });

    test('the context menu compares a multi-selection', async ({hoist}) => {
        const {displayedIds: ids} = await grid.getStateAsync();

        await grid.selectViaModelAsync([ids[0], ids[1]]);
        await expect(grid).toHaveSelectedIds([ids[0], ids[1]]);

        // A right-click inside the selection keeps it.
        const menu = await grid.openContextMenuAsync(ids[1], {colId: 'company'});
        await expect(grid).toHaveSelectedIds([ids[0], ids[1]]);
        await menu.getByRole('menuitem', {name: 'Compare Selected'}).click();
        await expect(hoist.toast('You asked to compare 2 companies.')).toBeVisible();
    });

    test('the row action button shows on hover and shows details', async ({hoist}) => {
        const company = companyLookup(await grid.getRecordsAsync<Trade>()),
            {displayedIds: ids} = await grid.getStateAsync(),
            id = ids[2],
            button = grid.root.getByTestId(`view-details-action-${id}`);

        await expect(button).toBeHidden();
        await grid.row(id).hover();
        await expect(button).toBeVisible();

        await button.click();
        await expect(hoist.toast(`You asked for ${company(id)} details.`)).toBeVisible();
    });
});

//------------------
// Implementation
//------------------
/** Compare as the grid does for strings, in the locale pinned above. */
function compareText(a: string, b: string): number {
    return a.localeCompare(b, 'en-US');
}

/** Lookup of company name by record id, failing loudly for an unknown id. */
function companyLookup(records: GridRecord<Trade>[]): (id: StoreRecordId) => string {
    const byId = new Map(records.map(it => [it.id, it.data.company]));
    return id => {
        if (!byId.has(id)) throw new Error(`No record with id ${id}`);
        return byId.get(id);
    };
}

/** The count label's text for a record count, e.g. "1,234 companies". */
function countLabel(count: number): RegExp {
    const unit = count === 1 ? 'company' : 'companies';
    return new RegExp(`^${count.toLocaleString('en-US')} ${unit}`);
}

/** Check that the top rendered rows show the expected companies, in order. */
async function expectTopCompanies(grid: GridHelper, expected: string[]): Promise<void> {
    for (let i = 0; i < Math.min(5, expected.length); i++) {
        await expect(grid.cellAt(i, 'company')).toHaveText(expected[i]);
    }
}

/** A city some records have and others do not, so a filter on it is a real test. */
function pickCity(records: GridRecord<Trade>[]): string {
    const counts = new Map<string, number>();
    records.forEach(({data}) => counts.set(data.city, (counts.get(data.city) ?? 0) + 1));
    const city = [...counts.keys()].find(it => it && counts.get(it) < records.length);
    if (!city) throw new Error('No city splits the records - cannot test the filter.');
    return city;
}

function sortIds(ids: StoreRecordId[]): string[] {
    return ids.map(String).sort();
}

function escapeRegExp(s: string): string {
    return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
