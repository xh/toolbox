import type {ChatSuggestion} from '@xh/hoist-chat-kit/desktop/cmp/chat';
import {ScriptedChatTransport, textEvents, toolCallEvents} from '@xh/hoist-chat-kit/transport';
import type {PlainObject} from '@xh/hoist/core';
import {Icon} from '@xh/hoist/icon';
import {last} from 'lodash';
import type {ReactElement} from 'react';

/**
 * A reply for the lab's replay page to stream, in place of a model: the data tools to call first,
 * as a model would, and the reply text, which holds one or more OpenUI Lang programs.
 */
export interface OpenUiReplayScenario {
    /** The message that runs the scenario, offered as a suggestion. */
    prompt: string;
    icon: ReactElement;
    /**
     * Rounds of calls to the lab's data tools, which the chat runs before the reply streams. Each
     * round is a step of the turn, and gets the output of every call before it, in order.
     */
    toolRounds?: Array<(outputs: PlainObject[]) => OpenUiReplayToolCall[]>;
    /** The reply text, given the output of every tool call, in order. */
    reply: (outputs: PlainObject[]) => string;
}

/** A scripted call to one of the lab's data tools. */
export interface OpenUiReplayToolCall {
    name: string;
    input: PlainObject;
}

/**
 * A transport that replays OpenUI Lang with no model and no server relay. It streams each reply
 * through the same catalog, text format and inspector as the live page, so a program can be
 * checked again and again at no cost.
 *
 * A message that matches a scenario's prompt runs that scenario. Any other message is streamed
 * back as the reply itself, so a reader can paste what a live model wrote and watch it render.
 */
export function createOpenUiReplayTransport(): ScriptedChatTransport {
    return new ScriptedChatTransport({
        delayMs: 12,
        respond: (request, {stepIndex, userMessage}) => {
            const text = userMessage?.text ?? '',
                scenario = OPEN_UI_REPLAY_SCENARIOS.find(it => it.prompt === text);
            if (!scenario) return textEvents(text);

            // A scenario reads the output of every call before it. A call that failed has none.
            const {toolRounds = [], reply} = scenario,
                calls = last(request.messages).toolCalls,
                failed = calls.find(it => it.state !== 'output-available');
            if (failed) {
                return textEvents(
                    `The replay stopped: its \`${failed.toolName}\` call did not return a result` +
                        (failed.errorText ? ` (${failed.errorText}).` : '.')
                );
            }

            const outputs = calls.map(it => it.output);
            return stepIndex < toolRounds.length
                ? toolRounds[stepIndex](outputs).map(({name, input}) => toolCallEvents(name, input))
                : textEvents(reply(outputs));
        }
    });
}

