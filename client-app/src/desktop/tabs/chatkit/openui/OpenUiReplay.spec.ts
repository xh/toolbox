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
    };

const TOOL_OUTPUTS: Record<string, PlainObject> = {get_price_history: PRICES};

const BRIEF_PROMPT = 'Replay a portfolio brief over real positions, shown by reference.',
    PANES_PROMPT =
        'Replay a time series chart of the most profitable symbol: price, daily change and volume in three panes.',
    LIVE_PROMPT =
        'Replay a live time series: a select of symbols feeds a Query, whose rows feed the chart.',
    WATERFALL_PROMPT =
        'Replay a waterfall of P&L by sector, with subtotals and a total, beside a pie of exposure.';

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
    const charts = (prompt: string, component: string) =>
            inspect(prompt)
                .flatMap(it => it.elements)
                .filter(it => it.component === component),
        source = (prompt: string) => inspect(prompt)[0].source;

    it.each(OPEN_UI_REPLAY_SCENARIOS.map(it => it.prompt))(
        'writes a program that renders in full: %s',
        prompt => {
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
        }
    );

    it('draws prices with TimeSeriesChart: by artifact id, and from the rows of a Query', () => {
        expect(charts(PANES_PROMPT, 'timeSeriesChart')).toHaveLength(1);
        expect(source(PANES_PROMPT)).toContain('TimeSeriesChart("prices-2", "day"');
        expect(source(PANES_PROMPT)).toContain(
            '[{id: "price", size: 3}, {id: "change", size: 1}, {id: "volume", size: 1}]'
        );

        // The live chart reads the rows of its query, and its range from a $variable.
        const [live] = charts(LIVE_PROMPT, 'timeSeriesChart');
        expect(live.readsState).toBe(true);
        expect(source(LIVE_PROMPT)).toContain('TimeSeriesChart(prices.firstRows, "day"');
        expect(source(LIVE_PROMPT)).toContain('": daily close", $range)');
    });

    it('draws categories with CategoryChart: by artifact id, a waterfall and a pie', () => {
        expect(charts(BRIEF_PROMPT, 'categoryChart')).toHaveLength(2);
        expect(source(BRIEF_PROMPT)).toContain('CategoryChart("positions-1", "sector"');

        // The waterfall's rows are written in the program: each sector, then the sums.
        const waterfall = source(WATERFALL_PROMPT);
        expect(waterfall).toContain('{step: "Gains", isSubtotal: true}');
        expect(waterfall).toContain('{step: "Net P&L", isTotal: true}');
        expect(waterfall).toContain('intermediateSumField: "isSubtotal", sumField: "isTotal"');
        expect(waterfall).toContain('"Gross exposure by sector", "pie"');
    });

    it('gives each scenario its own prompt, as a message selects one by its text', () => {
        const prompts = OPEN_UI_REPLAY_SCENARIOS.map(it => it.prompt);
        expect(new Set(prompts).size).toBe(prompts.length);
    });
});
