import {groupBy, round, sortBy, sumBy} from 'lodash';

/**
 * The sample Tech book behind the Generative UI and Document State pages: 30 positions, and the
 * limit on the share of the book that any one sector may hold.
 */
export interface Position {
    symbol: string;
    name: string;
    sector: string;
    quantity: number;
    price: number;
    marketValue: number;
    dayPnl: number;
    /** Move on the day, as a fraction. */
    change: number;
}

export const SECTOR_LIMIT = 0.25;

export function getPositions(): Position[] {
    return POSITIONS.map(([symbol, name, sector, quantity, price, change]) => {
        const marketValue = quantity * price;
        return {
            symbol,
            name,
            sector,
            quantity,
            price,
            marketValue: round(marketValue),
            dayPnl: round((marketValue * change) / (1 + change)),
            change
        };
    });
}

export function getPosition(symbol: string): Position {
    return getPositions().find(it => it.symbol === symbol);
}

/** The market value of the book. */
export function getNav(): number {
    return sumBy(getPositions(), 'marketValue');
}

/** The share of the book in each sector, largest first. */
export function getSectorWeights(): Array<{sector: string; weight: number}> {
    const rows = getPositions(),
        nav = sumBy(rows, 'marketValue'),
        bySector = groupBy(rows, 'sector'),
        sectors = sortBy(Object.keys(bySector), it => -sumBy(bySector[it], 'marketValue'));
    return sectors.map(sector => ({
        sector,
        weight: round(sumBy(bySector[sector], 'marketValue') / nav, 4)
    }));
}

//------------------
// Implementation
//------------------
// Symbol, name, sector, quantity, price and move on the day.
const POSITIONS: Array<[string, string, string, number, number, number]> = [
    ['NVDA', 'NVIDIA Corp', 'Semiconductors', 24000, 118.42, -0.061],
    ['MSFT', 'Microsoft Corp', 'Software', 8500, 412.1, -0.012],
    ['AAPL', 'Apple Inc', 'Hardware', 15000, 231.6, 0.007],
    ['AVGO', 'Broadcom Inc', 'Semiconductors', 9000, 172.3, -0.044],
    ['AMZN', 'Amazon.com Inc', 'Internet', 9800, 186.4, 0.004],
    ['META', 'Meta Platforms', 'Internet', 2600, 576.2, -0.006],
    ['GOOGL', 'Alphabet Inc', 'Internet', 7600, 163.8, 0.011],
    ['AMD', 'Advanced Micro Devices', 'Semiconductors', 8200, 152.9, -0.052],
    ['ORCL', 'Oracle Corp', 'Software', 6400, 171.2, 0.009],
    ['CRM', 'Salesforce Inc', 'Software', 3800, 284.5, -0.003],
    ['ADBE', 'Adobe Inc', 'Software', 1700, 512.4, 0.013],
    ['TSM', 'Taiwan Semiconductor', 'Semiconductors', 5200, 188.1, -0.039],
    ['QCOM', 'Qualcomm Inc', 'Semiconductors', 4600, 168.7, -0.027],
    ['INTU', 'Intuit Inc', 'Software', 1200, 641.3, 0.005],
    ['NOW', 'ServiceNow Inc', 'Software', 900, 893.2, -0.008],
    ['TXN', 'Texas Instruments', 'Semiconductors', 3600, 201.4, -0.021],
    ['MU', 'Micron Technology', 'Semiconductors', 6100, 104.6, -0.058],
    ['IBM', 'IBM Corp', 'Hardware', 3100, 221.9, 0.002],
    ['CSCO', 'Cisco Systems', 'Hardware', 11500, 53.1, 0.006],
    ['PANW', 'Palo Alto Networks', 'Software', 1500, 362.7, -0.011],
    ['SNPS', 'Synopsys Inc', 'Software', 900, 524.8, -0.019],
    ['ANET', 'Arista Networks', 'Hardware', 1500, 381.5, -0.024],
    ['LRCX', 'Lam Research', 'Semiconductors', 600, 812.3, -0.047],
    ['AMAT', 'Applied Materials', 'Semiconductors', 2400, 198.6, -0.041],
    ['KLAC', 'KLA Corp', 'Semiconductors', 650, 752.9, -0.036],
    ['SHOP', 'Shopify Inc', 'Internet', 4200, 79.4, 0.018],
    ['UBER', 'Uber Technologies', 'Internet', 4800, 74.2, 0.009],
    ['NFLX', 'Netflix Inc', 'Internet', 450, 702.6, 0.014],
    ['DELL', 'Dell Technologies', 'Hardware', 2700, 118.9, -0.016],
    ['HPQ', 'HP Inc', 'Hardware', 7400, 35.8, 0.003]
];
