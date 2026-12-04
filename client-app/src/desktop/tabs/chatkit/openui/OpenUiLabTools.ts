import type {ChatToolSpec} from '@xh/hoist-chat-kit/core';
import {chatToolResult} from '@xh/hoist-chat-kit/core';
import type {ChatArtifact, ChatDataColumn} from '@xh/hoist-chat-kit/genui';
import type {OpenUiToolSpec} from '@xh/hoist-chat-kit/genui/openui';
import type {PlainObject} from '@xh/hoist/core';
import {XH} from '@xh/hoist/core';
import {Icon} from '@xh/hoist/icon';
import {LocalDate} from '@xh/hoist/utils/datetime';
import {
    countBy,
    first,
    groupBy,
    isEmpty,
    isNil,
    last,
    mapValues,
    maxBy,
    meanBy,
    minBy,
    omit,
    orderBy,
    pick,
    pickBy,
    round,
    sumBy,
    take,
    takeRight,
    uniq
} from 'lodash';
import type {PricedRawPosition} from '../../../../core/svc/PortfolioService';

/** The dimensions that Toolbox's sample positions and trades carry. */
export const PORTFOLIO_DIMS = ['symbol', 'sector', 'region', 'fund', 'model', 'trader'] as const;
export type PortfolioDim = (typeof PORTFOLIO_DIMS)[number];

/**
 * Client tools that give the lab's model real figures: the positions, trades and prices of
 * Toolbox's sample portfolio. Each tool keeps its rows in the browser as an artifact, and sends
 * the model the artifact's id, its columns, a summary and its first rows. The model then shows
 * the rows by reference, in a `DataGrid`, a `DataChart` or a `TimeSeriesChart`, and never writes
 * them out.
 *
 * Create one set per chat: artifact ids count up within the set.
 */
