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
                    `totals = StatCardStrip([{label: "P&L", value: ${summary.pnl}, format: {name: "millions", prefix: "$", precision: 1, label: true}}, {label: "Market value", value: ${summary.mktVal}, format: {name: "millions", prefix: "$", precision: 1, label: true}}, {label: "Sectors", value: ${summary.groups}}])`,
                    'charts = Stack([pnlChart, valueChart], "row")',
                    `pnlChart = CategoryChart("${artifact}", "sector", [{field: "pnl", name: "P&L", colorBy: "sign"}], "P&L by sector", "column", null, [{id: "main", format: {name: "millions", prefix: "$", precision: 1, label: true}}])`,
                    `valueChart = CategoryChart("${artifact}", "sector", [{field: "mktVal", name: "Market value"}], "Market value by sector", "bar", null, [{id: "main", format: {name: "millions", prefix: "$", precision: 1, label: true}}])`,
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
                        `${names[idx]} = RecordCard("${fund}", "Fund", [{label: "P&L", value: ${pnl}, format: "pnl"}, {label: "Market value", value: ${mktVal}, format: {name: "millions", prefix: "$", precision: 1, label: true}}, {label: "Positions", value: ${positions}}], [@ToAssistant("Show the worst symbols of ${fund}.", {fund: "${fund}"})])`
                )
            );
        }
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
                    `stats = StatCardStrip([{label: "Last close", value: ${lastClose}, format: {name: "price", prefix: "$"}, delta: ${change}, deltaFormat: {name: "percent", precision: 1, withPlusSign: true}, deltaLabel: "over the period"}, {label: "High", value: ${high}, format: {name: "price", prefix: "$"}}, {label: "Low", value: ${low}, format: {name: "price", prefix: "$"}}])`,
                    `chart = TimeSeriesChart("${artifact}", "day", [{field: "close", name: "Close", pane: "price"}, {field: "change", name: "Daily change", type: "column", pane: "change", colorBy: "sign", excludeFromRebase: true}, {field: "volume", name: "Volume", type: "column", pane: "volume", color: "neutral", excludeFromRebase: true}], "${symbol} close, daily change and volume", "1y", null, [{id: "price", size: 3}, {id: "change", size: 1}, {id: "volume", size: 1}], [{id: "price", pane: "price", format: {name: "price", prefix: "$"}}, {id: "change", pane: "change", format: {name: "number", precision: 2, withPlusSign: true}}, {id: "volume", pane: "volume", format: {name: "thousands", precision: 0, label: true}}], [{value: ${high}, axis: "price", label: "Period high", color: "positive", dashStyle: "dash"}, {value: ${low}, axis: "price", label: "Period low", color: "negative", dashStyle: "dash"}], null, [{date: "${year}-01-01", label: "Start of ${year}"}])`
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
                    'kpis = StatCardStrip([{label: "Last close", value: prices.summary.lastClose, format: {name: "price", prefix: "$"}, delta: prices.summary.change, deltaFormat: {name: "percent", precision: 1, withPlusSign: true}, deltaLabel: "250 days"}, {label: "High", value: prices.summary.high, format: {name: "price", prefix: "$"}}, {label: "Low", value: prices.summary.low, format: {name: "price", prefix: "$"}}])',
                    'chart = TimeSeriesChart(prices.firstRows, "day", [{field: "close", name: "Close"}], $symbol + ": daily close", $range)'
                )
            ].join('\n');
        }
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
                    `bridge = CategoryChart([${rows.join(', ')}], "step", [{field: "pnl", name: "P&L", colorBy: "sign", intermediateSumField: "isSubtotal", sumField: "isTotal"}], "P&L attribution by sector", "waterfall", null, [{id: "main", format: {name: "millions", prefix: "$", precision: 1, label: true}}])`,
                    `mix = CategoryChart("${artifact}", "sector", [{field: "grossMktVal", name: "Gross value"}], "Gross exposure by sector", "pie", null, [{id: "main", format: {name: "millions", prefix: "$", precision: 1, label: true}}])`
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
                    'root = Stack([kpis, breach, split, bars], "column", "medium", "Risk view")',
                    `kpis = StatCardStrip([{label: "Gross exposure", value: ${Math.round(Math.abs(sectors.summary.mktVal))}, format: {name: "millions", prefix: "$", precision: 1, label: true}}, {label: "P&L", value: ${sectors.summary.pnl}, format: "pnl", intent: "${intentOf(sectors.summary.pnl)}"}, {label: "${symbol} close", value: ${prices.summary.lastClose}, format: {name: "price", prefix: "$"}, delta: ${prices.summary.change}, deltaFormat: {name: "percent", precision: 1, withPlusSign: true}, deltaLabel: "30 days", trend: [${closes.join(', ')}]}])`,
                    'breach = Stack([breachIcon, breachText], "row", "small")',
                    'breachIcon = Icon("warning", "danger", null, "Over the limit")',
                    `breachText = Markdown("**${rows[0].sector}** is over the limit.")`,
                    `split = Separator("Exposure against a limit of $${(limit / 1e6).toFixed(1)}m")`,
                    `bars = Stack([${rows.map((_, idx) => `bar${idx + 1}`).join(', ')}])`,
                    ...rows.map(
                        ({sector, exposure}, idx) =>
                            `bar${idx + 1} = ProgressBar("${sector}", ${exposure}, ${limit}, {name: "millions", prefix: "$", precision: 1, label: true}, "${exposure > limit ? 'danger' : exposure > warnAt ? 'warning' : 'success'}", ${warnAt})`
                    )
                )
            ].join('\n');
        }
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
        prompt: 'Replay buttons and actions: set, reset and a multi-step action.',
        icon: Icon.bolt(),
        reply: () =>
            fence(
                'root = Stack([status, steps, finish])',
                '$step = 1',
                '$name = "draft"',
                'status = Callout("primary", "State", "Step **" + $step + "** of 3. Name: **" + $name + "**.")',
                'steps = Stack([next, back, reset], "row")',
                'next = Button("Next step", @Set($step, $step + 1), "primary")',
                'back = Button("Back", @Set($step, $step - 1))',
                'reset = Button("Reset", @Reset($step, $name))',
                'finish = Stack([rename, done], "row")',
                'rename = TextInput("name", "Name", null, null, $name)',
                'done = Button("Finish and send", Action([@Set($step, 3), @ToAssistant("Finished at step " + $step, {step: $step, name: $name})]), "success")'
            )
    }
];

/** The scenarios as suggestions for the replay page's empty chat. */
export const OPEN_UI_REPLAY_SUGGESTIONS: ChatSuggestion[] = OPEN_UI_REPLAY_SCENARIOS.map(
    ({prompt, icon}) => ({text: prompt, icon})
);

//------------------
// Implementation
//------------------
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
