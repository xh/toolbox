import type {SyntheticColumn, SyntheticResult} from './syntheticData';
import {orNull, pick, rand} from './syntheticData';

/**
 * The result sets behind the Data by Reference page, made row by row by a
 * `SyntheticDataSource`: trades of any size, a wide book of positions, daily P&L by desk, and
 * P&L by symbol.
 */
export const TRADES_ID = 'trades-85k',
    DESK_TRADES_ID = 'desk-trades-2500',
    POSITIONS_ID = 'positions-50k-wide',
    DAILY_PNL_ID = 'daily-pnl-by-desk',
    SYMBOL_DESK_PNL_ID = 'pnl-by-symbol-desk',
    SYMBOL_PNL_ID = 'pnl-by-symbol';

export function createResults(): SyntheticResult[] {
    return [
        tradesResult(TRADES_ID, 85_000, 1),
        tradesResult(DESK_TRADES_ID, 2_500, 2),
        positionsResult(POSITIONS_ID, 50_000, 3),
        dailyPnlResult(DAILY_PNL_ID, 4),
        symbolDeskResult(SYMBOL_DESK_PNL_ID, 5),
        symbolResult(SYMBOL_PNL_ID, 6)
    ];
}

//------------------
// Implementation
//------------------
const SYMBOLS = [
        'AAPL',
        'MSFT',
        'NVDA',
        'AMZN',
        'GOOGL',
        'META',
        'TSLA',
        'AVGO',
        'JPM',
        'V',
        'XOM',
        'UNH',
        'MA',
        'PG',
        'HD',
        'COST',
        'ABBV',
        'MRK',
        'KO',
        'PEP',
        'ADBE',
        'CRM',
        'NFLX',
        'AMD',
        'INTC',
        'QCOM',
        'TXN',
        'ORCL',
        'IBM',
        'CSCO'
    ],
    SECTORS = ['Technology', 'Financials', 'Health Care', 'Energy', 'Consumer', 'Industrials'],
    REGIONS = ['Americas', 'EMEA', 'APAC'],
    COUNTRIES = ['US', 'UK', 'DE', 'FR', 'JP', 'HK', 'SG', 'CA', 'AU', 'CH'],
    DESKS = ['Rates', 'Credit', 'Equities', 'FX', 'Commodities'],
    BOOKS = ['Flow', 'Prop', 'Hedge', 'Client', 'Treasury'],
    TRADERS = ['A. Lin', 'J. Patel', 'K. Sato', 'M. Ruiz', 'R. Okafor', 'S. Novak', 'T. Berg'],
    CURRENCIES = ['USD', 'EUR', 'GBP', 'JPY', 'CHF'],
    RATINGS = ['AAA', 'AA', 'A', 'BBB', 'BB', 'B'],
    LONG_TRADER = 'Alexandria Montgomery-Okafor',
    LONG_BOOK = 'Structured Credit Opportunities - Legacy Sleeve',
    BASE_DAY = new Date(2025, 0, 2);

// A local midnight, `days` after the base day, as epoch millis.
function day(days: number): number {
    return new Date(
        BASE_DAY.getFullYear(),
        BASE_DAY.getMonth(),
        BASE_DAY.getDate() + days
    ).getTime();
}

function round(value: number, places: number): number {
    const f = 10 ** places;
    return Math.round(value * f) / f;
}

// Trades: ten columns of every type, with some empty traders and P&L. A few older trades have a
// trader with a long name, which a grid sorted newest first meets only past its first page.
function tradesResult(id: string, totalRows: number, salt: number): SyntheticResult {
    const s = salt * 100,
        tradeDay = (row: number) => Math.floor(rand(row, s + 1) * 480),
        price = (row: number) => round(20 + rand(row, s + 5) * 480, 2),
        quantity = (row: number) => 100 * (1 + Math.floor(rand(row, s + 6) * 50));
    const columns: SyntheticColumn[] = [
        {name: 'tradeId', type: 'integer', label: 'Trade', value: row => 100_001 + row},
        {name: 'tradeDate', type: 'date', value: row => day(tradeDay(row))},
        {name: 'symbol', type: 'string', value: row => pick(SYMBOLS, row, s + 2)},
        {name: 'side', type: 'string', value: row => (rand(row, s + 3) < 0.5 ? 'Buy' : 'Sell')},
        {name: 'desk', type: 'string', value: row => pick(DESKS, row, s + 4)},
        {
            name: 'trader',
            type: 'string',
            value: row =>
                tradeDay(row) < 470 && rand(row, s + 10) < 0.003
                    ? LONG_TRADER
                    : orNull(0.06, row, s + 7, () => pick(TRADERS, row, s + 7))
        },
        {name: 'quantity', type: 'integer', label: 'Qty', value: quantity},
        {name: 'price', type: 'number', format: 'price', value: price},
        {
            name: 'pnl',
            type: 'number',
            label: 'P&L',
            format: 'pnl',
            value: row =>
                orNull(0.04, row, s + 8, () =>
                    Math.round((rand(row, s + 8) - 0.45) * quantity(row) * price(row) * 0.08)
                )
        },
        {name: 'settled', type: 'boolean', value: row => rand(row, s + 9) < 0.85}
    ];
    return {id, columns, totalRows};
}

