// The replay page is the lab's fixed bench: a reader trusts that its scripted programs are
// valid, so that anything odd on screen is the kit's doing. These check each program against
// the lab's catalog.
import {ChatMessage} from '@xh/hoist-chat-kit/core';
import type {PlainObject} from '@xh/hoist/core';
import {describe, expect, it} from 'vitest';
import {createOpenUiLabCatalog} from './OpenUiLabCatalog';
import {inspectOpenUiMessage} from './OpenUiProgramReport';
import type {OpenUiReplayScenario} from './OpenUiReplay';
import {OPEN_UI_REPLAY_SCENARIOS} from './OpenUiReplay';

const catalog = createOpenUiLabCatalog();

// What the data tools return, in the shape each scenario reads: totals of positions with their
// first rows, and a price history.
const POSITIONS = {
        artifact: 'positions-1',
        summary: {groups: 2, positions: 4, pnl: -230, mktVal: 5700},
        // More rows than any component takes, so a scenario must cap what it shows.
        firstRows: Array.from({length: 14}, (_, idx) => ({
            symbol: `SYM${idx}`,
            fund: `Fund ${idx}`,
            sector: `Sector ${idx}`,
            pnl: idx % 2 ? -290 - idx : 60 + idx,
            mktVal: idx % 2 ? -4200 - idx : 1500 + idx,
            positions: 2 + idx
        }))
    },
    PRICES = {
        artifact: 'prices-2',
        summary: {
            symbol: 'AAA',
            from: '2026-01-05',
            to: '2026-01-07',
            lastClose: 15,
            change: 0.5,
            high: 16,
            low: 9,
            avgVolume: 2000
        },
        firstRows: [
            {day: '2026-01-05', close: 10},
            {day: '2026-01-06', close: 12},
            {day: '2026-01-07', close: 15}
        ]
    },
    COMPARE = {
        artifact: 'compare-3',
        totalRows: 2500,
        summary: {
            symbols: 2,
            from: '2026-01-05',
            to: '2026-01-06',
            best: 'SYM0',
            bestChange: 0.2,
            worst: 'SYM1',
            worstChange: -0.1
        },
        firstRows: [
            {day: '2026-01-05', symbol: 'SYM0', close: 10, volume: 1000},
            {day: '2026-01-05', symbol: 'SYM1', close: 20, volume: 500},
            {day: '2026-01-06', symbol: 'SYM0', close: 12, volume: 900},
            {day: '2026-01-06', symbol: 'SYM1', close: 18, volume: 700}
        ]
    };

const TOOL_OUTPUTS: Record<string, PlainObject> = {
    get_price_history: PRICES,
    compare_prices: COMPARE
};

const SLIPS_PROMPT = 'Replay slips a model can make: some the format corrects, some it reports.',
    GATE_PROMPT = 'Replay programs that the safety gate refuses, beside one that runs.',
    PANES_PROMPT =
        'Replay a time series chart of the most profitable symbol: price, daily change and volume in three panes.',
    COMPARE_PROMPT =
        'Replay a comparison of the four most profitable symbols, rebased to percent and split by symbol.',
    LIVE_PROMPT =
        'Replay a live time series: a select of symbols feeds a Query, whose rows feed the chart.',
    CANNOT_DRAW_PROMPT =
        'Replay time series charts that cannot draw: no rows, a bad column, the wrong types, a bad date, repeated days, too many rows, and a split past its limit.',
    COMBO_PROMPT = 'Replay P&L by sector as columns, with the return as a line on a second axis.',
    STACKED_PROMPT =
        "Replay P&L by sector split by fund and stacked, then each fund's share of each sector.",
    WATERFALL_PROMPT =
        'Replay a waterfall of P&L by sector, with subtotals and a total, beside a pie of exposure.',
    BOUND_WATERFALL_PROMPT =
        'Replay a waterfall whose type a control switches to columns and back.',
    LIVE_CATEGORY_PROMPT =
        'Replay a live category chart: a select of funds feeds a Query, whose rows feed the chart.',
    CATEGORY_CANNOT_DRAW_PROMPT =
        'Replay category charts that cannot draw: no rows, a bad column, a series of text, repeated categories, too many rows, a pie with two series, and a split past its limit.';

