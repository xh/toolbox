import type {CallContextLike, PlainObject} from '@xh/hoist/core';
import {XH} from '@xh/hoist/core';
import type {FieldSpec} from '@xh/hoist/data';
import {groupBy, map, maxBy, minBy, sumBy} from 'lodash';
import {loadPriceRowsAsync} from './TimeSeriesData';

/**
 * Store fields for the XY examples. One store holds three kinds of row, and each series reads
 * only the rows that carry a number in its field:
 *  - one row per symbol, with its sector, gross exposure, P&L and return on gross.
 *  - two rows for a fitted line of return against exposure.
 *  - one row per day and symbol, with the day's price change.
 */
export const XY_FIELDS: FieldSpec[] = [
    {name: 'symbol', type: 'string', displayName: 'Symbol'},
    {name: 'sector', type: 'string', displayName: 'Sector'},
    {name: 'region', type: 'string', displayName: 'Region'},
    {name: 'gross', type: 'number', displayName: 'Gross Exposure'},
    {name: 'pnl', type: 'number', displayName: 'P&L'},
    {name: 'ret', type: 'number', displayName: 'Return'},
    {name: 'fit', type: 'number', displayName: 'Fitted Return'},
    {name: 'date', type: 'localDate', displayName: 'Date'},
    {name: 'change', type: 'number', displayName: 'Daily Change'}
];

/**
 * Load Toolbox's sample portfolio, aggregated to one row per symbol, plus a least-squares line of
 * return against gross exposure. The chart model never aggregates rows, so the totals and the fit
 * are computed here.
 */
export async function loadSymbolRowsAsync(ctx: CallContextLike): Promise<PlainObject[]> {
    const positions = await XH.portfolioService.getPricedRawPositionsAsync(ctx),
        symbols = map(groupBy(positions, 'symbol'), (rows, symbol) => {
            const gross = sumBy(rows, it => Math.abs(it.mktVal)),
                pnl = sumBy(rows, 'pnl');
            return {
                symbol,
                sector: rows[0].sector,
                region: rows[0].region,
                gross,
                pnl,
                ret: gross ? pnl / gross : null
            };
        }).filter(it => it.gross > 0 && it.ret != null);

    return [...symbols, ...fitRows(symbols)];
}

/** One row per day and symbol, for the first three symbols, with the change from the day before. */
export async function loadDailyChangeRowsAsync(ctx: CallContextLike): Promise<PlainObject[]> {
    const symbols = await XH.portfolioService.getSymbolsAsync(ctx),
        rows = await loadPriceRowsAsync(symbols.slice(0, 3), ctx);
    return map(groupBy(rows, 'symbol'), symbolRows =>
        symbolRows.slice(1).map((it, idx) => {
            const prev = symbolRows[idx].close;
            return {symbol: it.symbol, date: it.date, change: prev ? it.close / prev - 1 : null};
        })
    ).flat();
}

/** Two rows that draw the least-squares line of return against gross exposure. */
function fitRows(points: {gross: number; ret: number}[]): PlainObject[] {
    const n = points.length;
    if (n < 2) return [];
    const mx = sumBy(points, 'gross') / n,
        my = sumBy(points, 'ret') / n,
        sxx = sumBy(points, it => (it.gross - mx) ** 2),
        sxy = sumBy(points, it => (it.gross - mx) * (it.ret - my));
    if (!sxx) return [];
    const slope = sxy / sxx,
        at = (x: number) => ({gross: x, fit: my + slope * (x - mx)});
    return [at(minBy(points, 'gross').gross), at(maxBy(points, 'gross').gross)];
}
