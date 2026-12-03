import type {
    ChatUiCalloutSpecProps,
    ChatUiChartSpecProps,
    ChatUiGridSpecProps,
    ChatUiRecordCardSpecProps,
    ChatUiStatCardStripSpecProps,
    ChatUiTreeMapSpecProps
} from '@xh/hoist-chat-kit/desktop/cmp/genui';
import type {ChatMessage} from '@xh/hoist-chat-kit/core';
import type {ChatUiDocument, ChatUiElement} from '@xh/hoist-chat-kit/genui';
import {
    dataEvents,
    ScriptedChatTransport,
    scriptedDelay,
    textEvents,
    toolCallEvents
} from '@xh/hoist-chat-kit/transport';
import type {ChatRunRequest, ScriptedRequestContext} from '@xh/hoist-chat-kit/transport';
import {LocalDate} from '@xh/hoist/utils/datetime';
import type {Precision} from '@xh/hoist/format';
import {fmtNumber, fmtPercent} from '@xh/hoist/format';
import {groupBy, last, maxBy, minBy, round, sortBy, sumBy, take, takeRight} from 'lodash';
import type {ChatDemoSpec} from '../common/ChatDemo';
import {chatDemoPanel, KIT_LINKS} from '../common/ChatDemo';
import {createCatalog} from './catalog';
import type {TradeTicketPayload} from './tradeTicket';
import {TRADE_TICKET_ADAPTER} from './tradeTicket';

/**
 * Generative UI: the model shows Hoist components inline in its reply - a row of stat cards, a grid of
 * positions that fills in row by row, a line chart, a record card with follow-up actions, progress
 * bars against a limit, a callout, a treemap, sector detail in a tab container and a form - through a
 * ChatUiCatalog of the kit's built-in components.
 */
const DEMO: ChatDemoSpec = {
    pageId: 'genUi',
    description: [
        'The model shows **Hoist components inline** in its reply, through a `ChatUiCatalog` of',
        "the kit's built-in specs: KPI tiles with trends, a result table in two tiers, a",
        'Highcharts chart and a record card. Each is a tool the model calls with checked props,',
        'and renders as it streams - the grid fills in row by row. Progress bars and a property',
        'table have no tool of their own, and arrive nested in a `show_ui` document.',
        '',
        'The **risk picture** adds a callout for a breach and a treemap of the book, then nests',
        'sector detail in a card that holds a tab container - badges, a property table, a',
        'separator and markdown - and closes with a form whose button sends its values with the',
        'message.',
        '',
        'The **trade ticket** has **state**. A server sends the facts of the position in a data',
        'part, and an adapter gives its document a `ChatUiStateSpec`. The inputs write the side',
        'and the quantity to the state through `bindings`, and the figures follow. Its buttons run',
        '`state` actions, whose `summary` shows on hover. One has a `disabledReason` while the',
        'side is Buy, and Send has one while the quantity is out of range.',
        '',
        "The record card's buttons send follow-up prompts, one with structured context that travels",
        'with the message. Expand a table or chart to open it in the side panel.',
        '',
        '*Generative UI is an experimental layer of 1.0. Its APIs can change in a minor release',
        'while the first integrations settle.*'
    ],
    kitApi: [
        'ChatUiCatalog',
        'chatUiStatCardStripSpec',
        'chatUiGridSpec',
        'chatUiChartSpec',
        'chatUiRecordCardSpec',
        'chatUiProgressBarSpec',
        'chatUiPropertyTableSpec',
        'chatUiCalloutSpec',
        'chatUiTreeMapSpec',
        'chatUiCardSpec',
        'chatUiTabContainerSpec',
        'chatUiBadgeSpec',
        'chatUiInputSpecs',
        'ChatUiAdapter',
        'ChatUiStateSpec',
        'ChatUiElement.bindings',
        'ChatUiStateAction'
    ],
    links: [KIT_LINKS.genui, KIT_LINKS.genuiCmps, KIT_LINKS.protocols],
    heading: 'Ask for a portfolio review',
    intro:
        'The model answers with live Hoist components: KPI tiles, a grid of 30 positions that ' +
        'fills in as it streams, a performance chart and a record card whose buttons ask ' +
        'follow-ups.',
    suggestions: [
        {text: 'How is the Tech book doing?'},
        {text: 'Give me a portfolio review'},
        {text: 'Show me the risk picture'},
        {text: 'Draft a ticket to trim NVDA'}
    ],
    createChatConfig: () => {
        const catalog = createCatalog();
        return {
            transport: new ScriptedChatTransport({delayMs: 14, respond: createResponse}),
            catalog,
            // The trade ticket arrives as a data part, which this adapter turns into a document
            // with state.
            dataRenderers: catalog.createDataRenderers([TRADE_TICKET_ADAPTER])
        };
    }
};