export const OPEN_UI_REPLAY_SCENARIOS: OpenUiReplayScenario[] = [
    {
        prompt: 'Replay a portfolio brief over real positions, shown by reference.',
        icon: Icon.portfolio(),
        toolRounds: [() => [{name: 'query_positions', input: {groupBy: ['sector']}}]],
        reply: ([{artifact, summary}]) =>
            [
                'Here is the portfolio by sector.',
                '',
                fence(
                    'root = Stack([lead, totals, charts, table], "column", "medium", "Portfolio by sector")',
                    `lead = Markdown("P&L and market value, totaled over **${summary.positions} positions**.")`,
                    `totals = StatCardStrip([{label: "P&L", value: ${summary.pnl}, format: "currency", decimals: 0}, {label: "Market value", value: ${summary.mktVal}, format: "currency", decimals: 0}, {label: "Sectors", value: ${summary.groups}}])`,
                    'charts = Stack([pnlChart, valueChart], "row")',
                    `pnlChart = DataChart("P&L by sector", "${artifact}", null, "pnl|desc", null, null, "millions", "column", "sector", ["pnl"], null, null, true)`,
                    `valueChart = DataChart("Market value by sector", "${artifact}", null, "mktVal|desc", null, null, "millions", "bar", "sector", ["mktVal"])`,
                    `table = DataGrid("Sectors", "${artifact}", ["sector", "pnl", "mktVal", "positions"], "pnl|desc")`
                ),
                '',
                'The charts and the table read the same artifact. The program holds only its id.'
            ].join('\n')
    },
    {
        prompt: 'Replay a row of fund cards, each with a follow-up action.',
        icon: Icon.fund(),
        toolRounds: [() => [{name: 'query_positions', input: {groupBy: ['fund']}}]],
        reply: ([{firstRows}]) => {
            const names = firstRows.map((_, idx) => `fund${idx + 1}`);
            return fence(
                'root = Stack([lead, cards])',
                'lead = Markdown("One card per fund. Each button sends a follow-up message.")',
                `cards = Stack([${names.join(', ')}], "row", "small")`,
                ...firstRows.map(
                    ({fund, pnl, mktVal, positions}, idx) =>
                        `${names[idx]} = RecordCard("${fund}", "Fund", [{label: "P&L", value: ${pnl}, format: "currency", decimals: 0}, {label: "Market value", value: ${mktVal}, format: "currency", decimals: 0}, {label: "Positions", value: ${positions}}], [@ToAssistant("Show the worst symbols of ${fund}.", {fund: "${fund}"})])`
                )
            );
        }
    },
    {
        prompt: 'Replay a price chart of the most profitable symbol, from two rounds of tool calls.',
        icon: Icon.chartLine(),
        toolRounds: [
            () => [{name: 'query_positions', input: {groupBy: ['symbol'], limit: 1}}],
            ([top]) => [
                {name: 'get_price_history', input: {symbol: top.firstRows[0].symbol, days: 90}}
            ]
        ],
        reply: ([top, {artifact, summary}]) =>
            [
                `**${summary.symbol}** is the most profitable symbol, with a P&L of ${top.firstRows[0].pnl}.`,
                '',
                fence(
                    `root = Stack([stats, close, volume], "column", "medium", "${summary.symbol}: ${summary.from} to ${summary.to}")`,
                    `stats = StatCardStrip([{label: "Last close", value: ${summary.lastClose}, format: "currency", delta: ${summary.change}, deltaFormat: "percent", deltaLabel: "over the period"}, {label: "High", value: ${summary.high}, format: "currency"}, {label: "Low", value: ${summary.low}, format: "currency"}, {label: "Avg volume", value: ${summary.avgVolume}}])`,
                    `close = DataChart("Close", "${artifact}", null, null, null, null, null, "line", "day", ["close"])`,
                    `volume = DataChart("Volume", "${artifact}", null, null, null, null, "thousands", "column", "day", ["volume"])`
                )
            ].join('\n')
    },
    {
        prompt: 'Replay a time series chart of the most profitable symbol: price, daily change and volume in three panes.',
        icon: Icon.chartArea(),
        toolRounds: [
            () => [{name: 'query_positions', input: {groupBy: ['symbol'], limit: 1}}],
            ([top]) => [{name: 'get_price_history', input: {symbol: top.firstRows[0].symbol}}]
        ],
        reply: ([top, {artifact, summary}]) => {
            const {symbol, from, to, lastClose, change, high, low} = summary,
                year = to.slice(0, 4);
            return [
                `**${symbol}** is the most profitable symbol. Its close, daily change and volume share one time axis, with the change colored by sign. Expand the chart for the navigator and the range buttons.`,
                '',
                fence(
                    `root = Stack([stats, chart], "column", "medium", "${symbol}: ${from} to ${to}")`,
                    `stats = StatCardStrip([{label: "Last close", value: ${lastClose}, format: "currency", delta: ${change}, deltaFormat: "percent", deltaLabel: "over the period"}, {label: "High", value: ${high}, format: "currency"}, {label: "Low", value: ${low}, format: "currency"}])`,
                    `chart = TimeSeriesChart("${artifact}", "day", [{field: "close", name: "Close", pane: "price"}, {field: "change", name: "Daily change", type: "column", pane: "change", colorBy: "sign", excludeFromRebase: true}, {field: "volume", name: "Volume", type: "column", pane: "volume", color: "neutral", excludeFromRebase: true}], "${symbol} close, daily change and volume", "1y", null, [{id: "price", size: 3}, {id: "change", size: 1}, {id: "volume", size: 1}], [{id: "price", pane: "price", format: "currency"}, {id: "change", pane: "change", format: "currency"}, {id: "volume", pane: "volume", units: "thousands"}], [{value: ${high}, axis: "price", label: "Period high", color: "positive", dashStyle: "dash"}, {value: ${low}, axis: "price", label: "Period low", color: "negative", dashStyle: "dash"}], null, [{date: "${year}-01-01", label: "Start of ${year}"}])`
                )
            ].join('\n');
        }
    },
    {
        prompt: 'Replay a comparison of the four most profitable symbols, rebased to percent and split by symbol.',
        icon: Icon.chartLine(),
        toolRounds: [
            () => [{name: 'query_positions', input: {groupBy: ['symbol'], limit: 4}}],
            ([top]) => [
                {
                    name: 'compare_prices',
                    input: {symbols: top.firstRows.map(it => it.symbol), days: 250}
                }
            ]
        ],
        reply: ([, {artifact, summary}]) => {
            const {best, bestChange, worst, worstChange} = summary;
            return [
                `One series of closes, split by symbol. **${best}** gained the most over the period, and **${worst}** the least.`,
                '',
                fence(
                    'root = Stack([kpis, chart, more])',
                    `kpis = StatCardStrip([{label: "Best: ${best}", value: ${bestChange}, format: "percent", decimals: 1, intent: "${intentOf(bestChange)}"}, {label: "Worst: ${worst}", value: ${worstChange}, format: "percent", decimals: 1, intent: "${intentOf(worstChange)}"}])`,
                    `chart = TimeSeriesChart("${artifact}", "day", [{field: "close", splitBy: "symbol"}], "Top four symbols: change since the start", "6m", "percent")`,
                    'more = Card([views], "The same rows, two more ways", null, true)',
                    'views = TabContainer([indexed, levels], ["Index from 100", "Closes"])',
                    `indexed = TimeSeriesChart("${artifact}", "day", [{field: "close", splitBy: "symbol"}], "Top four symbols: indexed", null, "index100")`,
                    `levels = TimeSeriesChart("${artifact}", "day", [{field: "close", splitBy: "symbol"}], "Closes, on a log scale", null, null, null, [{id: "main", type: "logarithmic", format: "currency"}])`
                )
            ].join('\n');
        }
    },
    {
        prompt: 'Replay a live time series: a select of symbols feeds a Query, whose rows feed the chart.',
        icon: Icon.database(),
        toolRounds: [() => [{name: 'query_positions', input: {groupBy: ['symbol'], limit: 5}}]],
        reply: ([top]) => {
            const symbols = top.firstRows.map(it => it.symbol);
            return [
                'The program reads the prices itself. Pick a symbol, and the query runs again. Pick a range, or zoom the chart, and the range follows.',
                '',
                fence(
                    'root = Stack([controls, kpis, chart])',
                    `$symbol = "${symbols[0]}"`,
                    '$range = "6m"',
                    'prices = Query("get_price_history", {symbol: $symbol, days: 250, preview: 250}, {summary: {lastClose: 0, change: 0, high: 0, low: 0}, firstRows: []})',
                    'controls = Stack([pick, span], "row")',
                    `pick = Select("symbol", [${symbols.map(it => `"${it}"`).join(', ')}], "Symbol", null, null, null, $symbol)`,
                    'span = SegmentedControl("range", [{value: "1m", label: "1M"}, {value: "3m", label: "3M"}, {value: "6m", label: "6M"}, {value: "all", label: "All"}], "Range", null, $range)',
                    'kpis = StatCardStrip([{label: "Last close", value: prices.summary.lastClose, format: "currency", delta: prices.summary.change, deltaFormat: "percent", deltaLabel: "250 days"}, {label: "High", value: prices.summary.high, format: "currency"}, {label: "Low", value: prices.summary.low, format: "currency"}])',
                    'chart = TimeSeriesChart(prices.firstRows, "day", [{field: "close", name: "Close"}], $symbol + ": daily close", $range)'
                )
            ].join('\n');
        }
    },
    {
        prompt: 'Replay time series charts that cannot draw: no rows, a bad column, the wrong types, a bad date, repeated days, too many rows, and a split past its limit.',
        icon: Icon.experiment(),
        toolRounds: [
            () => [
                {name: 'query_positions', input: {groupBy: ['symbol'], limit: 6}},
                {name: 'query_positions', input: {groupBy: ['symbol'], limit: 21, preview: 21}}
            ],
            ([top]) => {
                const symbols = top.firstRows.map(it => it.symbol);
                return [
                    {name: 'get_price_history', input: {symbol: symbols[0], days: 60}},
                    {name: 'compare_prices', input: {symbols: symbols.slice(0, 2), days: 60}},
                    {name: 'compare_prices', input: {symbols}}
                ];
            }
        ],
        reply: ([top, many, prices, pair, all]) =>
            [
                'Each card says why it has nothing to draw. None of them is blank, and none throws. The last one draws the first 20 symbols of its split, and says so.',
                '',
                fence(
                    'root = Stack([none, filtered, unknown, notDate, notNumber, badDate, repeated, tooMany, tooManyInline, manySplits])',
                    'none = TimeSeriesChart([], "day", ["close"], "No rows")',
                    `filtered = TimeSeriesChart("${prices.artifact}", "day", ["close"], "A filter that keeps no rows", null, null, null, null, null, null, null, [{field: "close", op: "lt", value: 0}])`,
                    `unknown = TimeSeriesChart("${prices.artifact}", "day", ["price"], "A column the rows lack")`,
                    `notDate = TimeSeriesChart("${pair.artifact}", "symbol", ["close"], "A time field of text")`,
                    `notNumber = TimeSeriesChart("${pair.artifact}", "day", ["symbol"], "A series of text")`,
                    'badDate = TimeSeriesChart([{day: "2024-02-28", close: 10}, {day: "2024-02-30", close: 11}], "day", ["close"], "A date that does not exist")',
                    `repeated = TimeSeriesChart("${pair.artifact}", "day", ["close"], "Two symbols a day, with no split")`,
                    `tooMany = TimeSeriesChart("${all.artifact}", "day", [{field: "close", splitBy: "symbol"}], "${all.totalRows} rows by reference, past the cap")`,
                    `big = Query("compare_prices", {symbols: [${top.firstRows.map(it => `"${it.symbol}"`).join(', ')}], preview: 500}, {firstRows: []})`,
                    'tooManyInline = TimeSeriesChart(big.firstRows, "day", [{field: "close", splitBy: "symbol"}], "Query rows past the cap")',
                    `manySplits = TimeSeriesChart([${splitRows(many.firstRows)}], "day", [{field: "index", splitBy: "symbol"}], "${many.firstRows.length} symbols in one split")`
                )
            ].join('\n')
    },
    {
        prompt: 'Replay P&L by sector as columns, with the return as a line on a second axis.',
        icon: Icon.chartBar(),
        toolRounds: [() => [{name: 'query_positions', input: {groupBy: ['sector']}}]],
        reply: ([{artifact, summary}]) =>
            [
                `P&L by sector in columns, colored by sign, with each sector's return on its gross market value as a line on the right axis.`,
                '',
                fence(
                    'root = Stack([kpis, chart])',
                    `kpis = StatCardStrip([{label: "P&L", value: ${summary.pnl}, format: "currency", decimals: 0, intent: "${intentOf(summary.pnl)}"}, {label: "Sectors", value: ${summary.groups}}])`,
                    `chart = CategoryChart("${artifact}", "sector", [{field: "pnl", name: "P&L", colorBy: "sign"}, {field: "pnlReturn", name: "Return", type: "line", axis: "ret", color: "neutral"}], "P&L and return by sector", "column", null, [{id: "main", title: "P&L", format: "currency", decimals: 0, units: "millions"}, {id: "ret", side: "right", title: "Return", format: "percent", decimals: 1}])`
                )
            ].join('\n')
    },
    {
        prompt: "Replay P&L by sector split by fund and stacked, then each fund's share of each sector.",
        icon: Icon.chartBar(),
        toolRounds: [() => [{name: 'query_positions', input: {groupBy: ['sector', 'fund']}}]],
        reply: ([{artifact}]) =>
            [
                "One series of P&L, split by fund and stacked by sector. Below it, the same rows as each fund's share of the gross market value of each sector. Expand either chart to switch its type or its stacking.",
                '',
                fence(
                    'root = Stack([stacked, shares])',
                    `stacked = CategoryChart("${artifact}", "sector", [{field: "pnl", splitBy: "fund"}], "P&L by sector and fund", "column", "normal", [{id: "main", format: "currency", decimals: 0, units: "millions"}])`,
                    `shares = CategoryChart("${artifact}", "sector", [{field: "grossMktVal", splitBy: "fund"}], "Gross market value: each fund's share of a sector", "bar", "percent")`
                )
            ].join('\n')
    },
    {
        prompt: 'Replay a waterfall of P&L by sector, with subtotals and a total, beside a pie of exposure.',
        icon: Icon.chartPie(),
        toolRounds: [() => [{name: 'query_positions', input: {groupBy: ['sector'], preview: 20}}]],
        reply: ([{artifact, firstRows}]) => {
            const rows = waterfallRows(firstRows);
            return [
                'The waterfall adds up the P&L of each sector: the gains, then the losses, then the net. The pie shows where the gross exposure sits.',
                '',
                fence(
                    'root = Stack([bridge, mix], "row")',
                    `bridge = CategoryChart([${rows.join(', ')}], "step", [{field: "pnl", name: "P&L", colorBy: "sign", intermediateSumField: "isSubtotal", sumField: "isTotal"}], "P&L attribution by sector", "waterfall", null, [{id: "main", format: "currency", decimals: 0, units: "millions"}])`,
                    `mix = CategoryChart("${artifact}", "sector", [{field: "grossMktVal", name: "Gross value"}], "Gross exposure by sector", "pie", null, [{id: "main", format: "currency", decimals: 0, units: "millions"}])`
                )
            ].join('\n');
        }
    },
    {
        prompt: 'Replay a waterfall whose type a control switches to columns and back.',
        icon: Icon.chartBar(),
        toolRounds: [() => [{name: 'query_positions', input: {groupBy: ['sector'], preview: 20}}]],
        reply: ([{firstRows}]) =>
            [
                'The chart type is a $variable. Pick Columns, or switch the type in the expanded chart, and the sum rows drop out. Pick Waterfall, and they come back.',
                '',
                fence(
                    'root = Stack([kind, bridge])',
                    '$bridgeKind = "waterfall"',
                    'kind = SegmentedControl("bridgeKind", [{value: "waterfall", label: "Waterfall"}, {value: "column", label: "Columns"}], "Chart type", null, $bridgeKind)',
                    `bridge = CategoryChart([${waterfallRows(firstRows).join(', ')}], "step", [{field: "pnl", name: "P&L", colorBy: "sign", intermediateSumField: "isSubtotal", sumField: "isTotal"}], "P&L by sector", $bridgeKind, null, [{id: "main", format: "currency", decimals: 0, units: "millions"}])`
                )
            ].join('\n')
    },
    {
        prompt: 'Replay a live category chart: a select of funds feeds a Query, whose rows feed the chart.',
        icon: Icon.database(),
        toolRounds: [() => [{name: 'query_positions', input: {groupBy: ['fund']}}]],
        reply: ([funds]) => {
            const names = funds.firstRows.map(it => `"${it.fund}"`).join(', ');
            return [
                'The program reads the positions itself. Pick a fund, and the query runs again. Pick a chart type, and the chart follows.',
                '',
                fence(
                    'root = Stack([controls, kpis, chart])',
                    '$fund = "All"',
                    '$kind = "column"',
                    'pnl = Query("query_positions", {groupBy: ["sector"], filter: {fund: $fund}, preview: 20}, {summary: {pnl: 0, positions: 0}, firstRows: []})',
                    'controls = Stack([pick, kind], "row")',
                    `pick = Select("fund", ["All", ${names}], "Fund", null, null, null, $fund)`,
                    'kind = SegmentedControl("kind", [{value: "column", label: "Columns"}, {value: "bar", label: "Bars"}, {value: "line", label: "Line"}], "Chart type", null, $kind)',
                    'kpis = StatCardStrip([{label: "P&L", value: pnl.summary.pnl, format: "currency", decimals: 0}, {label: "Positions", value: pnl.summary.positions}])',
                    'chart = CategoryChart(pnl.firstRows, "sector", [{field: "pnl", name: "P&L", colorBy: "sign"}, {field: "pnlReturn", name: "Return", type: "line", axis: "ret", color: "neutral"}], $fund + ": P&L by sector", $kind, null, [{id: "main", format: "currency", decimals: 0, units: "millions"}, {id: "ret", side: "right", format: "percent", decimals: 1}])'
                )
            ].join('\n');
        }
    },
    {
        prompt: 'Replay category charts that cannot draw: no rows, a bad column, a series of text, repeated categories, too many rows, a pie with two series, and a split past its limit.',
        icon: Icon.experiment(),
        toolRounds: [
            () => [
                {name: 'query_positions', input: {groupBy: ['sector']}},
                {name: 'query_positions', input: {groupBy: ['symbol']}},
                {name: 'query_positions', input: {groupBy: ['sector', 'fund']}},
                {name: 'query_positions', input: {groupBy: ['sector', 'symbol'], limit: 30}}
            ]
        ],
        reply: ([sectors, symbols, funds, sectorSymbols]) =>
            [
                "Each card says why it has nothing to draw. The pie with two series is a mistake the catalog finds in the props, so it shows the kit's fallback, and the inspector lists the reason. The last one draws the first 20 symbols of its split, and says so.",
                '',
                fence(
                    'root = Stack([none, unknown, notNumber, repeated, tooMany, twoSlices, manySplits])',
                    'none = CategoryChart([], "sector", ["pnl"], "No rows")',
                    `unknown = CategoryChart("${sectors.artifact}", "sector", ["profit"], "A column the rows lack")`,
                    `notNumber = CategoryChart("${sectors.artifact}", "pnl", ["sector"], "A series of text")`,
                    `repeated = CategoryChart("${funds.artifact}", "sector", ["pnl"], "A row per sector and fund, with no split")`,
                    `tooMany = CategoryChart("${symbols.artifact}", "symbol", ["pnl"], "${symbols.totalRows} rows by reference, past the cap")`,
                    `twoSlices = CategoryChart("${sectors.artifact}", "sector", ["pnl", "mktVal"], "A pie with two series", "pie")`,
                    `manySplits = CategoryChart("${sectorSymbols.artifact}", "sector", [{field: "pnl", splitBy: "symbol"}], "The top 30 positions, split by symbol")`
                )
            ].join('\n')
    },
    {
        prompt: 'Replay a treemap of the funds, sized by market value and colored by P&L.',
        icon: Icon.treeMap(),
        toolRounds: [() => [{name: 'query_positions', input: {groupBy: ['fund']}}]],
        reply: ([{firstRows}]) =>
            fence(
                'root = Stack([lead, map])',
                'lead = Callout("primary", "Read the colors", "A box is **green** where the fund made money and **red** where it lost.")',
                `map = TreeMap("Funds by market value", [${firstRows
                    .map(
                        ({fund, mktVal, pnl}) =>
                            `{label: "${fund}", value: ${Math.abs(mktVal)}, heat: ${pnl}}`
                    )
                    .join(', ')}], "currency", 0, "P&L", "currency")`
            )
    },
    {
        prompt: 'Replay a position detail: a property table, a labeled separator and the price in its range.',
        icon: Icon.detail(),
        toolRounds: [
            () => [{name: 'query_positions', input: {groupBy: ['symbol'], limit: 1}}],
            ([top]) => [
                {
                    name: 'get_price_history',
                    input: {symbol: top.firstRows[0].symbol, days: 90}
                }
            ]
        ],
        reply: ([top, {summary}]) => {
            const {symbol, pnl, mktVal, positions} = top.firstRows[0],
                {lastClose, change, high, low} = summary;
            return [
                `**${symbol}** is the most profitable symbol. Here is its detail.`,
                '',
                fence(
                    `root = Stack([facts, split, range], "column", "medium", "${symbol}: position detail")`,
                    `facts = PropertyTable([{label: "Symbol", value: "${symbol}"}, {label: "Positions", value: ${positions}}, {label: "Market value", value: ${mktVal}, format: "currency", decimals: 0}, {label: "P&L", value: ${pnl}, format: "currency", decimals: 0, intent: "${intentOf(pnl)}"}, {label: "Last close", value: ${lastClose}, format: "currency"}, {label: "Change, 90 days", value: ${change}, format: "percent", decimals: 1, intent: "${intentOf(change)}"}, {label: "High", value: ${high}, format: "currency"}, {label: "Low", value: ${low}, format: "currency"}, {label: "Hedged", value: true}, {label: "Approver"}], 2)`,
                    'split = Separator("Last close in its 90-day range")',
                    `range = ProgressBar("From the low to the high of 90 days", ${toCents(lastClose - low)}, ${toCents(high - low)})`
                )
            ].join('\n');
        }
    },
    {
        prompt: 'Replay a risk view: sector exposure against a limit, and stat cards with a trend.',
        icon: Icon.shield(),
        toolRounds: [
            () => [
                {
                    name: 'query_positions',
                    input: {groupBy: ['sector'], sortBy: 'mktVal', preview: MAX_BARS}
                },
                {name: 'query_positions', input: {groupBy: ['symbol'], limit: 1}}
            ],
            ([, top]) => [
                {
                    name: 'get_price_history',
                    input: {symbol: top.firstRows[0].symbol, days: 30, preview: 30}
                }
            ]
        ],
        reply: ([sectors, top, prices]) => {
            // The largest exposures first, at most MAX_BARS of them.
            const rows = sectors.firstRows
                    .map(({sector, mktVal}) => ({sector, exposure: Math.round(Math.abs(mktVal))}))
                    .sort((a, b) => b.exposure - a.exposure)
                    .slice(0, MAX_BARS),
                // A limit that the largest sector breaks, and a warning level under it.
                limit = Math.round(Math.max(...rows.map(it => it.exposure)) * 0.9),
                warnAt = Math.round(limit * 0.8),
                closes = (prices.firstRows ?? []).map(it => toCents(it.close)),
                {symbol} = top.firstRows[0];
            return [
                'Exposure by sector against one limit, with the warning level marked on each bar.',
                '',
                fence(
                    'root = Stack([kpis, split, bars], "column", "medium", "Risk view")',
                    `kpis = StatCardStrip([{label: "Gross exposure", value: ${Math.round(Math.abs(sectors.summary.mktVal))}, format: "currency", decimals: 0}, {label: "P&L", value: ${sectors.summary.pnl}, format: "currency", decimals: 0, intent: "${intentOf(sectors.summary.pnl)}"}, {label: "${symbol} close", value: ${prices.summary.lastClose}, format: "currency", delta: ${prices.summary.change}, deltaFormat: "percent", deltaLabel: "30 days", trend: [${closes.join(', ')}]}])`,
                    `split = Separator("Exposure against a limit of ${(limit / 1e6).toFixed(1)}M")`,
                    `bars = Stack([${rows.map((_, idx) => `bar${idx + 1}`).join(', ')}])`,
                    ...rows.map(
                        ({sector, exposure}, idx) =>
                            `bar${idx + 1} = ProgressBar("${sector}", ${exposure}, ${limit}, "currency", "${exposure > limit ? 'danger' : exposure > warnAt ? 'warning' : 'success'}", ${warnAt})`
                    )
                )
            ].join('\n');
        }
    },
    {
        prompt: 'Replay the new display parts: property tables, progress bars and stat cards with trends.',
        icon: Icon.gift(),
        reply: () =>
            [
                'Each new part, with made-up values, for a quick look.',
                '',
                fence(
                    'root = Stack([kpis, plain, order, labeled, tables, limits, bars, inRow])',
                    'kpis = StatCardStrip([{label: "Revenue", value: 2483960, format: "currency", decimals: 0, delta: 0.042, deltaFormat: "percent", deltaLabel: "vs. last month", trend: [101, 103, 102, 106, 109, 107, 113, 111, 116, 118]}, {label: "Orders", value: 18375, trend: [310, 342, 298, 365, 401, 388, 420, 395, 441, 467]}, {label: "Returns", value: 87412, delta: 0.093, deltaFormat: "percent", deltaLabel: "vs. last month", invert: true, trend: [118, 116, 117, 112, 113, 108, 109, 104, 105, 101]}, {label: "On time", value: 0.964, format: "percent", decimals: 1}])',
                    'plain = Separator()',
                    'order = Card([facts], "Order 48211, filled at 09:30")',
                    'facts = PropertyTable([{label: "Client", value: "Winter Star"}, {label: "Side", value: "Buy", intent: "primary"}, {label: "Quantity", value: 12500}, {label: "Price", value: 141.8, format: "currency"}, {label: "Notional", value: 1772500, format: "currency", decimals: 0}, {label: "Slippage", value: -0.0012, format: "percent", decimals: 2, intent: "danger"}, {label: "Confirmed", value: true}, {label: "Approver"}, {label: "Settlement instructions", value: "Deliver against payment to the account of record, on the second business day after the trade date."}], 2)',
                    'labeled = Separator("Two tables in a row")',
                    'tables = Stack([client, settlement], "row")',
                    'client = PropertyTable([{label: "Client", value: "Winter Star"}, {label: "Tier", value: 1}, {label: "Region", value: "EMEA"}, {label: "On watchlist", value: false}], 1)',
                    'settlement = PropertyTable([{label: "Trade date", value: "2026-11-20"}, {label: "Settles", value: "2026-11-24"}, {label: "Custodian", value: "Red River Trust"}, {label: "Status", value: "Pending", intent: "warning"}], 1)',
                    'limits = Separator("Limits and progress")',
                    'bars = Stack([bar1, bar2, bar3, bar4, bar5])',
                    'bar1 = ProgressBar("Technology", 412, 500, "currency", "warning", 450)',
                    'bar2 = ProgressBar("Energy", 180, 500, "currency", "success", 450)',
                    'bar3 = ProgressBar("Financials", 530, 500, "currency", "danger", 450)',
                    'bar4 = ProgressBar("Import", 0.62, 1, "percent")',
                    'bar5 = ProgressBar("A long label for the share of orders that shipped on time", 7, 12)',
                    'inRow = Stack([left, between, right], "row")',
                    'left = Markdown("Left of a separator in a row.")',
                    'between = Separator()',
                    'right = Markdown("Right of it.")'
                )
            ].join('\n')
    },
    {
        prompt: 'Replay each display component on its own: callouts, badges, a separator, a card, a tab container, a treemap and stat cards.',
        icon: Icon.layout(),
        reply: () =>
            fence(
                'root = Stack([note, ok, warn, bad, plain, rule1, tags, rule2, group, views, map, kpis])',
                'note = Callout("primary", "A note", "Takes **bold**, *italics* and [a link](https://xh.io). This sentence runs long, to show how the text of a callout wraps in a narrow chat.")',
                'ok = Callout("success", "Reconciled", "All **9 sectors** tie out to the ledger.")',
                'warn = Callout("warning", "Limit breach", "VaR is **12% over** its limit on the Rates desk.")',
                'bad = Callout("danger", null, "The price feed is down. This callout has no title.")',
                'plain = Callout("none", "Neutral", "The none intent has no icon and no tint.")',
                'rule1 = Separator()',
                'tags = Stack([tag1, tag2, tag3, tag4, tag5, tag6, tag7, tag8, tag9, tag10, tag11, tag12], "row", "small")',
                'tag1 = Badge("Tier 1", "success")',
                'tag2 = Badge("USD")',
                'tag3 = Badge("Watchlist", "warning")',
                'tag4 = Badge("Breach", "danger")',
                'tag5 = Badge("Rates", "primary")',
                'tag6 = Badge("A neutral badge with a longer label")',
                'tag7 = Badge("Emerging Markets")',
                'tag8 = Badge("Hedged", "success")',
                'tag9 = Badge("Illiquid", "warning")',
                'tag10 = Badge("Restricted", "danger")',
                'tag11 = Badge("Model: Beckett", "primary")',
                'tag12 = Badge("Reviewed")',
                'rule2 = Separator()',
                'group = Card([groupText], "A card", "primary", true)',
                'groupText = Markdown("A bordered group under a title. Click the title to collapse it.")',
                'views = TabContainer([first, second], ["First tab", "Second tab"])',
                'first = Markdown("The content of the first tab.")',
                'second = Markdown("The second tab is taller.\\n\\nIt has a second paragraph, so the tabs grow when it shows.\\n\\nAnd a third.")',
                'map = TreeMap("Exposure by desk", [{label: "Rates", value: 4200000, heat: 0.012}, {label: "Credit", value: 2600000, heat: -0.008}, {label: "FX", value: 1100000}, {label: "Equities", value: 1900000, heat: 0.031}, {label: "Commodities", value: 700000, heat: -0.022}], "currency", 0, "Day change", "percent")',
                'kpis = StatCardStrip([{label: "Revenue", value: 1250000, format: "currency", decimals: 0, delta: 0.042, deltaFormat: "percent", deltaLabel: "vs Q2"}, {label: "Costs", value: 830000, format: "currency", decimals: 0, delta: 0.08, deltaFormat: "percent", deltaLabel: "vs Q2", invert: true}, {label: "Margin", value: 0.184, format: "percent", delta: -0.012, deltaLabel: "vs Q2"}, {label: "Open issues", value: 7, intent: "warning"}, {label: "Breaches", value: 2, intent: "danger"}])'
            )
    },
    {
        prompt: 'Replay nested layouts: a tab container in a card, a chart and a treemap in tabs, a tab container in a row, and a collapsed card.',
        icon: Icon.treeList(),
        reply: () =>
            fence(
                'root = Stack([inSection, row, hidden, more])',
                'inSection = Card([views], "A tab container in a card", null, true)',
                'views = TabContainer([trend, mix, rows], ["Chart", "Treemap", "Data"])',
                `trend = ${REVENUE_CHART}`,
                'mix = TreeMap("Revenue by region", [{label: "Americas", value: 310000, heat: 0.06}, {label: "EMEA", value: 205000, heat: -0.02}, {label: "APAC", value: 103000, heat: 0.11}], "currency", 0, "Growth", "percent")',
                'rows = Grid("Revenue by month", [{field: "month"}, {field: "revenue", type: "number", format: "currency", decimals: 0}], null, [{month: "Jan", revenue: 182000}, {month: "Feb", revenue: 205000}, {month: "Mar", revenue: 231000}])',
                'row = Stack([side, rule, facts], "row")',
                'side = TabContainer([summary, detail], ["Summary", "Detail"])',
                'summary = Markdown("A tab container in a row stack shares the width with its siblings.")',
                'detail = Chart("A chart in a later tab", "line", {categories: ["Jan", "Feb", "Mar"]}, null, [{name: "Margin", data: [0.16, 0.17, 0.184]}])',
                'rule = Separator()',
                'facts = StatCardStrip([{label: "Revenue", value: 618000, format: "currency", decimals: 0}, {label: "Margin", value: 0.184, format: "percent"}])',
                'hidden = Card([late], "Starts collapsed, with a chart inside", "warning", true, true)',
                `late = ${REVENUE_CHART}`,
                'more = Card([moreText], "A second collapsed card", null, true, true)',
                'moreText = Markdown("Several collapsible cards in a column read as an accordion.")'
            )
    },
    {
        prompt: 'Replay edge cases: treemaps with no heat, flat heat and no values, and tabs with long titles.',
        icon: Icon.experiment(),
        reply: () =>
            fence(
                'root = Stack([maps, zero, marked, wide])',
                'maps = Stack([noHeat, flatHeat], "row")',
                'noHeat = TreeMap("No heat", [{label: "Rates", value: 40}, {label: "Credit", value: 25}, {label: "FX", value: 20}])',
                'flatHeat = TreeMap("All heats zero", [{label: "Rates", value: 3, heat: 0}, {label: "Credit", value: 2, heat: 0}])',
                'zero = TreeMap("All values zero", [{label: "Rates", value: 0}, {label: "Credit", value: 0}])',
                'marked = TreeMap("Labels with < and &", [{label: "R&D <core>", value: 4200000, heat: 0.012}, {label: "P&L \\"desk\\"", value: 2600000, heat: -0.008}, {label: "<b>bold?</b>", value: 1100000, heat: 0.03}], "currency", 0, "Day change", "percent")',
                'wide = TabContainer([t1, t2, t3, t4, t5, t6], ["North America and the Caribbean", "Europe, the Middle East and Africa", "Asia Pacific excluding Japan", "Latin America", "Japan", "Rest of the world"])',
                't1 = Markdown("Six tabs with long titles. The switcher must reach every one.")',
                't2 = Markdown("Europe, the Middle East and Africa.")',
                't3 = Markdown("Asia Pacific excluding Japan.")',
                't4 = Markdown("Latin America.")',
                't5 = Markdown("Japan.")',
                `t6 = ${REVENUE_CHART}`
            )
    },
    {
        prompt: 'Replay charts whose names, categories and titles hold &, < and quotes.',
        icon: Icon.code(),
        reply: () =>
            fence(
                'root = Stack([columns, pie, link])',
                'columns = Chart("P&L by desk: R&D & \\"Ops\\"", "column", {categories: ["R&D", "<Ops>", "Sales & \\"Mktg\\"", "A<B"], title: "Desk & <team>"}, {title: "P&L <USD> & \\"net\\"", format: "currency", decimals: 0}, [{name: "P&L", data: [182000, -45000, 231000, 12000]}, {name: "Fees & <costs>", data: [-20000, -8000, -31000, -2000]}])',
                'pie = Chart("Mix", "pie", null, null, [{name: "Weight & <share>", data: [["R&D", 0.42], ["<Ops>", 0.18], ["Sales & \\"Mktg\\"", 0.4]]}])',
                'link = Chart("Names that look like markup", "line", {categories: ["Jan", "Feb", "Mar"]}, null, [{name: "<a href=\\"https://example.com\\">x</a>", data: [1, 3, 2]}, {name: "<img src=x onerror=alert(1)>", data: [2, 1, 3]}])'
            )
    },
    {
        prompt: 'Replay an interactive filter: inputs bound to $variables, with no model call.',
        icon: Icon.filter(),
        reply: () =>
            [
                'Change an input. The text, the stat cards and the chart follow, and no message is sent.',
                '',
                fence(
                    'root = Stack([controls, flags, note, kpis, trend])',
                    '$region = "emea"',
                    '$net = false',
                    'controls = Stack([pick, segments], "row")',
                    'pick = Select("region", [{value: "emea", label: "EMEA"}, {value: "apac", label: "APAC"}, {value: "amer", label: "Americas"}], "Region, as a select", null, null, null, $region)',
                    'segments = SegmentedControl("regionSegments", [{value: "emea", label: "EMEA"}, {value: "apac", label: "APAC"}, {value: "amer", label: "Americas"}], "Region, as segments", null, $region)',
                    'flags = Stack([net, netBox], "row")',
                    'net = SwitchInput("net", "Net of costs, as a switch", $net)',
                    'netBox = Checkbox("netBox", "Net of costs, as a checkbox", $net)',
                    'note = Markdown("Showing **" + ($region == "apac" ? "Asia Pacific" : ($region == "amer" ? "the Americas" : "Europe, the Middle East and Africa")) + "**, " + ($net ? "net of costs." : "gross."))',
                    'kpis = StatCardStrip([{label: "Revenue", value: ($region == "apac" ? 103000 : ($region == "amer" ? 310000 : 205000)) - ($net ? 40000 : 0), format: "currency", decimals: 0}, {label: "Basis", value: $net ? "Net" : "Gross"}])',
                    'trend = Chart("Monthly revenue: " + $region, "column", {categories: ["Jan", "Feb", "Mar"]}, {title: "USD", format: "currency", decimals: 0}, [{name: $net ? "Net revenue" : "Revenue", data: $region == "apac" ? [30000, 35000, 38000] : ($region == "amer" ? [95000, 104000, 111000] : [61000, 70000, 74000])}])'
                )
            ].join('\n')
    },
    {
        prompt: 'Replay a live query: a select and segments feed a Query, which fills a grid and a chart.',
        icon: Icon.database(),
        reply: () =>
            [
                'The program reads the positions itself. Change the sector or the sort, and the query runs again. Each call shows under Calls in the inspector.',
                '',
                fence(
                    'root = Stack([controls, totals, table, bars, refresh])',
                    '$sector = "Technology"',
                    '$sort = "pnl"',
                    'positions = Query("query_positions", {groupBy: ["region"], filter: {sector: $sector}, sortBy: $sort, preview: 10}, {summary: {pnl: 0, mktVal: 0, positions: 0}, firstRows: []})',
                    'controls = Stack([pickSector, pickSort], "row")',
                    'pickSector = Select("sector", ["All", "Technology", "Energy", "Financials", "Healthcare", "Utilities"], "Sector", null, null, null, $sector)',
                    'pickSort = SegmentedControl("sort", [{value: "pnl", label: "P&L"}, {value: "mktVal", label: "Market value"}, {value: "positions", label: "Positions"}], "Sort by", null, $sort)',
                    'totals = StatCardStrip([{label: "P&L", value: positions.summary.pnl, format: "currency", decimals: 0}, {label: "Market value", value: positions.summary.mktVal, format: "currency", decimals: 0}, {label: "Positions", value: positions.summary.positions}])',
                    'table = Grid($sector + " by region", [{field: "region"}, {field: "pnl", headerName: "P&L", type: "number", format: "currency", decimals: 0}, {field: "mktVal", headerName: "Mkt Value", type: "number", format: "currency", decimals: 0}, {field: "positions", type: "number"}], null, positions.firstRows)',
                    'bars = Chart("P&L by region", "bar", {categories: positions.firstRows.region}, {format: "currency", decimals: 0}, [{name: "P&L", data: positions.firstRows.pnl}])',
                    'refresh = Button("Run the query again", @Run(positions))'
                )
            ].join('\n')
    },
    {
        prompt: 'Replay the query limits: five programs in one reply, one of them with nine queries.',
        icon: Icon.stopwatch(),
        reply: () =>
            [
                'Only the first three programs of a reply run queries, and a program with more than eight runs none. The Calls tab shows which calls started.',
                '',
                queryProgram('sector'),
                '',
                fence(
                    'root = Stack([lead])',
                    ...['sector', 'region', 'fund', 'model', 'trader', 'symbol'].map(
                        (dim, idx) =>
                            `q${idx + 1} = Query("query_positions", {groupBy: ["${dim}"], limit: ${idx + 1}}, {summary: {positions: 0}})`
                    ),
                    'q7 = Query("query_trades", {limit: 7}, {summary: {trades: 0}})',
                    'q8 = Query("query_trades", {limit: 8}, {summary: {trades: 0}})',
                    'q9 = Query("query_trades", {limit: 9}, {summary: {trades: 0}})',
                    'lead = StatCardStrip([{label: "Program 2: nine queries", value: q1.summary.positions + q2.summary.positions + q3.summary.positions + q4.summary.positions + q5.summary.positions + q6.summary.positions + q7.summary.trades + q8.summary.trades + q9.summary.trades}])'
                ),
                '',
                queryProgram('region'),
                '',
                queryProgram('fund'),
                '',
                queryProgram('trader')
            ].join('\n')
    },
    {
        prompt: 'Replay a form with every input and its rules, sent with a button.',
        icon: Icon.edit(),
        reply: () =>
            [
                'Fill the form in. The button checks every field, then sends the values as a message.',
                '',
                fence(
                    'root = Stack([form])',
                    'form = Form([client, note, quantity, side, tags, settle, flags, send], "New order ticket")',
                    'client = TextInput("client", "Client", "Client name", {required: true, minLength: 3, maxLength: 30})',
                    'note = TextArea("note", "Note", "Anything the desk should know?", {maxLength: 60})',
                    'quantity = NumberInput("quantity", "Quantity", "1 to 1,000", {required: true, min: 1, max: 1000})',
                    'side = Select("side", [{value: "buy", label: "Buy"}, {value: "sell", label: "Sell"}], "Side", "Pick a side", null, {required: true})',
                    'tags = Select("tags", ["Urgent", "Hedged", "Block", "Algo"], "Tags", "Any tags", true)',
                    'settle = DateInput("settle", "Settle date", {required: true, min: "2026-11-01", max: "2026-12-31"})',
                    'flags = Stack([confirmed, live], "row")',
                    'confirmed = Checkbox("confirmed", "Client confirmed")',
                    'live = SwitchInput("live", "Use live prices", true)',
                    'send = Button("Send ticket", @ToAssistant("Check this order ticket and read it back to me."), "primary")'
                )
            ].join('\n')
    },
    {
        prompt: 'Replay a radio input, a slider and a range slider, each bound to a $variable.',
        icon: Icon.options(),
        reply: () =>
            [
                'Pick a choice or drag a handle. The line under each group reads the values back, and no message is sent until the button.',
                '',
                fence(
                    'root = Stack([form, echo, inRow, rowEcho])',
                    '$priority = "normal"',
                    '$risk = 4',
                    '$band = [25, 75]',
                    '$share = 0.25',
                    '$lots = 5',
                    'form = Form([priority, risk, band, send], "Order limits")',
                    'priority = RadioInput("priority", [{value: "low", label: "Low"}, {value: "normal", label: "Normal"}, {value: "high", label: "High"}, {value: "urgent", label: "Urgent, with a long label that wraps in a narrow chat"}], "Priority", {required: true}, $priority)',
                    'risk = Slider("risk", 0, 10, "Risk level", 1, null, null, $risk)',
                    'band = Slider("band", 0, 100, "Price band, as a range", 5, "currency", true, $band)',
                    'send = Button("Send limits", @ToAssistant("Read these order limits back to me."), "primary")',
                    'echo = Markdown("Priority **" + $priority + "**, risk **" + $risk + "** of 10, band **" + $band[0] + "** to **" + $band[1] + "**.")',
                    'inRow = Stack([share, lots], "row")',
                    'share = Slider("share", 0, 1, "Share, as a percent", 0.05, "percent", null, $share)',
                    'lots = RadioInput("lots", [1, 5, 10, 25], "Lot size, from numbers", null, $lots)',
                    'rowEcho = Markdown("Share **" + $share + "**, lot size **" + $lots + "**.")'
                )
            ].join('\n')
    },
    {
        prompt: 'Replay buttons and actions: set, reset, a multi-step action, and actions that cannot run.',
        icon: Icon.bolt(),
        reply: () =>
            fence(
                'root = Stack([status, steps, finish, refused])',
                '$step = 1',
                '$name = "draft"',
                'saved = Mutation("save_region", {name: $name})',
                'status = Callout("primary", "State", "Step **" + $step + "** of 3. Name: **" + $name + "**.")',
                'steps = Stack([next, back, reset], "row")',
                'next = Button("Next step", @Set($step, $step + 1), "primary")',
                'back = Button("Back", @Set($step, $step - 1))',
                'reset = Button("Reset", @Reset($step, $name))',
                'finish = Stack([rename, done], "row")',
                'rename = TextInput("name", "Name", null, null, $name)',
                'done = Button("Finish and send", Action([@Set($step, 3), @ToAssistant("Finished at step " + $step, {step: $step, name: $name})]), "success")',
                'refused = Stack([save, site, twice], "row")',
                'save = Button("Save, by a mutation", @Run(saved), "danger")',
                'site = Button("Open a site", @OpenUrl("https://xh.io"))',
                'twice = Button("Send two messages", Action([@ToAssistant("One"), @ToAssistant("Two")]))'
            )
    },
    {
        prompt: 'Replay form controls in a row, in a card and in a tab container.',
        icon: Icon.layout(),
        reply: () =>
            fence(
                'root = Stack([inRow, inSection, inTabs])',
                'inRow = Stack([rowText, rowNumber, rowSelect, rowButton], "row")',
                'rowText = TextInput("rowText", "Text", "In a row")',
                'rowNumber = NumberInput("rowNumber", "Number", null, {min: 0, max: 10})',
                'rowSelect = Select("rowSelect", ["One", "Two", "Three"], "Select")',
                'rowButton = Button("Go", @ToAssistant("Go"))',
                'inSection = Card([sectionForm], "Inputs in a card", null, true)',
                'sectionForm = Form([sectionDate, sectionMulti, sectionPeriod, sectionSubmit], "A form in a card")',
                'sectionDate = DateInput("sectionDate", "Date", {required: true})',
                'sectionMulti = Select("sectionMulti", ["Alpha", "Beta", "Gamma", "Delta", "Epsilon", "Zeta"], "Multi select", "Pick any", true)',
                'sectionPeriod = SegmentedControl("sectionPeriod", ["Day", "Week", "Month"], "Period", null, "Week")',
                'sectionSubmit = Button("Submit", @ToAssistant("Submit the form in the card."), "primary")',
                'inTabs = TabContainer([tabOne, tabTwo], ["Inputs", "More inputs"])',
                'tabOne = Stack([tabNote, tabAgree])',
                'tabNote = TextArea("tabNote", "Note", "A short note")',
                'tabAgree = Checkbox("tabAgree", "Agree")',
                'tabTwo = Stack([tabLive, tabDate, tabSelect])',
                'tabLive = SwitchInput("tabLive", "Live")',
                'tabDate = DateInput("tabDate", "Another date")',
                'tabSelect = Select("tabSelect", ["Red", "Green", "Blue", "Cyan", "Magenta", "Yellow", "Black", "White"], "A select at the bottom of the reply")'
            )
    },
    {
        prompt: 'Replay programs that the safety gate refuses, beside one that runs.',
        icon: Icon.shieldCheck(),
        reply: () =>
            [
                'The kit measures each program before it reads it. The first three programs below break a rule, and each shows one message that says why. The last one runs.',
                '',
                '**Statements that refer to each other in a circle:**',
                '',
                fence(
                    'root = Stack([first])',
                    'first = Stack([second])',
                    'second = Stack([first])'
                ),
                '',
                '**An `@Each` whose variable is not in quotes:**',
                '',
                fence(
                    'root = Stack([list])',
                    'desks = [{name: "Rates", pnl: 4200000}, {name: "Credit", pnl: -2600000}]',
                    'list = Stack(@Each(desks, desk, Markdown(desk.name)))'
                ),
                '',
                '**A chain that doubles with each line, past the size budget:**',
                '',
                fence(
                    'root = Stack([level1, level1])',
                    ...Array.from(
                        {length: 17},
                        (_, idx) => `level${idx + 1} = Stack([level${idx + 2}, level${idx + 2}])`
                    ),
                    'level18 = Markdown("One of 262,144 copies.")'
                ),
                '',
                '**The same `@Each`, with its variable in quotes:**',
                '',
                fence(
                    'root = Stack([cards])',
                    'desks = [{name: "Rates", pnl: 4200000}, {name: "Credit", pnl: -2600000}, {name: "FX", pnl: 1100000}]',
                    'cards = Stack(@Each(desks, "desk", RecordCard(desk.name, "Desk", [{label: "P&L", value: desk.pnl, format: "currency", decimals: 0}])), "row")'
                )
            ].join('\n')
    },
    {
        prompt: 'Replay slips a model can make: some the format corrects, some it reports.',
        icon: Icon.warning(),
        reply: () =>
            [
                'Each slip below shows in the inspector.',
                '',
                fence(
                    'root = Stack([lead, row, gauge, margin, card])',
                    'lead = Markdown("Five slips: a named argument, an unknown component, a bad value, one action where a list goes, and an unused statement.")',
                    // Named arguments: the format reports the element, as its arguments would shift.
                    'row = Stack([one, two], direction: "row")',
                    'one = Markdown("One")',
                    'two = Markdown("Two")',
                    // A component that the catalog lacks.
                    'gauge = Gauge("Load", 0.7)',
                    // A value outside the schema of a prop: the parser drops it.
                    'margin = StatCardStrip([{label: "Margin", value: 0.184, format: "ratio"}])',
                    // One action where the prop takes a list: read as a list of one.
                    'card = RecordCard("Acme Corp", null, [{label: "Exposure", value: 4200000, format: "currency", decimals: 0}], @ToAssistant("Tell me more about Acme Corp."))',
                    // A statement that the root never reaches.
                    'note = Markdown("No statement uses this one.")'
                )
            ].join('\n')
    }
];

