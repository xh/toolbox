import type {PlainObject} from '@xh/hoist/core';
import type {QueryConfig, View, ViewRowData} from '@xh/hoist/data';
import {initTestAppAsync} from '@xh/hoist/test-support';
import {beforeAll, beforeEach, describe, expect, it, onTestFinished} from 'vitest';
import {CubeModel} from './CubeModel';

/**
 * The derived fields of the Cube test page. `notional` derives at each order and sums, while
 * `commissionBps` derives on every row and pivot cell from the sums of that row or cell.
 */
describe('CubeModel derived fields', () => {
    let model: CubeModel;

    beforeAll(() => initTestAppAsync());

    beforeEach(async () => {
        model = new CubeModel({updateFreq: 0, maxPatchRatio: null});
        onTestFinished(() => model.destroy());
        await model.cube.loadDataAsync(ORDERS);
    });

    it('sums the notional of each order, buys and sells alike', () => {
        const view = connectView();

        // A product of the totals would give fund A (10 - 5) * price.
        expect(rowAt(view, 'A').notional).toBe(1000 + 1000);
        expect(rowAt(view).notional).toBe(1000 + 1000 + 4000);
    });

    it('computes commission bps from the sums of each row', () => {
        const view = connectView();

        expect(rowAt(view, 'A').commissionBps).toBeCloseTo((6 / 2000) * 10000);
        expect(rowAt(view, 'B').commissionBps).toBeCloseTo((4 / 4000) * 10000);
        // Neither the sum nor the average of the two funds.
        expect(rowAt(view).commissionBps).toBeCloseTo((10 / 6000) * 10000);
    });

    it('computes commission bps from the sums of each pivot cell', () => {
        const view = connectView({
            pivot: {dimensions: ['region'], measures: ['commissionBps']}
        });

        expect(rowAt(view, 'A')['EU>>commissionBps']).toBeCloseTo((2 / 1000) * 10000);
        expect(rowAt(view)['US>>commissionBps']).toBeCloseTo((8 / 5000) * 10000);
    });

    it('follows a streamed commission, and leaves other funds alone', async () => {
        const view = connectView();

        await model.cube.updateDataAsync([{...ORDERS[0], commission: 14, rev: 2}]);
        expect(rowAt(view, 'A').commissionBps).toBeCloseTo((16 / 2000) * 10000);
        expect(rowAt(view, 'B').commissionBps).toBeCloseTo((4 / 4000) * 10000);
        expect(rowAt(view).commissionBps).toBeCloseTo((20 / 6000) * 10000);
    });

    it('shows no commission bps once a fund closes, though rounding leaves a notional', async () => {
        // Prices whose sum does not return to exactly zero as each order closes in turn.
        const orders = [0.3, 0.2, 0.1].map((price, idx) => ({
            ...ORDERS[0],
            id: `r${idx}`,
            quantity: 1,
            price
        }));
        await model.cube.loadDataAsync(orders);
        const view = connectView();
        expect(rowAt(view, 'A').commissionBps).toBeGreaterThan(0);

        for (const order of orders) {
            await model.cube.updateDataAsync([{...order, quantity: 0, rev: 2}]);
        }
        expect(rowAt(view, 'A').notional).not.toBe(0);
        expect(rowAt(view, 'A').commissionBps).toBeNull();
    });

    // Queries the ratio alone - its inputs come with it. Querying all fields would add
    // `pctCommission`, a percent of total, which has the View rebuild on every update.
    function connectView(query: Partial<QueryConfig> = {}): View {
        const view = model.cube.createView({
            query: {
                dimensions: ['fund'],
                fields: ['commissionBps'],
                includeRoot: true,
                ...query
            },
            connect: true
        });
        onTestFinished(() => view.destroy());
        return view;
    }
});

// Fund A buys in the US and sells in the EU. Fund B trades in the US only.
const ORDERS: PlainObject[] = [
    {id: 'o1', fund: 'A', region: 'US', quantity: 10, price: 100, commission: 4, rev: 1},
    {id: 'o2', fund: 'A', region: 'EU', quantity: -5, price: 200, commission: 2, rev: 1},
    {id: 'o3', fund: 'B', region: 'US', quantity: 40, price: 100, commission: 4, rev: 1}
];

/** The row for a fund, or the grand total if none is given. */
function rowAt(view: View, fund?: string): ViewRowData {
    const [root] = view.result.rows;
    return fund ? root.children.find(it => it.cubeLabel === fund) : root;
}