export const genUiPanel = chatDemoPanel(DEMO);

//------------------
// Implementation
//------------------
// The card's follow-up prompts ask about NVDA or sectors, and get the drill-down. A question about
// risk gets the risk picture, and its form's message gets an answer that reads the form's values.
// Any other message gets the review.
export function createResponse(
    request: ChatRunRequest,
    {stepIndex, userMessage}: ScriptedRequestContext
) {
    const text = userMessage?.text ?? '';
    if (/^request a rebalance/i.test(text)) return createRebalanceReply(userMessage);
    if (/^send the \w+ ticket/i.test(text)) return createTicketReply(userMessage);
    if (/ticket/i.test(text)) return createTicket();
    if (/risk/i.test(text)) {
        return stepIndex > 0
            ? [scriptedDelay(300), textEvents('Fill in the form to ask the desk for a rebalance.')]
            : createRiskPicture();
    }

    const isReview = !/nvda|sector/i.test(text);
    if (stepIndex > 0) {
        return [
            scriptedDelay(300),
            textEvents(
                isReview
                    ? 'Use the buttons on the card to dig into NVDA, or ask about any position.'
                    : 'Want me to break any of these down further?'
            )
        ];
    }
    return isReview ? createReview() : createDrillDown();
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
        toolCallEvents('show_chart', createPerformanceChart(), {chunkSize: 24}),
        textEvents("NVDA is today's biggest detractor:"),
        toolCallEvents('show_record_card', createNvdaCard())
    ];
}

function createDrillDown() {
    return [
        scriptedDelay(500),
        textEvents('Here are the last eight NVDA trades, and how the book is spread by sector:'),
        toolCallEvents('show_grid', TRADES_GRID),
        toolCallEvents('show_chart', createSectorChart()),
        textEvents('Against the 25% limit on any one sector:'),
        toolCallEvents('show_ui', createSectorLimits()),
        textEvents(
            'The position was built mostly in September, at an average of $104. Semiconductors ' +
                'are now a third of the book, above the limit.'
        )
    ];
}

function createStatCards(): ChatUiStatCardStripSpecProps {
    const rows = getPositionRows(),
        nav = sumBy(rows, 'marketValue'),
        dayPnl = sumBy(rows, 'dayPnl'),
        bookLevels = getLevels().book,
        [, lastLevel] = last(bookLevels);
    return {
        cards: [
            {
                label: 'Net asset value',
                value: nav,
                format: 'currency',
                decimals: 0,
                delta: dayPnl / (nav - dayPnl),
                deltaFormat: 'percent',
                deltaLabel: 'today',
                // The book's last 20 closes, scaled to today's value.
                trend: takeRight(bookLevels, 20).map(([, level]) =>
                    round((nav * level) / lastLevel)
                )
            },
            {label: 'Day P&L', value: dayPnl, format: 'currency', decimals: 0, intent: 'danger'},
            {
                label: 'YTD return',
                value: 0.146,
                format: 'percent',
                delta: 0.021,
                deltaFormat: 'percent',
                deltaLabel: 'vs benchmark',
                intent: 'success'
            },
            {
                label: 'VaR (95%, 1-day)',
                value: 724000,
                format: 'currency',
                decimals: 0,
                delta: 0.06,
                deltaFormat: 'percent',
                deltaLabel: 'vs last week',
                trend: [612000, 598000, 640000, 655000, 683000, 724000],
                intent: 'warning'
            }
        ]
    };
}

// Symbol, name, sector, quantity, price and move on the day, for the 30 positions.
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