/** The scenarios as suggestions for the replay page's empty chat. */
export const OPEN_UI_REPLAY_SUGGESTIONS: ChatSuggestion[] = OPEN_UI_REPLAY_SCENARIOS.map(
    ({prompt, icon}) => ({text: prompt, icon})
);

//------------------
// Implementation
//------------------
const REVENUE_CHART =
    'Chart("Monthly revenue", "column", {categories: ["Jan", "Feb", "Mar"]}, {title: "USD", format: "currency", decimals: 0}, [{name: "Revenue", data: [182000, 205000, 231000]}])';

/** A small program with one query, which totals the positions by the given dimension. */
function queryProgram(dim: string): string {
    return fence(
        'root = Stack([total])',
        `q = Query("query_positions", {groupBy: ["${dim}"]}, {summary: {groups: 0, positions: 0}})`,
        `total = StatCardStrip([{label: "Groups by ${dim}", value: q.summary.groups}, {label: "Positions", value: q.summary.positions}])`
    );
}

// Most bars that the risk view shows, one progress bar per sector.
const MAX_BARS = 12;

// The rows of a waterfall of P&L by sector: the gains, then the losses, each with a subtotal,
// then the total. The chart sums them.
function waterfallRows(sectors: PlainObject[]): string[] {
    const step = (it: PlainObject) => `{step: "${it.sector}", pnl: ${Math.round(it.pnl)}}`;
    return [
        ...sectors.filter(it => it.pnl >= 0).map(step),
        '{step: "Gains", isSubtotal: true}',
        ...sectors.filter(it => it.pnl < 0).map(step),
        '{step: "Losses", isSubtotal: true}',
        '{step: "Net P&L", isTotal: true}'
    ];
}

// Two days of rows for each symbol, as an index from 100, for a split with more values than a
// chart draws.
function splitRows(symbols: PlainObject[]): string {
    return symbols
        .flatMap((it, idx) => [
            `{day: "2026-01-05", symbol: "${it.symbol}", index: 100}`,
            `{day: "2026-01-06", symbol: "${it.symbol}", index: ${100 + idx}}`
        ])
        .join(', ');
}

/** The intent that colors a signed figure. */
function intentOf(value: number): string {
    return value < 0 ? 'danger' : 'success';
}

/** A price rounded to the cent, as a program should hold it. */
function toCents(value: number): number {
    return Math.round(value * 100) / 100;
}

/** Statements as a fenced program, as the format's prompt asks a model to write one. */
function fence(...statements: string[]): string {
    return ['```openui-lang', ...statements, '```'].join('\n');
}