export function createOpenUiLabTools(): ChatToolSpec[] {
    const data = new PortfolioData();
    let artifactCount = 0;
    const nextId = (prefix: string) => `${prefix}-${++artifactCount}`;

    return [
        {
            name: 'query_positions',
            displayName: 'Query positions',
            description:
                'Total the positions of the sample portfolio by one or two dimensions, with ' +
                'optional filters. Returns the id of an artifact that holds a row per group, ' +
                'with its P&L, net and gross market value, return and number of positions. Group ' +
                'by symbol for single names.',
            icon: Icon.portfolio(),
            parameters: {
                type: 'object',
                required: ['groupBy'],
                additionalProperties: false,
                properties: {
                    groupBy: {
                        type: 'array',
                        minItems: 1,
                        maxItems: 2,
                        items: {type: 'string', enum: PORTFOLIO_DIMS},
                        description: 'The dimensions to total by.'
                    },
                    filter: dimFilterSchema(),
                    sortBy: {type: 'string', enum: ['pnl', 'mktVal', 'positions']},
                    sortDir: {type: 'string', enum: ['desc', 'asc']},
                    limit: {
                        type: 'integer',
                        minimum: 1,
                        maximum: MAX_ROWS,
                        description: `Most groups to return, after sorting. Default ${MAX_ROWS}.`
                    },
                    preview: PREVIEW_SCHEMA
                }
            },
            summary: ({input}) => (input?.groupBy ? `by ${input.groupBy.join(', ')}` : null),
            execute: async ({
                groupBy: dims,
                filter,
                sortBy = 'pnl',
                sortDir = 'desc',
                limit,
                preview
            }) => {
                const positions = applyDimFilter(await data.getPositionsAsync(), filter),
                    groups = totalPositions(positions, dims),
                    rows = take(orderBy(groups, sortBy, sortDir), limit ?? MAX_ROWS),
                    artifact: ChatArtifact = {
                        id: nextId('positions'),
                        columns: [
                            ...dims.map((name: string): ChatDataColumn => ({name, type: 'string'})),
                            {name: 'pnl', type: 'number', label: 'P&L', format: 'currency'},
                            {
                                name: 'mktVal',
                                type: 'number',
                                label: 'Mkt Value',
                                format: 'currency'
                            },
                            {
                                name: 'grossMktVal',
                                type: 'number',
                                label: 'Gross Value',
                                format: 'currency'
                            },
                            {name: 'pnlReturn', type: 'number', label: 'Return', format: 'percent'},
                            {name: 'positions', type: 'integer'}
                        ],
                        rows,
                        totalRows: rows.length
                    };

                return toResult(
                    artifact,
                    {
                        groups: groups.length,
                        positions: positions.length,
                        pnl: sumBy(positions, 'pnl'),
                        mktVal: sumBy(positions, 'mktVal')
                    },
                    take(rows, preview ?? PREVIEW_ROWS)
                );
            }
        },
        {
            name: 'query_trades',
            displayName: 'Query trades',
            description:
                'List trades of the sample portfolio, newest first by default, with optional ' +
                'filters. Returns the id of an artifact that holds a row per trade.',
            icon: Icon.transaction(),
            parameters: {
                type: 'object',
                additionalProperties: false,
                properties: {
                    filter: dimFilterSchema({
                        dir: {type: 'string', enum: ['Buy', 'Sell']}
                    }),
                    sortBy: {
                        type: 'string',
                        enum: ['time', 'quantity', 'price', 'commission', 'confidence']
                    },
                    sortDir: {type: 'string', enum: ['desc', 'asc']},
                    limit: {
                        type: 'integer',
                        minimum: 1,
                        maximum: MAX_ROWS,
                        description: `Most trades to return, after sorting. Default ${MAX_ROWS}.`
                    },
                    preview: PREVIEW_SCHEMA
                }
            },
            summary: ({input}) => describeFilter(input?.filter),
            execute: async ({filter, sortBy = 'time', sortDir = 'desc', limit, preview}) => {
                const trades = applyDimFilter(await data.getTradesAsync(), filter),
                    rows = take(orderBy(trades, sortBy, sortDir), limit ?? MAX_ROWS).map(it =>
                        pick(it, TRADE_FIELDS)
                    ),
                    artifact: ChatArtifact = {
                        id: nextId('trades'),
                        columns: TRADE_COLUMNS,
                        rows,
                        totalRows: rows.length
                    },
                    {Buy: buys = 0, Sell: sells = 0} = countBy(trades, 'dir');

                return toResult(
                    artifact,
                    {
                        trades: trades.length,
                        buys,
                        sells,
                        grossNotional: round(
                            sumBy(trades, it => Math.abs(it.quantity * it.price)),
                            0
                        )
                    },
                    // Times as the model reads them, not as the artifact holds them.
                    take(rows, preview ?? PREVIEW_ROWS).map(it => ({
                        ...it,
                        time: new Date(it.time).toISOString()
                    }))
                );
            }
        },
        {
            name: 'get_price_history',
            displayName: 'Get price history',
            description:
                'Get the daily prices of one symbol of the sample portfolio: open, high, low, ' +
                'close, the change in close from the day before, and volume. Returns the id of ' +
                'an artifact that holds a row per day, oldest first. Find symbols with ' +
                'query_positions, grouped by symbol.',
            icon: Icon.chartLine(),
            parameters: {
                type: 'object',
                required: ['symbol'],
                additionalProperties: false,
                properties: {
                    symbol: {
                        type: 'string',
                        maxLength: 12,
                        pattern: SYMBOL_PATTERN,
                        description: 'Ticker symbol.'
                    },
                    days: DAYS_SCHEMA,
                    preview: PRICE_PREVIEW_SCHEMA
                }
            },
            summary: ({input}) => input?.symbol ?? null,
            execute: async ({symbol, days, preview}) => {
                const prices = withChange(
                        takeRight(await data.getPricesAsync(symbol), days ?? MAX_ROWS)
                    ),
                    firstClose = first(prices).close,
                    lastClose = last(prices).close,
                    artifact: ChatArtifact = {
                        id: nextId('prices'),
                        columns: PRICE_COLUMNS,
                        // A date column holds epoch millis.
                        rows: prices.map(it => ({...it, day: LocalDate.get(it.day).timestamp})),
                        totalRows: prices.length
                    };

                return toResult(
                    artifact,
                    {
                        symbol,
                        from: first(prices).day,
                        to: last(prices).day,
                        firstClose: round(firstClose, 2),
                        lastClose: round(lastClose, 2),
                        change: round(lastClose / firstClose - 1, 4),
                        high: maxBy(prices, 'high').high,
                        low: minBy(prices, 'low').low,
                        avgVolume: round(meanBy(prices, 'volume'), 0)
                    },
                    // Dates as the model reads them, not as the artifact holds them.
                    takeRight(prices, preview ?? PREVIEW_ROWS)
                );
            }
        },
        {
            name: 'compare_prices',
            displayName: 'Compare prices',
            description:
                'Get the daily closes and volumes of several symbols of the sample portfolio, ' +
                'over the same days. Returns the id of an artifact that holds a row per symbol ' +
                'per day, oldest first, for a chart that splits the close by symbol.',
            icon: Icon.chartLine(),
            parameters: {
                type: 'object',
                required: ['symbols'],
                additionalProperties: false,
                properties: {
                    symbols: {
                        type: 'array',
                        minItems: 2,
                        maxItems: MAX_COMPARE_SYMBOLS,
                        items: {type: 'string', maxLength: 12, pattern: SYMBOL_PATTERN},
                        description: 'Ticker symbols.'
                    },
                    days: DAYS_SCHEMA,
                    preview: {
                        ...PRICE_PREVIEW_SCHEMA,
                        description:
                            `How many of the most recent days to return inline, as firstRows: a ` +
                            `row per symbol for each. Default ${PREVIEW_ROWS}. A Query that feeds ` +
                            'a TimeSeriesChart reads its rows from firstRows, so ask for as many ' +
                            'days as it shows.'
                    }
                }
            },
            summary: ({input}) => input?.symbols?.join(', ') ?? null,
            execute: async ({symbols, days, preview}) => {
                const histories = await Promise.all(
                        uniq<string>(symbols).map(async symbol => ({
                            symbol,
                            prices: takeRight(await data.getPricesAsync(symbol), days ?? MAX_ROWS)
                        }))
                    ),
                    changes = histories.map(({symbol, prices}) => ({
                        symbol,
                        change: round(last(prices).close / first(prices).close - 1, 4)
                    })),
                    best = maxBy(changes, 'change'),
                    worst = minBy(changes, 'change'),
                    // Row by day, then by symbol in the order asked for - the order of the series.
                    toRows = (count: number) =>
                        orderBy(
                            histories.flatMap(({symbol, prices}, order) =>
                                takeRight(prices, count).map(({day, close, volume}) => ({
                                    day,
                                    symbol,
                                    close,
                                    volume,
                                    order
                                }))
                            ),
                            ['day', 'order']
                        ).map(it => omit(it, 'order')),
                    rows = toRows(MAX_ROWS),
                    artifact: ChatArtifact = {
                        id: nextId('compare'),
                        columns: COMPARE_COLUMNS,
                        // A date column holds epoch millis.
                        rows: rows.map(it => ({...it, day: LocalDate.get(it.day).timestamp})),
                        totalRows: rows.length
                    };

                return toResult(
                    artifact,
                    {
                        symbols: histories.length,
                        from: first(rows).day,
                        to: last(rows).day,
                        best: best.symbol,
                        bestChange: best.change,
                        worst: worst.symbol,
                        worstChange: worst.change
                    },
                    // Dates as the model reads them, not as the artifact holds them.
                    toRows(preview ?? PREVIEW_ROWS)
                );
            }
        }
    ];
}