function getPositionRows() {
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

function createPositionsGrid(): ChatUiGridSpecProps {
    return {
        title: 'Tech book - positions',
        columns: [
            {field: 'symbol', headerName: 'Symbol'},
            {field: 'name', headerName: 'Name'},
            {field: 'sector', headerName: 'Sector'},
            {field: 'quantity', headerName: 'Qty', type: 'number', decimals: 0},
            {field: 'price', headerName: 'Price', type: 'number', format: 'currency'},
            {
                field: 'marketValue',
                headerName: 'Mkt value',
                type: 'number',
                format: 'currency',
                decimals: 0
            },
            {
                field: 'dayPnl',
                headerName: 'Day P&L',
                type: 'number',
                format: 'currency',
                decimals: 0
            },
            {field: 'change', headerName: 'Chg', type: 'number', format: 'percent'}
        ],
        sortBy: 'marketValue|desc',
        rows: getPositionRows()
    };
}

// Sixty trading days of the book and its benchmark, indexed to 100.
function getLevels() {
    const book: Array<[string, number]> = [],
        benchmark: Array<[string, number]> = [];
    let date = LocalDate.get('2026-07-20'),
        bookLevel = 100,
        benchLevel = 100;
    for (let idx = 0; idx < 60; idx++) {
        book.push([date.isoString, round(bookLevel, 2)]);
        benchmark.push([date.isoString, round(benchLevel, 2)]);
        bookLevel *= 1 + 0.0012 + 0.011 * Math.sin(idx / 4.3) * Math.cos(idx / 9);
        benchLevel *= 1 + 0.0006 + 0.008 * Math.sin(idx / 5.1 + 1);
        if (idx > 54) bookLevel *= 0.985;
        date = date.nextWeekday();
    }
    return {book, benchmark};
}

function createPerformanceChart(): ChatUiChartSpecProps {
    const {book, benchmark} = getLevels();
    return {
        title: 'Tech book vs benchmark (indexed to 100)',
        type: 'line',
        xAxis: {type: 'datetime'},
        yAxis: {format: 'number', decimals: 1},
        series: [
            {name: 'Tech book', data: book},
            {name: 'Benchmark', data: benchmark}
        ]
    };
}

function createNvdaCard(): ChatUiRecordCardSpecProps {
    const rows = getPositionRows(),
        nvda = rows.find(it => it.symbol === 'NVDA');
    return {
        title: 'NVIDIA Corp (NVDA)',
        subtitle: 'Semiconductors - largest detractor today',
        fields: [
            {label: 'Position', value: nvda.quantity, decimals: 0},
            {label: 'Last price', value: nvda.price, format: 'currency'},
            {label: 'Day move', value: nvda.change, format: 'percent'},
            {label: 'Day P&L', value: nvda.dayPnl, format: 'currency', decimals: 0},
            {
                label: 'Weight in book',
                value: nvda.marketValue / sumBy(rows, 'marketValue'),
                format: 'percent'
            },
            {label: 'Average cost', value: 104.18, format: 'currency'},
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

const TRADES_GRID: ChatUiGridSpecProps = {
    title: 'NVDA - recent trades',
    columns: [
        {field: 'tradeDate', headerName: 'Date', type: 'date'},
        {field: 'side', headerName: 'Side'},
        {field: 'quantity', headerName: 'Qty', type: 'number', decimals: 0},
        {field: 'price', headerName: 'Price', type: 'number', format: 'currency'},
        {field: 'trader', headerName: 'Trader'},
        {field: 'settled', headerName: 'Settled', type: 'boolean'}
    ],
    sortBy: 'tradeDate|desc',
    rows: [
        {
            tradeDate: '2026-10-12',
            side: 'SELL',
            quantity: 1000,
            price: 126.1,
            trader: 'JL',
            settled: false
        },
        {
            tradeDate: '2026-10-07',
            side: 'BUY',
            quantity: 1500,
            price: 121.85,
            trader: 'AM',
            settled: true
        },
        {
            tradeDate: '2026-09-30',
            side: 'BUY',
            quantity: 2000,
            price: 112.4,
            trader: 'AM',
            settled: true
        },
        {
            tradeDate: '2026-09-24',
            side: 'BUY',
            quantity: 2500,
            price: 104.9,
            trader: 'JL',
            settled: true
        },
        {
            tradeDate: '2026-09-18',
            side: 'BUY',
            quantity: 3000,
            price: 98.75,
            trader: 'AM',
            settled: true
        },
        {
            tradeDate: '2026-09-11',
            side: 'SELL',
            quantity: 500,
            price: 101.2,
            trader: 'KS',
            settled: true
        },
        {
            tradeDate: '2026-09-04',
            side: 'BUY',
            quantity: 1500,
            price: 96.3,
            trader: 'KS',
            settled: true
        },
        {
            tradeDate: '2026-08-28',
            side: 'BUY',
            quantity: 1000,
            price: 99.6,
            trader: 'JL',
            settled: true
        }
    ]
};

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

// The weight of each sector against the limit, as a progress bar per sector in a titled stack. A
// progress bar has no tool of its own, so the bars arrive in a document.
function createSectorLimits(): ChatUiDocument {
    const weights = getSectorWeights(),
        elements: Record<string, ChatUiElement> = {
            limits: {
                component: 'stack',
                props: {title: 'Sector weights against the 25% limit'},
                children: weights.map((_, idx) => `bar${idx}`)
            }
        };
    weights.forEach(({sector, weight}, idx) => {
        elements[`bar${idx}`] = {
            component: 'progressBar',
            props: {
                label: sector,
                value: weight,
                format: 'percent',
                intent: weight > SECTOR_LIMIT ? 'danger' : 'success',
                target: SECTOR_LIMIT
            }
        };
    });
    return {root: 'limits', elements};
}

// The share of the book in each sector, largest first.
function getSectorWeights(): Array<{sector: string; weight: number}> {
    const rows = getPositionRows(),
        nav = sumBy(rows, 'marketValue'),
        bySector = groupBy(rows, 'sector'),
        sectors = sortBy(Object.keys(bySector), it => -sumBy(bySector[it], 'marketValue'));
    return sectors.map(sector => ({
        sector,
        weight: round(sumBy(bySector[sector], 'marketValue') / nav, 4)
    }));
}

const SECTOR_LIMIT = 0.25;

//------------------
// The risk picture
//------------------
function createRiskPicture() {
    const over = getSectorWeights().filter(it => it.weight > SECTOR_LIMIT);
    return [
        scriptedDelay(500),
        toolCallEvents('show_callout', createBreachCallout(over)),
        textEvents(
            'Here is where the book sits, sized by market value and colored by the move today:'
        ),
        toolCallEvents('show_tree_map', createBookTreeMap(), {chunkSize: 24}),
        textEvents('And the detail of each sector:'),
        toolCallEvents('show_ui', createSectorDetail(), {chunkSize: 24}),
        toolCallEvents('show_ui', createRebalanceForm(over), {chunkSize: 24})
    ];
}

function createBreachCallout(
    over: Array<{sector: string; weight: number}>
): ChatUiCalloutSpecProps {
    const list = over.map(it => `**${it.sector}** (${fmtPct(it.weight)})`).join(' and ');
    return {
        intent: 'warning',
        title: 'Over the sector limit',
        text: `${list} sit above the ${fmtPct(SECTOR_LIMIT, 0)} limit on any one sector.`
    };
}

function createBookTreeMap(): ChatUiTreeMapSpecProps {
    const rows = take(
        sortBy(getPositionRows(), it => -it.marketValue),
        16
    );
    return {
        title: 'Tech book - the 16 largest positions',
        nodes: rows.map(it => ({label: it.symbol, value: it.marketValue, heat: it.change})),
        format: 'currency',
        decimals: 0,
        heatLabel: 'Day move',
        heatFormat: 'percent'
    };
}

// A collapsible card that holds a tab container, with a tab per sector. Each tab stacks a row of
// badges, a property table, a separator and a line of markdown.
function createSectorDetail(): ChatUiDocument {
    const rows = getPositionRows(),
        bySector = groupBy(rows, 'sector'),
        weights = getSectorWeights(),
        elements: Record<string, ChatUiElement> = {
            detail: {
                component: 'card',
                props: {title: 'Sector detail', collapsible: true},
                children: ['tabs']
            },
            tabs: {
                component: 'tabContainer',
                props: {titles: weights.map(it => it.sector)},
                children: weights.map((_, idx) => `sector${idx}`)
            }
        };

    weights.forEach(({sector, weight}, idx) => {
        const holdings = bySector[sector],
            dayPnl = sumBy(holdings, 'dayPnl'),
            top = maxBy(holdings, 'marketValue'),
            worst = minBy(holdings, 'change'),
            id = `sector${idx}`;
        elements[id] = {
            component: 'stack',
            props: {gap: 'small'},
            children: [`${id}Badges`, `${id}Facts`, `${id}Rule`, `${id}Note`]
        };
        const badges = [
            weight > SECTOR_LIMIT
                ? {label: 'Over limit', intent: 'danger'}
                : {label: 'Within limit', intent: 'success'},
            {label: `${holdings.length} positions`},
            dayPnl < 0
                ? {label: 'Down today', intent: 'warning'}
                : {label: 'Up today', intent: 'success'}
        ];
        elements[`${id}Badges`] = {
            component: 'stack',
            props: {direction: 'row', gap: 'small'},
            children: badges.map((_, badgeIdx) => `${id}Badge${badgeIdx}`)
        };
        badges.forEach((props, badgeIdx) => {
            elements[`${id}Badge${badgeIdx}`] = {component: 'badge', props};
        });
        elements[`${id}Facts`] = {
            component: 'propertyTable',
            props: {
                entries: [
                    {label: 'Weight', value: weight, format: 'percent', decimals: 1},
                    {
                        label: 'Market value',
                        value: sumBy(holdings, 'marketValue'),
                        format: 'currency',
                        decimals: 0
                    },
                    {
                        label: 'Day P&L',
                        value: dayPnl,
                        format: 'currency',
                        decimals: 0,
                        intent: dayPnl < 0 ? 'danger' : 'success'
                    },
                    {label: 'Largest holding', value: `${top.symbol} - ${top.name}`}
                ]
            }
        };
        elements[`${id}Rule`] = {component: 'separator', props: {label: 'Mover'}};
        elements[`${id}Note`] = {
            component: 'markdown',
            props: {
                text: `**${worst.symbol}** moved most, ${fmtPct(worst.change)} on the day.`
            }
        };
    });

    return {root: 'detail', elements};
}

// A form that asks for a rebalance. Its button sends the field values in its message's context.
function createRebalanceForm(over: Array<{sector: string; weight: number}>): ChatUiDocument {
    return {
        root: 'form',
        elements: {
            form: {
                component: 'form',
                props: {title: 'Ask the desk for a rebalance'},
                children: ['sector', 'target', 'urgency', 'submit']
            },
            sector: {
                component: 'select',
                props: {
                    name: 'sector',
                    label: 'Sector',
                    options: over.map(it => it.sector),
                    rules: {required: true}
                }
            },
            target: {
                component: 'numberInput',
                props: {
                    name: 'target',
                    label: 'Target weight, %',
                    value: 24,
                    rules: {required: true, min: 5, max: SECTOR_LIMIT * 100}
                }
            },
            urgency: {
                component: 'segmentedControl',
                props: {
                    name: 'urgency',
                    label: 'Urgency',
                    options: ['Today', 'This week'],
                    value: 'This week'
                }
            },
            submit: {
                component: 'button',
                props: {
                    label: 'Request rebalance',
                    intent: 'primary',
                    action: {type: 'send', text: 'Request a rebalance.'}
                }
            }
        }
    };
}

// The form's button sends its values in the message's context, which the reply reads back.
function createRebalanceReply(userMessage: ChatMessage) {
    const {sector, target, urgency} = (userMessage?.metadata?.context ?? {}) as Record<
        string,
        unknown
    >;
    return [
        scriptedDelay(400),
        textEvents(
            sector
                ? `Sent to the desk: trim **${sector}** to ${target}% of the book, ` +
                      `${String(urgency).toLowerCase()}. In this demo nothing trades.`
                : 'The form sent no values.'
        )
    ];
}

function fmtPct(value: number, precision: Precision = 1): string {
    return fmtPercent(value, {precision, asHtml: false}) as string;
}

//------------------
// The trade ticket
//------------------
// The server sends the facts of the position. The adapter in tradeTicket.ts gives the ticket its
// state.
function createTicket() {
    const rows = getPositionRows(),
        nvda = rows.find(it => it.symbol === 'NVDA'),
        payload: TradeTicketPayload = {
            symbol: nvda.symbol,
            sector: nvda.sector,
            price: nvda.price,
            position: nvda.quantity,
            nav: sumBy(rows, 'marketValue'),
            sectorValue: sumBy(
                rows.filter(it => it.sector === nvda.sector),
                'marketValue'
            ),
            limit: SECTOR_LIMIT,
            suggested: 2000
        };
    return [
        scriptedDelay(400),
        textEvents(
            'Here is a ticket to trim NVDA. Change the side or the shares, and the figures ' +
                'follow. **Trim to the limit** sizes the trade for you.'
        ),
        dataEvents('trade-ticket', payload)
    ];
}

// The ticket sends its values in the message's context, which the reply reads back.
function createTicketReply(userMessage: ChatMessage) {
    const {symbol, side, quantity} = (userMessage?.metadata?.context ?? {}) as Record<
        string,
        unknown
    >;
    return [
        scriptedDelay(400),
        textEvents(
            symbol
                ? `Ticket received: **${String(side).toLowerCase()} ${fmtNumber(quantity as number, {precision: 0, asHtml: false})} ${symbol}**. In this demo nothing trades.`
                : 'The ticket sent no values.'
        )
    ];
}
