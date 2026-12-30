import type {
    ChatUiCalloutSpecProps,
    ChatUiChartSpecProps,
    ChatUiGridSpecProps,
    ChatUiRecordCardSpecProps,
    ChatUiStatCardStripSpecProps,
    ChatUiTimeSeriesChartSpecProps
} from '@xh/hoist-chat-kit/desktop/cmp/genui';
import type {ChatMessage} from '@xh/hoist-chat-kit/core';
import type {ChatUiDocument} from '@xh/hoist-chat-kit/genui';
import {
    ScriptedChatTransport,
    scriptedDelay,
    textEvents,
    toolCallEvents
} from '@xh/hoist-chat-kit/transport';
import type {ChatRunRequest, ScriptedRequestContext} from '@xh/hoist-chat-kit/transport';
import {fmtPercent} from '@xh/hoist/format';
import {LocalDate} from '@xh/hoist/utils/datetime';
import {last, round, takeRight} from 'lodash';
import type {ChatDemoSpec} from '../common/ChatDemo';
import {chatDemoPanel, KIT_LINKS} from '../common/ChatDemo';
import {createCatalog} from './catalog';
import {getNav, getPosition, getPositions, getSectorWeights, SECTOR_LIMIT} from './techBook';

/**
 * Generative UI: the model shows Hoist components inline in its reply, through a ChatUiCatalog of
 * the kit's built-in components. A record card's buttons ask the follow-ups.
 */
const DEMO: ChatDemoSpec = {
    pageId: 'genUi',
    description: [
        'The model shows **Hoist components inline** in its reply, through a `ChatUiCatalog` of',
        "the kit's built-in specs. Each is a tool the model calls with checked props, and renders",
        'as it streams - the grid fills in row by row.',
        '',
        'The review shows KPI tiles with trends, a grid of positions, a time series chart that',
        'rebases the book against its benchmark, and a record card. The card buttons send',
        'follow-up prompts. "Explain the move" adds structured context, which shows under the',
        'message and goes to the model with it.',
        '',
        'The follow-up flags a breach with a callout. Progress bars have no tool of their own, so',
        'they arrive nested in a `show_ui` document. Expand a table or chart to open it in the',
        'side panel.'
    ],
    kitApi: [
        'ChatUiCatalog',
        'chatUiStatCardStripSpec',
        'chatUiGridSpec',
        'chatUiTimeSeriesChartSpec',
        'chatUiChartSpec',
        'chatUiRecordCardSpec',
        'chatUiCalloutSpec',
        'chatUiProgressBarSpec',
        'chatUiStackSpec'
    ],
    links: [KIT_LINKS.genui, KIT_LINKS.genuiCmps, KIT_LINKS.protocols],
    heading: 'Ask for a portfolio review',
    intro:
        'The model answers with live Hoist components: KPI tiles, a grid of 30 positions that ' +
        'fills in as it streams, a performance chart and a record card whose buttons ask ' +
        'follow-ups.',
    suggestions: [{text: 'How is the Tech book doing?'}, {text: 'Show my recent NVDA trades'}],
    createChatConfig: () => ({
        transport: new ScriptedChatTransport({delayMs: 10, respond: createResponse}),
        catalog: createCatalog()
    })
};

export const genUiPanel = chatDemoPanel(DEMO);

//------------------
// Implementation
//------------------
// The card's "Explain the move" sends context, which its reply reads back. The other follow-ups
// ask about trades or sectors, and get the drill-down. Any other message gets the review. The
// components are client tools, so a second step follows each reply that shows them.
export function createResponse(
    request: ChatRunRequest,
    {stepIndex, userMessage}: ScriptedRequestContext
) {
    const text = userMessage?.text ?? '';
    if (/^why did/i.test(text)) return createExplainReply(userMessage);

    const isDrillDown = /trades|sector/i.test(text);
    if (stepIndex > 0) {
        return [
            scriptedDelay(300),
            textEvents(
                isDrillDown
                    ? 'Want me to break any of these down further?'
                    : 'Use the buttons on the card to dig into NVDA.'
            )
        ];
    }
    return isDrillDown ? createDrillDown() : createReview();
}

function createReview() {
    return [
        scriptedDelay(500),
        textEvents("Here's where the **Tech book** stands at the close:"),
        toolCallEvents('show_stat_card_strip', createStatCards()),
        textEvents(
            'The book is down on the day, almost all of it in semiconductors. Here are the ' +
                '30 positions, largest first:'
        ),
        toolCallEvents('show_grid', createPositionsGrid(), {chunkSize: 14}),
        textEvents(
            'Over the last three months the book has stayed ahead of its benchmark, though the ' +
                'lead narrowed sharply this week:'
        ),
        toolCallEvents('show_time_series_chart', createPerformanceChart(), {chunkSize: 48}),
        textEvents("NVDA is today's biggest detractor:"),
        toolCallEvents('show_record_card', createNvdaCard())
    ];
}

