import type {CallContextLike, PlainObject} from '@xh/hoist/core';
import {XH} from '@xh/hoist/core';
import type {FieldSpec} from '@xh/hoist/data';
import {LocalDate} from '@xh/hoist/utils/datetime';

/** Store fields for daily prices - one row per day and symbol. */
export const PRICE_FIELDS: FieldSpec[] = [
    {name: 'date', type: 'localDate', displayName: 'Date'},
    {name: 'symbol', type: 'string', displayName: 'Symbol'},
    {name: 'close', type: 'number', displayName: 'Close'},
    {name: 'volume', type: 'number', displayName: 'Volume'}
];

/** Load daily prices for the given symbols, as flat rows for a `TimeSeriesChartModel` store. */
export async function loadPriceRowsAsync(
    symbols: string[],
    ctx: CallContextLike
): Promise<PlainObject[]> {
    const bySymbol = await Promise.all(
        symbols.map(async symbol => {
            const prices = await XH.fetchJson(
                {url: `portfolio/prices/${encodeURIComponent(symbol)}`},
                ctx
            );
            return prices.map(it => ({
                date: LocalDate.get(it.day),
                symbol,
                close: it.close,
                volume: it.volume
            }));
        })
    );
    return bySymbol.flat();
}
