import type {ColumnGroupSpec, ColumnSpec} from '@xh/hoist/cmp/grid';
import type {LoadSpec, PlainObject} from '@xh/hoist/core';
import {XH} from '@xh/hoist/core';
import type {
    AggregationContext,
    CubeConfig,
    CubeFieldSpec,
    ExternalAggregate,
    RowUpdate,
    ViewRow
} from '@xh/hoist/data';
import {
    Aggregator,
    Cube,
    KeyedUniqueAggregator,
    MaxByAggregator,
    MinByAggregator,
    WeightedAverageAggregator
} from '@xh/hoist/data';
import {fmtDateTime, fmtMillions, fmtNumber, fmtPercent} from '@xh/hoist/format';
import {groupBy, mapValues, maxBy, sortBy, uniq, uniqBy} from 'lodash';

/**
 * A Cube of portfolio positions, with a measure for each kind of aggregator. Shared by the Cube
 * Grid Aggregators and Performance examples.
 */
export function createPositionCube(config: Partial<CubeConfig> = {}): Cube {
    return new Cube({idSpec: 'id', fields: positionFields(), ...config});
}

/** Fields of {@link createPositionCube}: dimensions, then a measure for each kind of aggregator. */
export function positionFields(): CubeFieldSpec[] {
    return [
        ...['fund', 'trader', 'model', 'region', 'sector', 'symbol'].map(name => ({
            name,
            isDimension: true
        })),
        {name: 'positions', displayName: '# Pos', type: 'int', aggregator: 'LEAF_COUNT'},
        {name: 'mktVal', displayName: 'Mkt Val', type: 'number', aggregator: 'SUM'},
        {name: 'pnl', displayName: 'P&L', type: 'number', aggregator: 'SUM'},
        {name: 'avgPnl', displayName: 'Avg P&L', type: 'number', aggregator: 'AVG'},
        {name: 'lastTrade', type: 'date', aggregator: 'MAX'},
        {
            name: 'returnPct',
            displayName: 'Return',
            type: 'number',
            aggregator: new WeightedAverageAggregator('mktVal', {absolute: true})
        },
        {name: 'topLong', aggregator: new MaxByAggregator('mktVal')},
        {name: 'topShort', aggregator: new MinByAggregator('mktVal')},
        {
            name: 'fundNav',
            displayName: 'Fund NAV',
            type: 'number',
            aggregator: new KeyedUniqueAggregator({keyFields: ['fund'], acrossKeys: 'SUM'})
        },
        {
            name: 'fundManager',
            aggregator: new KeyedUniqueAggregator({
                keyFields: ['fund'],
                useNonStructuralKey: true
            })
        },
        {name: 'ytdReturn', displayName: 'YTD RoR', type: 'number', aggregator: 'EXTERNAL'},
        {
            name: 'hitRate',
            displayName: 'Hit Rate',
            type: 'number',
            aggregator: new HitRateAggregator()
        }
    ];
}

/** Load priced positions as rows for {@link createPositionCube}. */
export async function loadPositionsAsync(loadSpec: LoadSpec): Promise<PlainObject[]> {
    const [raw, orders] = await Promise.all([
        XH.portfolioService.getPricedRawPositionsAsync({loadSpec}),
        XH.portfolioService.getAllOrdersAsync({loadSpec})
    ]);

    // Time of the latest order behind each position.
    const lastTrades = mapValues(groupBy(orders, positionKey), it => maxBy(it, 'time').time);

    // Made-up values for each fund, as a fund feed would send them - copied onto each position.
    const funds = sortBy(uniq(raw.map(it => it.fund))),
        fundValues = new Map(
            funds.map((fund, idx) => [
                fund,
                {
                    fundNav: (idx + 1) * 250_000_000,
                    fundManager: FUND_MANAGERS[idx % FUND_MANAGERS.length]
                }
            ])
        );

    return raw.map((it, id) =>
        withPnlFields({
            ...it,
            ...fundValues.get(it.fund),
            id,
            lastTrade: lastTrades[positionKey(it)],
            topLong: it.symbol,
            topShort: it.symbol
        })
    );
}

/**
 * Made-up YTD returns for {@link loadPositionsAsync} rows, as a performance system would report
 * them: for the firm, each fund, each trader, and each trader's sleeve of a fund. Returns depend
 * on capital flows over the year, so cannot be derived from the positions.
 */
export function ytdReturns(rows: PlainObject[]): ExternalAggregate[] {
    const funds = sortBy(uniq(rows.map(it => it.fund))),
        traders = sortBy(uniq(rows.map(it => it.trader))),
        fundReturn = (fund: string) => FUND_RETURNS[funds.indexOf(fund) % FUND_RETURNS.length],
        traderReturn = (trader: string) =>
            TRADER_RETURNS[traders.indexOf(trader) % TRADER_RETURNS.length],
        sleeves = uniqBy(rows, it => `${it.fund}|${it.trader}`);

    return [
        {dims: {}, values: {ytdReturn: 0.064}},
        ...funds.map(fund => ({dims: {fund}, values: {ytdReturn: fundReturn(fund)}})),
        ...traders.map(trader => ({dims: {trader}, values: {ytdReturn: traderReturn(trader)}})),
        ...sleeves.map(({fund, trader}) => ({
            dims: {fund, trader},
            values: {ytdReturn: (fundReturn(fund) + traderReturn(trader)) / 2}
        }))
    ];
}