// Positions: 30 columns - 12 of text and dates, 18 of numbers. A few rows have a book with a long
// name, scattered through the result.
function positionsResult(id: string, totalRows: number, salt: number): SyntheticResult {
    const s = salt * 100,
        num =
            (k: number, lo: number, hi: number, places = 2) =>
            (row: number) =>
                round(lo + rand(row, s + k) * (hi - lo), places),
        qty = (row: number) => 100 * (1 + Math.floor(rand(row, s + 20) * 400)),
        px = num(21, 5, 900),
        mktVal = (row: number) => round(qty(row) * px(row), 0);
    const columns: SyntheticColumn[] = [
        {name: 'positionId', type: 'integer', label: 'Position', value: row => 500_001 + row},
        {
            name: 'asOf',
            type: 'date',
            label: 'As of',
            value: row => day(Math.floor(rand(row, s + 1) * 30))
        },
        {name: 'symbol', type: 'string', value: row => pick(SYMBOLS, row, s + 2)},
        {name: 'sector', type: 'string', value: row => pick(SECTORS, row, s + 3)},
        {name: 'region', type: 'string', value: row => pick(REGIONS, row, s + 4)},
        {name: 'country', type: 'string', value: row => pick(COUNTRIES, row, s + 5)},
        {name: 'desk', type: 'string', value: row => pick(DESKS, row, s + 6)},
        {
            name: 'book',
            type: 'string',
            value: row => (rand(row, s + 40) < 0.002 ? LONG_BOOK : pick(BOOKS, row, s + 7))
        },
        {
            name: 'trader',
            type: 'string',
            value: row => orNull(0.05, row, s + 8, () => pick(TRADERS, row, s + 8))
        },
        {name: 'currency', type: 'string', value: row => pick(CURRENCIES, row, s + 9)},
        {
            name: 'rating',
            type: 'string',
            value: row => orNull(0.1, row, s + 10, () => pick(RATINGS, row, s + 10))
        },
        {
            name: 'maturity',
            type: 'date',
            value: row =>
                orNull(0.3, row, s + 11, () => day(200 + Math.floor(rand(row, s + 11) * 3000)))
        },
        {name: 'quantity', type: 'integer', label: 'Qty', value: qty},
        {name: 'price', type: 'number', format: 'price', value: px},
        {
            name: 'mktVal',
            type: 'number',
            label: 'Mkt value',
            format: {name: 'number', prefix: '$', precision: 0},
            value: mktVal
        },
        {
            name: 'cost',
            type: 'number',
            format: {name: 'number', prefix: '$', precision: 0},
            value: row => round(mktVal(row) * (0.8 + rand(row, s + 22) * 0.4), 0)
        },
        {
            name: 'pnlDay',
            type: 'number',
            label: 'P&L day',
            format: 'pnl',
            value: row => round(mktVal(row) * (rand(row, s + 23) - 0.5) * 0.04, 0)
        },
        {
            name: 'pnlMtd',
            type: 'number',
            label: 'P&L MTD',
            format: 'pnl',
            value: row => round(mktVal(row) * (rand(row, s + 24) - 0.48) * 0.1, 0)
        },
        {
            name: 'pnlYtd',
            type: 'number',
            label: 'P&L YTD',
            format: 'pnl',
            value: row =>
                orNull(0.03, row, s + 25, () =>
                    round(mktVal(row) * (rand(row, s + 25) - 0.45) * 0.3, 0)
                )
        },
        {
            name: 'weight',
            type: 'number',
            format: {name: 'percent', precision: 3},
            value: num(26, 0, 0.02, 5)
        },
        {
            name: 'return1d',
            type: 'number',
            label: 'Return 1d',
            format: {name: 'percent', withPlusSign: true, colorSpec: true},
            value: num(27, -0.05, 0.05, 4)
        },
        {
            name: 'returnYtd',
            type: 'number',
            label: 'Return YTD',
            format: {name: 'percent', withPlusSign: true, colorSpec: true},
            value: num(28, -0.3, 0.5, 4)
        },
        {name: 'delta', type: 'number', value: num(29, -1, 1, 3)},
        {name: 'gamma', type: 'number', value: num(30, 0, 0.2, 4)},
        {name: 'vega', type: 'number', value: num(31, 0, 500, 1)},
        {name: 'beta', type: 'number', value: num(32, 0.2, 2, 2)},
        {
            name: 'var95',
            type: 'number',
            label: 'VaR 95',
            format: {name: 'number', prefix: '$', precision: 0},
            value: row => round(mktVal(row) * rand(row, s + 33) * 0.05, 0)
        },
        {
            name: 'notional',
            type: 'number',
            format: {name: 'millions', prefix: '$', precision: 2, label: true},
            value: row => round(mktVal(row) * (1 + rand(row, s + 34) * 3), 0)
        },
        {
            name: 'adv',
            type: 'integer',
            label: 'ADV',
            value: row => 10_000 + Math.floor(rand(row, s + 35) * 5_000_000)
        },
        {name: 'daysToExit', type: 'number', label: 'Days to exit', value: num(36, 0.1, 20, 1)}
    ];
    return {id, columns, totalRows};
}