/**
 * The lab's data tools as the tools a program may call with `Query()`: each tool's name and
 * parameters, with what a query reads of its result, so that a model can write the defaults of a
 * query and name the fields of its rows.
 *
 * Every tool here only reads Toolbox's own sample data, changes nothing, and needs no approval.
 * A tool that writes, or that sends its arguments to another party, must not be listed.
 */
export function toOpenUiQueryTools(tools: ChatToolSpec[]): OpenUiToolSpec[] {
    return tools.map(({name, parameters}) => ({name, parameters, ...QUERY_SPECS[name]}));
}

/**
 * Total raw positions by the given dimensions: a row per group, with its P&L, its net and gross
 * market value, and its return - its P&L as a fraction of its gross market value, null for none.
 */
export function totalPositions(
    positions: PricedRawPosition[],
    dims: PortfolioDim[]
): PlainObject[] {
    const groups = groupBy(positions, it => dims.map(dim => it[dim]).join('|'));
    return Object.values(groups).map(members => {
        const pnl = sumBy(members, 'pnl'),
            gross = sumBy(members, it => Math.abs(it.mktVal));
        return {
            ...pick(members[0], dims),
            pnl,
            mktVal: sumBy(members, 'mktVal'),
            grossMktVal: gross,
            pnlReturn: gross ? round(pnl / gross, 4) : null,
            positions: members.length
        };
    });
}