function createDrillDown() {
    const over = getSectorWeights().filter(it => it.weight > SECTOR_LIMIT);
    return [
        scriptedDelay(500),
        textEvents('Here are the last eight NVDA trades, and how the book is spread by sector:'),
        toolCallEvents('show_grid', createTradesGrid()),
        toolCallEvents('show_chart', createSectorChart()),
        toolCallEvents('show_callout', createBreachCallout(over)),
        toolCallEvents('show_ui', createSectorLimits()),
        textEvents('The position was built mostly in September, at an average of $104.')
    ];
}

// The card's button sent `{ticker}` in the message's context, which the reply reads back.
function createExplainReply(userMessage: ChatMessage) {
    const {ticker} = (userMessage?.metadata?.context ?? {}) as {ticker?: string};
    return [
        scriptedDelay(400),
        textEvents(
            `The button sent \`ticker: ${ticker}\` as context with the message, so a real ` +
                'model would know which security you mean. Chip names fell across the board ' +
                'today, and NVDA, the largest position, moved the book most.'
        )
    ];
}

function createStatCards(): ChatUiStatCardStripSpecProps {
    const rows = getPositions(),
        nav = getNav(),
        dayPnl = rows.reduce((sum, it) => sum + it.dayPnl, 0),
        {book} = getLevels(),
        lastLevel = last(book);
    return {
        cards: [
            {
                label: 'Net asset value',
                value: nav,
                format: {name: 'millions', prefix: '$', precision: 1, label: true},
                delta: dayPnl / (nav - dayPnl),
                deltaFormat: {name: 'percent', withPlusSign: true},
                deltaLabel: 'today',
                // The book's last 20 closes, scaled to today's value.
                trend: takeRight(book, 20).map(level => round((nav * level) / lastLevel))
            },
            // `pnl` is a preset that Toolbox registers at startup, in `core/Formats.ts`.
            {label: 'Day P&L', value: dayPnl, format: 'pnl', intent: 'danger'},
            {
                label: 'YTD return',
                value: 0.146,
                format: {name: 'percent', precision: 1},
                delta: 0.021,
                deltaFormat: {name: 'percent', precision: 1, withPlusSign: true},
                deltaLabel: 'vs benchmark',
                intent: 'success'
            },
            {
                label: 'VaR (95%, 1-day)',
                value: 724000,
                format: {name: 'number', prefix: '$', precision: 0},
                delta: 0.06,
                deltaFormat: {name: 'percent', precision: 1, withPlusSign: true},
                deltaLabel: 'vs last week',
                trend: [612000, 598000, 640000, 655000, 683000, 724000],
                intent: 'warning'
            }
        ]
    };
}

function createPositionsGrid(): ChatUiGridSpecProps {
    return {
        title: 'Tech book - positions',
        columns: [
            {field: 'symbol', headerName: 'Symbol'},
            {field: 'name', headerName: 'Name'},
            {field: 'sector', headerName: 'Sector'},
            {
                field: 'quantity',
                headerName: 'Qty',
                type: 'number',
                format: {name: 'number', precision: 0}
            },
            {field: 'price', headerName: 'Price', type: 'number', format: 'price'},
            {
                field: 'marketValue',
                headerName: 'Mkt value',
                type: 'number',
                format: {name: 'millions', prefix: '$', precision: 2, label: true}
            },
            {field: 'dayPnl', headerName: 'Day P&L', type: 'number', format: 'pnl'},
            {
                field: 'change',
                headerName: 'Chg',
                type: 'number',
                format: {name: 'percent', withPlusSign: true, colorSpec: true}
            }
        ],
        sortBy: 'marketValue|desc',
        rows: getPositions()
    };
}

// Sixty trading days of the book and its benchmark, as levels from 100.
function getLevels() {
    const dates: string[] = [],
        book: number[] = [],
        benchmark: number[] = [];
    let date = LocalDate.get('2026-07-20'),
        bookLevel = 100,
        benchLevel = 100;
    for (let idx = 0; idx < 60; idx++) {
        dates.push(date.isoString);
        book.push(bookLevel);
        benchmark.push(benchLevel);
        bookLevel *= 1 + 0.0012 + 0.011 * Math.sin(idx / 4.3) * Math.cos(idx / 9);
        benchLevel *= 1 + 0.0006 + 0.008 * Math.sin(idx / 5.1 + 1);
        if (idx > 54) bookLevel *= 0.985;
        date = date.nextWeekday();
    }
    return {dates, book, benchmark};
}

// The book's value in dollars and the benchmark in index points sit on different scales, so the
// chart rebases both to the change in percent from the first day.
function createPerformanceChart(): ChatUiTimeSeriesChartSpecProps {
    const {dates, book, benchmark} = getLevels(),
        nav = getNav(),
        lastBook = last(book);
    return {
        data: dates.map((date, idx) => ({
            date,
            book: round((nav * book[idx]) / lastBook),
            benchmark: round(48.2 * benchmark[idx], 2)
        })),
        timeField: 'date',
        series: [
            {field: 'book', name: 'Tech book'},
            {field: 'benchmark', name: 'Benchmark'}
        ],
        title: 'Tech book vs benchmark',
        rebase: 'percent'
    };
}

