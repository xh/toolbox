// The demo's data source stands in for a server, so it must keep the contract a real one keeps:
// exact row counts, the requested columns, and sorts with empty values last and stable ties.
import type {ChatDataLoadSpec} from '@xh/hoist-chat-kit/genui';
import {describe, expect, it} from 'vitest';
import {createResults, POSITIONS_ID, TRADES_ID} from './dataByReferenceResults';
import {SyntheticDataSource} from './syntheticData';

const source = new SyntheticDataSource({results: createResults(), minDelayMs: 0, maxDelayMs: 0});

function load(spec: Partial<ChatDataLoadSpec>) {
    return source.loadAsync({
        artifactId: TRADES_ID,
        artifact: source.artifact(TRADES_ID),
        columns: ['tradeId', 'pnl'],
        offset: 0,
        limit: 10,
        sortBy: [],
        signal: new AbortController().signal,
        ...spec
    });
}

describe('SyntheticDataSource', () => {
    it('announces each result with its columns and row count, and no rows', () => {
        const artifact = source.artifact(POSITIONS_ID);
        expect(artifact.totalRows).toBe(50_000);
        expect(artifact.columns).toHaveLength(30);
        expect(artifact.rows).toBeUndefined();
        expect(artifact.columns[0]).not.toHaveProperty('value');
    });

    it('returns exactly the rows and columns requested, the same in every load', async () => {
        const first = await load({offset: 84_995, limit: 10}),
            again = await load({offset: 84_995, limit: 10});
        expect(first.rows).toHaveLength(5);
        expect(first.columns.map(it => it.name)).toEqual(['tradeId', 'pnl']);
        expect(Object.keys(first.rows[0])).toEqual(['tradeId', 'pnl']);
        expect(again.rows).toEqual(first.rows);
    });

    it.each(['asc', 'desc'])(
        'sorts %s with empty values last and ties in their own order',
        async dir => {
            const {rows} = await load({
                    columns: ['tradeId', 'pnl'],
                    limit: 85_000,
                    sortBy: [`pnl|${dir}`]
                }),
                values = rows.map(it => it.pnl),
                firstNull = values.indexOf(null),
                sign = dir === 'desc' ? -1 : 1;

            expect(firstNull).toBeGreaterThan(0);
            expect(values.slice(firstNull).every(it => it == null)).toBe(true);
            for (let idx = 1; idx < rows.length; idx++) {
                const [a, b] = [rows[idx - 1], rows[idx]];
                if (a.pnl == null || b.pnl == null) continue;
                expect(sign * (b.pnl - a.pnl)).toBeGreaterThanOrEqual(0);
                if (a.pnl === b.pnl) expect(b.tradeId).toBeGreaterThan(a.tradeId);
            }
        }
    );

    it('pages a sort with no row repeated or skipped', async () => {
        const sortBy = ['symbol|asc'],
            pages = await Promise.all(
                [0, 1, 2].map(idx => load({offset: idx * 1_000, limit: 1_000, sortBy}))
            ),
            whole = await load({limit: 3_000, sortBy});
        expect(pages.flatMap(it => it.rows)).toEqual(whole.rows);
    });

    it('rejects a load that is aborted', async () => {
        const slow = new SyntheticDataSource({results: createResults()}),
            ctrl = new AbortController(),
            loading = slow.loadAsync({
                artifactId: TRADES_ID,
                artifact: slow.artifact(TRADES_ID),
                columns: ['tradeId'],
                offset: 0,
                limit: 1,
                sortBy: [],
                signal: ctrl.signal
            });
        ctrl.abort();
        await expect(loading).rejects.toThrow('aborted');
    });
});