//------------------
// Implementation
//------------------
/** The filter value that keeps every row of a dimension. */
const NO_FILTER = 'All';

const MAX_ROWS = 500,
    PREVIEW_ROWS = 5,
    MAX_PREVIEW_ROWS = 50;

const PREVIEW_SCHEMA = {
    type: 'integer',
    minimum: 1,
    maximum: MAX_PREVIEW_ROWS,
    description:
        `How many rows to return inline, as firstRows. Default ${PREVIEW_ROWS}. A Query that ` +
        'feeds a Grid or a Chart reads its rows from firstRows, so ask for as many as it shows.'
};

// A price history can return every row inline, for a Query that feeds a TimeSeriesChart.
const PRICE_PREVIEW_SCHEMA = {
    type: 'integer',
    minimum: 1,
    maximum: MAX_ROWS,
    description:
        `How many of the most recent days to return inline, as firstRows. Default ` +
        `${PREVIEW_ROWS}. A Query that feeds a TimeSeriesChart reads its rows from firstRows, ` +
        'so ask for as many days as it shows. When you call the tool yourself, keep the default ' +
        'and show the artifact by its id.'
};

const DAYS_SCHEMA = {
    type: 'integer',
    minimum: 2,
    maximum: MAX_ROWS,
    description: 'Keep the most recent N trading days. Default all.'
};

const MAX_COMPARE_SYMBOLS = 6;

const TRADE_COLUMNS: ChatDataColumn[] = [
        {name: 'time', type: 'datetime'},
        {name: 'symbol', type: 'string'},
        {name: 'dir', type: 'string', label: 'Side'},
        {name: 'quantity', type: 'integer'},
        {name: 'price', type: 'number', format: 'currency', decimals: 2},
        {name: 'commission', type: 'number', format: 'currency', decimals: 0},
        {name: 'confidence', type: 'integer'},
        {name: 'sector', type: 'string'},
        {name: 'region', type: 'string'},
        {name: 'fund', type: 'string'},
        {name: 'model', type: 'string'},
        {name: 'trader', type: 'string'}
    ],
    TRADE_FIELDS = TRADE_COLUMNS.map(it => it.name);

const PRICE_COLUMNS: ChatDataColumn[] = [
    {name: 'day', type: 'date'},
    {name: 'open', type: 'number', format: 'currency', decimals: 2},
    {name: 'high', type: 'number', format: 'currency', decimals: 2},
    {name: 'low', type: 'number', format: 'currency', decimals: 2},
    {name: 'close', type: 'number', format: 'currency', decimals: 2},
    {name: 'change', type: 'number', format: 'currency', decimals: 2},
    {name: 'volume', type: 'integer'}
];