function createNvdaCard(): ChatUiRecordCardSpecProps {
    const nvda = getPosition('NVDA');
    return {
        title: 'NVIDIA Corp (NVDA)',
        subtitle: 'Semiconductors - largest detractor today',
        fields: [
            {label: 'Position', value: nvda.quantity, format: {name: 'number', precision: 0}},
            {label: 'Last price', value: nvda.price, format: {name: 'price', prefix: '$'}},
            {label: 'Day move', value: nvda.change, format: {name: 'percent', withPlusSign: true}},
            {label: 'Day P&L', value: nvda.dayPnl, format: 'pnl'},
            {label: 'Weight in book', value: nvda.marketValue / getNav(), format: 'percent'},
            {label: 'Average cost', value: 104.18, format: {name: 'price', prefix: '$'}},
            {label: 'Analyst rating', value: 'Buy (38 of 45)'},
            {label: 'Next earnings', value: 'Nov 19, 2026'}
        ],
        actions: [
            {type: 'send', label: 'Show NVDA trades', text: 'Show my recent NVDA trades.'},
            {
                type: 'send',
                label: 'Sector exposure',
                text: 'How is the book spread across sectors?'
            },
            // The context shows under the sent message, and goes to the model with it.
            {
                type: 'send',
                label: 'Explain the move',
                text: 'Why did NVDA fall 6% today?',
                context: {ticker: 'NVDA'}
            }
        ]
    };
}

// Date, side, quantity, price, trader and whether the trade has settled.
const TRADES: Array<[string, string, number, number, string, boolean]> = [
    ['2026-10-12', 'SELL', 1000, 126.1, 'JL', false],
    ['2026-10-07', 'BUY', 1500, 121.85, 'AM', true],
    ['2026-09-30', 'BUY', 2000, 112.4, 'AM', true],
    ['2026-09-24', 'BUY', 2500, 104.9, 'JL', true],
    ['2026-09-18', 'BUY', 3000, 98.75, 'AM', true],
    ['2026-09-11', 'SELL', 500, 101.2, 'KS', true],
    ['2026-09-04', 'BUY', 1500, 96.3, 'KS', true],
    ['2026-08-28', 'BUY', 1000, 99.6, 'JL', true]
];

function createTradesGrid(): ChatUiGridSpecProps {
    return {
        title: 'NVDA - recent trades',
        columns: [
            {field: 'tradeDate', headerName: 'Date', type: 'date'},
            {field: 'side', headerName: 'Side'},
            {
                field: 'quantity',
                headerName: 'Qty',
                type: 'number',
                format: {name: 'number', precision: 0}
            },
            {field: 'price', headerName: 'Price', type: 'number', format: 'price'},
            {field: 'trader', headerName: 'Trader'},
            {field: 'settled', headerName: 'Settled', type: 'boolean'}
        ],
        sortBy: 'tradeDate|desc',
        rows: TRADES.map(([tradeDate, side, quantity, price, trader, settled]) => ({
            tradeDate,
            side,
            quantity,
            price,
            trader,
            settled
        }))
    };
}

function createSectorChart(): ChatUiChartSpecProps {
    const weights = getSectorWeights();
    return {
        title: 'Tech book by sector',
        type: 'pie',
        xAxis: {categories: weights.map(it => it.sector)},
        yAxis: {format: 'percent'},
        series: [{name: 'Weight', data: weights.map(it => it.weight)}]
    };
}

function createBreachCallout(
    over: Array<{sector: string; weight: number}>
): ChatUiCalloutSpecProps {
    const list = over.map(it => `**${it.sector}** (${fmtPct(it.weight, 1)})`).join(' and ');
    return {
        intent: 'warning',
        title: 'Over the sector limit',
        text: `${list} sit above the ${fmtPct(SECTOR_LIMIT, 0)} limit on any one sector.`
    };
}

// The weight of each sector against the limit, as a progress bar per sector in a titled stack. A
// progress bar has no tool of its own, so the bars arrive in a document.
function createSectorLimits(): ChatUiDocument {
    const weights = getSectorWeights(),
        bars = weights.map(({sector, weight}) => ({
            component: 'progressBar',
            props: {
                label: sector,
                value: weight,
                format: 'percent',
                intent: weight > SECTOR_LIMIT ? 'danger' : 'success',
                target: SECTOR_LIMIT
            }
        }));
    return {
        root: 'limits',
        elements: {
            limits: {
                component: 'stack',
                props: {title: `Sector weights against the ${fmtPct(SECTOR_LIMIT, 0)} limit`},
                children: bars.map((_, idx) => `bar${idx}`)
            },
            ...Object.fromEntries(bars.map((bar, idx) => [`bar${idx}`, bar]))
        }
    };
}

function fmtPct(value: number, precision: 0 | 1): string {
    return fmtPercent(value, {precision, asHtml: false}) as string;
}