function inspect(prompt: string) {
    const scenario = OPEN_UI_REPLAY_SCENARIOS.find(it => it.prompt === prompt);
    return inspectOpenUiMessage(
        catalog,
        new ChatMessage({role: 'assistant', content: scenario.reply(toolOutputs(scenario))})
    );
}

// Runs the rounds of a scenario as the chat does: each round gets the output of every call
// before it, and each call gives the output of its tool.
function toolOutputs({toolRounds = []}: OpenUiReplayScenario): PlainObject[] {
    const outputs: PlainObject[] = [];
    toolRounds.forEach(round => {
        const calls = round(outputs);
        calls.forEach(({name}) => outputs.push(TOOL_OUTPUTS[name] ?? POSITIONS));
    });
    return outputs;
}

describe('OPEN_UI_REPLAY_SCENARIOS', () => {
    const valid = OPEN_UI_REPLAY_SCENARIOS.filter(
        it => ![SLIPS_PROMPT, GATE_PROMPT, CATEGORY_CANNOT_DRAW_PROMPT].includes(it.prompt)
    );

    it.each(valid.map(it => it.prompt))('writes a program that renders in full: %s', prompt => {
        const reports = inspect(prompt);
        expect(reports.length).toBeGreaterThan(0);
        reports.forEach(report =>
            expect(report).toMatchObject({
                status: 'rendered',
                errors: [],
                unresolved: [],
                orphaned: []
            })
        );
    });

    it('keeps its slips, for the inspector to report', () => {
        const [report] = inspect(SLIPS_PROMPT),
            failed = report.elements.filter(it => it.errors.length).map(it => it.id);

        expect(report.status).toBe('renderedWithIssues');
        // The named argument and the unknown component fall back. The parser drops the bad
        // value, and says so. The record card with one action in place of a list renders.
        expect(failed).toEqual(['row', 'gauge']);
        expect(report.errors.join(' ')).toContain('elements.margin');
        expect(report.unresolved).toEqual(['direction']);
        expect(report.orphaned).toEqual(['note']);
    });

    it('holds three programs that the gate refuses with a reason, and one that runs', () => {
        const reports = inspect(GATE_PROMPT);

        expect(reports.map(it => it.status)).toEqual(['failed', 'failed', 'failed', 'rendered']);
        expect(reports[0].errors.join(' ')).toContain('circle');
        expect(reports[1].errors.join(' ')).toContain('@Each');
        expect(reports[2].errors.join(' ')).toContain('too large');
    });

    it('draws prices with TimeSeriesChart: by artifact id, and from the rows of a Query', () => {
        const charts = (prompt: string) =>
                inspect(prompt)
                    .flatMap(it => it.elements)
                    .filter(it => it.component === 'timeSeriesChart'),
            source = (prompt: string) => inspect(prompt)[0].source;

        expect(charts(PANES_PROMPT)).toHaveLength(1);
        expect(source(PANES_PROMPT)).toContain('TimeSeriesChart("prices-2", "day"');
        expect(source(PANES_PROMPT)).toContain(
            '[{id: "price", size: 3}, {id: "change", size: 1}, {id: "volume", size: 1}]'
        );
        expect(source(PANES_PROMPT)).toContain('colorBy: "sign"');
        expect(source(PANES_PROMPT)).toContain('format: "currency"');
        // Prices in currency, and volumes in thousands beside them.
        expect(source(PANES_PROMPT)).toContain(
            '{id: "volume", pane: "volume", units: "thousands"}'
        );

        expect(charts(COMPARE_PROMPT)).toHaveLength(3);
        expect(source(COMPARE_PROMPT)).toContain(
            '[{field: "close", splitBy: "symbol"}], "Top four symbols: change since the start", "6m", "percent"'
        );

        // The live chart reads the rows of its query, and its range from a $variable.
        const [live] = charts(LIVE_PROMPT);
        expect(live.readsState).toBe(true);
        expect(source(LIVE_PROMPT)).toContain('TimeSeriesChart(prices.firstRows, "day"');
        expect(source(LIVE_PROMPT)).toContain('": daily close", $range)');
    });

    it('holds charts whose problems only the data shows, so each card says why itself', () => {
        const elements = inspect(CANNOT_DRAW_PROMPT)[0].elements.filter(
            it => it.component === 'timeSeriesChart'
        );

        // The props are valid. Each card finds its problem once it has the rows.
        expect(elements.map(it => it.id)).toEqual([
            'none',
            'filtered',
            'unknown',
            'notDate',
            'notNumber',
            'badDate',
            'repeated',
            'tooMany',
            'tooManyInline',
            'manySplits'
        ]);
        elements.forEach(it => expect(it.errors).toEqual([]));
    });

    it('draws categories with CategoryChart: combos, splits, stacks, a waterfall, a pie and a live query', () => {
        const charts = (prompt: string) =>
                inspect(prompt)
                    .flatMap(it => it.elements)
                    .filter(it => it.component === 'categoryChart'),
            source = (prompt: string) => inspect(prompt)[0].source;

        expect(charts(COMBO_PROMPT)).toHaveLength(1);
        expect(source(COMBO_PROMPT)).toContain(
            '{field: "pnlReturn", name: "Return", type: "line", axis: "ret", color: "neutral"}'
        );
        expect(source(COMBO_PROMPT)).toContain('{id: "ret", side: "right"');

        expect(charts(STACKED_PROMPT)).toHaveLength(2);
        expect(source(STACKED_PROMPT)).toContain(
            '[{field: "pnl", splitBy: "fund"}], "P&L by sector and fund", "column", "normal"'
        );
        expect(source(STACKED_PROMPT)).toContain('"bar", "percent")');

        // The waterfall's rows are written in the program: each sector, then the sums.
        const waterfall = source(WATERFALL_PROMPT);
        expect(waterfall).toContain('{step: "Gains", isSubtotal: true}');
        expect(waterfall).toContain('{step: "Net P&L", isTotal: true}');
        expect(waterfall).toContain('intermediateSumField: "isSubtotal", sumField: "isTotal"');
        expect(waterfall).toContain('"Gross exposure by sector", "pie"');

        // The live chart reads the rows of its query, and its type from a $variable.
        const [live] = charts(LIVE_CATEGORY_PROMPT);
        expect(live.readsState).toBe(true);
        expect(source(LIVE_CATEGORY_PROMPT)).toContain('CategoryChart(pnl.firstRows, "sector"');
        expect(source(LIVE_CATEGORY_PROMPT)).toContain('": P&L by sector", $kind,');

        // A waterfall whose type a $variable holds, which the user can switch to columns.
        const [bound] = charts(BOUND_WATERFALL_PROMPT);
        expect(bound.readsState).toBe(true);
        expect(source(BOUND_WATERFALL_PROMPT)).toContain('$bridgeKind = "waterfall"');
        expect(source(BOUND_WATERFALL_PROMPT)).toContain('"P&L by sector", $bridgeKind,');
    });

    it('holds category charts that cannot draw, and one mistake the catalog reports itself', () => {
        const [report] = inspect(CATEGORY_CANNOT_DRAW_PROMPT),
            failed = report.elements.filter(it => it.errors.length);

        expect(
            report.elements.filter(it => it.component === 'categoryChart').map(it => it.id)
        ).toEqual([
            'none',
            'unknown',
            'notNumber',
            'repeated',
            'tooMany',
            'twoSlices',
            'manySplits'
        ]);
        // The others are valid props, and each card finds its problem once it has the rows.
        expect(failed.map(it => it.id)).toEqual(['twoSlices']);
        expect(failed[0].errors.join(' ')).toContain('a pie chart takes exactly one series');
    });

    it('gives each scenario its own prompt, as a message selects one by its text', () => {
        const prompts = OPEN_UI_REPLAY_SCENARIOS.map(it => it.prompt);
        expect(new Set(prompts).size).toBe(prompts.length);
    });
});