const COMPARE_COLUMNS: ChatDataColumn[] = [
    {name: 'day', type: 'date'},
    {name: 'symbol', type: 'string'},
    {name: 'close', type: 'number', format: 'currency', decimals: 2},
    {name: 'volume', type: 'integer'}
];

/**
 * Each tool as a `Query()` sees it: what it reads, and the summary and the row fields of its
 * result. A result also names an artifact, but the kit keeps no artifact for a call that a
 * program makes, so these leave it out.
 */
const QUERY_SPECS: Record<string, Pick<OpenUiToolSpec, 'description' | 'returns'>> = {
    query_positions: {
        description:
            'Total the positions of the sample portfolio by one or two dimensions, with ' +
            'optional filters. Each row of firstRows holds a group: a field per dimension, ' +
            'with pnl, mktVal, grossMktVal, pnlReturn (a fraction) and positions.',
        returns: queryResultSchema(
            {groups: 'integer', positions: 'integer', pnl: 'number', mktVal: 'number'},
            {
                pnl: 'number',
                mktVal: 'number',
                grossMktVal: 'number',
                pnlReturn: 'number',
                positions: 'integer'
            }
        )
    },
    query_trades: {
        description:
            'List trades of the sample portfolio, newest first by default, with optional ' +
            'filters. Each row of firstRows holds a trade.',
        returns: queryResultSchema(
            {trades: 'integer', buys: 'integer', sells: 'integer', grossNotional: 'number'},
            rowFieldTypes(TRADE_COLUMNS)
        )
    },
    get_price_history: {
        description:
            'Get the daily prices of one symbol of the sample portfolio. Each row of firstRows ' +
            'holds a day, oldest first.',
        returns: queryResultSchema(
            {
                symbol: 'string',
                from: 'string',
                to: 'string',
                firstClose: 'number',
                lastClose: 'number',
                change: 'number',
                high: 'number',
                low: 'number',
                avgVolume: 'number'
            },
            rowFieldTypes(PRICE_COLUMNS)
        )
    },
    compare_prices: {
        description:
            'Get the daily closes and volumes of several symbols of the sample portfolio. Each ' +
            'row of firstRows holds one symbol on one day, oldest first.',
        returns: queryResultSchema(
            {
                symbols: 'integer',
                from: 'string',
                to: 'string',
                best: 'string',
                bestChange: 'number',
                worst: 'string',
                worstChange: 'number'
            },
            rowFieldTypes(COMPARE_COLUMNS)
        )
    }
};

/** What a `Query()` reads of a result: the fields of its summary and of each of its rows. */
function queryResultSchema(
    summaryFields: Record<string, string>,
    rowFields: Record<string, string>
): PlainObject {
    const fields = (types: Record<string, string>) => ({
        type: 'object',
        required: Object.keys(types),
        properties: mapValues(types, type => ({type}))
    });
    return {
        type: 'object',
        required: ['summary', 'firstRows'],
        properties: {
            summary: {...fields(summaryFields), description: 'Totals over the whole result.'},
            firstRows: {
                type: 'array',
                items: fields(rowFields),
                description: 'The first rows, as many as preview asks for.'
            }
        }
    };
}

/** The JSON type of each column as firstRows holds it. A date or a time is a string there. */
function rowFieldTypes(columns: ChatDataColumn[]): Record<string, string> {
    return Object.fromEntries(
        columns.map(({name, type}) => [
            name,
            type === 'integer' || type === 'number' ? type : 'string'
        ])
    );
}

/** Each day of a price history with `change`, its close less the close of the day before. */
function withChange(prices: PlainObject[]): PlainObject[] {
    return prices.map((it, idx) => ({
        ...it,
        change: idx === 0 ? null : round(it.close - prices[idx - 1].close, 2)
    }));
}

/** Loads each data set of the sample portfolio once, on first use. */
class PortfolioData {
    private loads = new Map<string, Promise<any>>();

    getPositionsAsync(): Promise<PricedRawPosition[]> {
        return this.loadOnce('positions', () => XH.portfolioService.getPricedRawPositionsAsync({}));
    }