// Daily P&L of each desk over 600 weekdays: 3,000 rows in date order, desks within each day. The
// cumulative P&L reads the rows before it, so it is made once, up front.
function dailyPnlResult(id: string, salt: number): SyntheticResult {
    const s = salt * 100,
        days = 600,
        n = days * DESKS.length,
        dates: number[] = [],
        cum = new Array<number>(n);
    let date = new Date(BASE_DAY);
    for (let d = 0; d < days; d++) {
        while (date.getDay() === 0 || date.getDay() === 6)
            date = new Date(date.getTime() + 86_400_000);
        dates.push(date.getTime());
        date = new Date(date.getTime() + 86_400_000);
    }
    const pnl = (row: number) => Math.round((rand(row, s + 1) - 0.47) * 400_000),
        sums = new Array<number>(DESKS.length).fill(0);
    for (let row = 0; row < n; row++) {
        const desk = row % DESKS.length;
        sums[desk] += pnl(row);
        cum[row] = sums[desk];
    }
    const columns: SyntheticColumn[] = [
        {name: 'date', type: 'date', value: row => dates[Math.floor(row / DESKS.length)]},
        {name: 'desk', type: 'string', value: row => DESKS[row % DESKS.length]},
        {name: 'pnl', type: 'number', label: 'P&L', format: 'pnl', value: pnl},
        {
            name: 'cumPnl',
            type: 'number',
            label: 'Cumulative P&L',
            format: 'pnl',
            value: row => cum[row]
        },
        {name: 'trades', type: 'integer', value: row => 20 + Math.floor(rand(row, s + 2) * 300)},
        {
            name: 'comment',
            type: 'string',
            value: row => orNull(0.9, row, s + 3, () => 'Month-end rebalance')
        }
    ];
    return {id, columns, totalRows: n};
}

// P&L of each symbol on each desk: 150 rows.
function symbolDeskResult(id: string, salt: number): SyntheticResult {
    const s = salt * 100,
        symbol = (row: number) => SYMBOLS[Math.floor(row / DESKS.length)];
    const columns: SyntheticColumn[] = [
        {name: 'symbol', type: 'string', value: symbol},
        {name: 'desk', type: 'string', value: row => DESKS[row % DESKS.length]},
        {name: 'region', type: 'string', value: row => pick(REGIONS, row, s + 1)},
        {
            name: 'pnl',
            type: 'number',
            label: 'P&L',
            format: 'pnl',
            value: row => Math.round((rand(row, s + 2) - 0.4) * 2_000_000)
        },
        {
            name: 'mktVal',
            type: 'number',
            label: 'Mkt value',
            format: {name: 'millions', prefix: '$', precision: 1, label: true},
            value: row => Math.round(rand(row, s + 3) * 40_000_000)
        },
        {name: 'trades', type: 'integer', value: row => Math.floor(rand(row, s + 4) * 900)}
    ];
    return {id, columns, totalRows: SYMBOLS.length * DESKS.length};
}

// One row per symbol: 30 rows with several measures, for a chart whose axes the user switches.
function symbolResult(id: string, salt: number): SyntheticResult {
    const s = salt * 100;
    const columns: SyntheticColumn[] = [
        {name: 'symbol', type: 'string', value: row => SYMBOLS[row]},
        {name: 'sector', type: 'string', value: row => pick(SECTORS, row, s + 1)},
        {
            name: 'pnl',
            type: 'number',
            label: 'P&L',
            format: 'pnl',
            value: row => Math.round((rand(row, s + 2) - 0.4) * 5_000_000)
        },
        {
            name: 'mktVal',
            type: 'number',
            label: 'Mkt value',
            format: {name: 'millions', prefix: '$', precision: 1, label: true},
            value: row => Math.round(rand(row, s + 3) * 90_000_000)
        },
        {
            name: 'returnYtd',
            type: 'number',
            label: 'Return YTD',
            format: {name: 'percent', precision: 1},
            value: row => Math.round((rand(row, s + 4) - 0.3) * 1000) / 1000
        },
        {name: 'trades', type: 'integer', value: row => Math.floor(rand(row, s + 5) * 4000)}
    ];
    return {id, columns, totalRows: SYMBOLS.length};
}