/**
 * Set the fields copied from a row's P&L and market value, which their measures aggregate with
 * other aggregators. Call again after either changes.
 */
export function withPnlFields(row: PlainObject): PlainObject {
    const {pnl, mktVal} = row;
    row.avgPnl = pnl;
    row.hitRate = pnl;
    row.returnPct = mktVal ? pnl / Math.abs(mktVal) : null;
    return row;
}

const pnlRenderer = v => fmtNumber(v, {precision: 0, colorSpec: true});

/** Columns for measures with a simple built-in aggregator. */
export const SIMPLE_COLUMNS: ColumnSpec[] = [
    {
        field: 'positions',
        width: 80,
        align: 'right',
        renderer: v => fmtNumber(v, {precision: 0})
    },
    {
        field: 'mktVal',
        width: 110,
        renderer: v => fmtMillions(v, {precision: 2, label: true})
    },
    {field: 'pnl', width: 110, absSort: true, renderer: pnlRenderer},
    {field: 'avgPnl', width: 100, absSort: true, renderer: pnlRenderer},
    {field: 'lastTrade', width: 130, renderer: v => fmtDateTime(v)}
];

/** Columns for measures with a multi-field built-in aggregator. */
export const MULTI_FIELD_COLUMNS: ColumnSpec[] = [
    {
        field: 'returnPct',
        width: 90,
        headerTooltip: 'WeightedAverageAggregator, weighted by the size of market value',
        renderer: v => fmtPercent(v, {precision: 2, colorSpec: true})
    },
    {
        field: 'topLong',
        width: 100,
        headerTooltip: 'MaxByAggregator - the symbol with the greatest market value'
    },
    {
        field: 'topShort',
        width: 100,
        headerTooltip: 'MinByAggregator - the symbol with the least market value'
    },
    {
        field: 'fundNav',
        width: 110,
        headerTooltip: 'KeyedUniqueAggregator, summing across funds',
        renderer: v => fmtMillions(v, {precision: 0, label: true})
    },
    {
        field: 'fundManager',
        width: 120,
        headerTooltip: 'KeyedUniqueAggregator with useNonStructuralKey'
    }
];

/** Columns for measures whose group values come from outside the Cube. */
export const EXTERNAL_COLUMNS: ColumnSpec[] = [
    {
        field: 'ytdReturn',
        width: 90,
        headerTooltip: 'EXTERNAL - reported for the firm, each fund, trader and sleeve',
        renderer: v => fmtPercent(v, {precision: 1, colorSpec: true})
    }
];

/** Columns for measures with a custom aggregator. */
export const CUSTOM_COLUMNS: ColumnSpec[] = [
    {
        field: 'hitRate',
        width: 90,
        headerTooltip: 'HitRateAggregator - share of positions with a positive P&L',
        renderer: v => fmtPercent(v, {precision: 1})
    }
];

/** Columns for {@link createPositionCube}, grouped by kind of aggregator. */
export const POSITION_COLUMNS: ColumnGroupSpec[] = [
    {groupId: 'simple', headerName: 'Built-in (simple)', children: SIMPLE_COLUMNS},
    {groupId: 'multiField', headerName: 'Built-in (multi-field)', children: MULTI_FIELD_COLUMNS},
    {groupId: 'external', headerName: 'External', children: EXTERNAL_COLUMNS},
    {groupId: 'custom', headerName: 'Custom', children: CUSTOM_COLUMNS}
];

/**
 * A custom aggregator: the share of leaves with a positive value. Each row keeps its counts of
 * wins and leaves as aggregator state. `aggregate()` builds them by summing the children's counts,
 * and `replace()` adjusts them for a single changed leaf, without recounting a row's children.
 */
class HitRateAggregator extends Aggregator {
    override aggregate(rows: ViewRow[], fieldName: string, context: AggregationContext) {
        let wins = 0,
            count = 0;
        for (const row of rows) {
            const state = row.isLeaf ? null : context.getAggState<HitRateState>(row);
            if (state) {
                wins += state.wins;
                count += state.count;
            } else {
                const val = row.data[fieldName];
                if (val != null) {
                    if (val > 0) wins++;
                    count++;
                }
            }
        }
        context.setAggState<HitRateState>({wins, count});
        return count ? wins / count : null;
    }

    override replace(
        rows: ViewRow[],
        currVal: number,
        update: RowUpdate,
        context: AggregationContext
    ) {
        const state = context.getAggState<HitRateState>();
        if (!state) return super.replace(rows, currVal, update, context);

        const {leafOldValue, leafNewValue} = update;
        if (leafOldValue != null) {
            if (leafOldValue > 0) state.wins--;
            state.count--;
        }
        if (leafNewValue != null) {
            if (leafNewValue > 0) state.wins++;
            state.count++;
        }

        const {wins, count} = state;
        return count ? wins / count : null;
    }
}

interface HitRateState {
    wins: number;
    count: number;
}

const FUND_MANAGERS = ['Adams', 'Baker', 'Chen', 'Diaz', 'Evans'];

const FUND_RETURNS = [0.084, -0.021, 0.137, 0.052, 0.019],
    TRADER_RETURNS = [0.112, -0.046, 0.071, 0.008, 0.155, -0.012, 0.033, 0.096, -0.078, 0.047];

const positionKey = ({symbol, trader, model, fund}) => [symbol, trader, model, fund].join('|');