    getTradesAsync(): Promise<PlainObject[]> {
        return this.loadOnce('trades', () => XH.portfolioService.getAllOrdersAsync({}));
    }

    async getPricesAsync(symbol: string): Promise<PlainObject[]> {
        // Checked here as well as in the schema, so that no symbol can make a path like `prices/..`.
        if (!SYMBOL_RE.test(symbol)) {
            throw new Error(`'${symbol}' is not a valid symbol. ${FIND_SYMBOLS_HINT}`);
        }

        let ret: PlainObject[];
        try {
            ret = await this.loadOnce(`prices/${symbol}`, () =>
                XH.fetchJson({url: `portfolio/prices/${encodeURIComponent(symbol)}`})
            );
        } catch (e) {
            // The server throws this for a symbol it has no prices for.
            if (e.name !== 'DataNotAvailableException') throw e;
        }

        // Thrown to the model, which can then look the symbol up.
        if (isEmpty(ret)) throw new Error(`No prices for symbol '${symbol}'. ${FIND_SYMBOLS_HINT}`);
        return ret;
    }

    /** Start a load on first use, and share it. Drop a load that fails, so that a call can retry. */
    private loadOnce<T>(key: string, load: () => Promise<T>): Promise<T> {
        const {loads} = this;
        if (!loads.has(key)) {
            loads.set(
                key,
                load().catch(e => {
                    loads.delete(key);
                    throw e;
                })
            );
        }
        return loads.get(key);
    }
}

/** Letters and digits, then dots or hyphens - never a path segment such as `..`. */
const SYMBOL_PATTERN = '^[A-Za-z0-9][A-Za-z0-9.-]*$',
    SYMBOL_RE = new RegExp(SYMBOL_PATTERN),
    FIND_SYMBOLS_HINT =
        'Call query_positions, grouped by symbol, to find the symbols of the portfolio.';

/** A filter on the dimensions of positions and trades: an exact value for each one given. */
function dimFilterSchema(extraProperties: PlainObject = {}): PlainObject {
    // 'All' is no filter on that dimension, so that a Query can bind a select with an All option.
    const {lookups} = XH.portfolioService,
        dim = (values: string[]) => ({
            type: 'string',
            ...(isEmpty(values) ? {} : {enum: [...values, NO_FILTER]})
        });
    return {
        type: 'object',
        additionalProperties: false,
        description: `Keep only the rows that match every value given. "${NO_FILTER}" is no filter.`,
        properties: {
            symbol: {type: 'string', maxLength: 12},
            sector: dim(lookups?.sectors),
            region: dim(lookups?.regions),
            fund: dim(lookups?.funds),
            model: dim(lookups?.models),
            trader: dim(lookups?.traders),
            ...extraProperties
        }
    };
}

function applyDimFilter<T extends PlainObject>(rows: T[], filter: PlainObject): T[] {
    const conditions = Object.entries(pickBy(filter, it => !isNil(it) && it !== NO_FILTER));
    return isEmpty(conditions)
        ? rows
        : rows.filter(row => conditions.every(([field, value]) => row[field] === value));
}

function describeFilter(filter: PlainObject): string {
    const values = Object.values(pickBy(filter, it => !isNil(it) && it !== NO_FILTER));
    return isEmpty(values) ? 'all trades' : values.join(', ');
}

/**
 * The result of a tool: the artifact for the chat, and for the model its id, its columns, a
 * summary of the whole result and its first rows.
 */
function toResult(
    artifact: ChatArtifact,
    summary: PlainObject,
    preview: PlainObject[] = take(artifact.rows, PREVIEW_ROWS)
) {
    const {id, columns, totalRows} = artifact;
    return chatToolResult(
        {
            artifact: id,
            columns: columns.map(({name, type}) => `${name}: ${type}`),
            totalRows,
            summary,
            firstRows: preview
        },
        {artifacts: [artifact]}
    );
}
