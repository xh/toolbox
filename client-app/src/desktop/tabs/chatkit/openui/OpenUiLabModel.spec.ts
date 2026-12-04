// The replay page runs each scenario through the chat as a model's reply would run: its tool
// rounds call the real data tools, and its reply reads their outputs back from the chat. The
// inspector's call log shows each of those calls once.
import type {InitContext} from '@xh/hoist/core';
import {XH} from '@xh/hoist/core';
import {hoistCore, hoistError, initTestAppAsync, TestAppModel} from '@xh/hoist/test-support';
import {findLast} from 'lodash';
import {afterAll, afterEach, beforeAll, beforeEach, describe, expect, it} from 'vitest';
import {PortfolioService} from '../../../../core/svc/PortfolioService';
import {OpenUiLabModel} from './OpenUiLabModel';

class PortfolioTestModel extends TestAppModel {
    override async initAsync(ctx: InitContext) {
        await XH.installServicesAsync(PortfolioService, ctx);
    }
}

const CHART_PROMPT =
    'Replay a price chart of the most profitable symbol, from two rounds of tool calls.';

const position = {
    symbol: 'AAA',
    sector: 'Energy',
    region: 'US',
    fund: 'Oak Mount',
    model: 'Ren',
    trader: 'Fred Corn',
    pnl: 60,
    mktVal: 1000
};

const prices = [
    {day: '2026-01-05', open: 10, high: 12, low: 9, close: 10, volume: 1000},
    {day: '2026-01-06', open: 10, high: 16, low: 10, close: 15, volume: 3000}
];

beforeAll(async () => {
    hoistCore.route('GET', 'portfolio/lookups', () => ({}));
    hoistCore.route('GET', 'portfolio/pricedRawPositions', () => [position]);
    hoistCore.route('GET', 'portfolio/prices/AAA', () => prices);
    await initTestAppAsync({modelClass: PortfolioTestModel});
});

/** The text of the latest reply. */
function replyText(model: OpenUiLabModel): string {
    return findLast(model.chatModel.messages, it => it.isAssistant).text;
}

// A scripted reply streams at the pace of the page, so this file runs the long one once.
describe('OpenUiLabModel, after a replay that calls two rounds of tools', () => {
    let model: OpenUiLabModel;

    beforeAll(async () => {
        model = new OpenUiLabModel('replay');
        await model.chatModel.sendAsync(CHART_PROMPT);
    }, 15_000);

    afterAll(() => model.destroy());

    it('writes the reply from the outputs of both rounds', () => {
        const text = replyText(model);
        expect(text).toContain('**AAA** is the most profitable symbol, with a P&L of 60.');
        expect(text).toContain('"AAA: 2026-01-05 to 2026-01-06"');
    });

    it("logs each of the model's calls once, with its complete arguments", () => {
        // The chat updates a call many times as it streams. The log skips the call while its
        // arguments stream, then keeps it once, by its message and its id.
        expect(model.toolCalls).toMatchObject([
            {index: 1, by: 'model', toolName: 'query_positions', args: {limit: 1}},
            {index: 2, by: 'model', toolName: 'get_price_history', args: {symbol: 'AAA'}}
        ]);
    });

    it('starts the log again when the chat is cleared', () => {
        model.chatModel.clear();
        expect(model.toolCalls).toEqual([]);
    });
});

describe('OpenUiLabModel replay', () => {
    let model: OpenUiLabModel;

    beforeEach(() => {
        model = new OpenUiLabModel('replay');
    });

    afterEach(() => model.destroy());

    it('names the tool call that failed, in place of the reply that needs its output', async () => {
        hoistCore.route('GET', 'portfolio/prices/AAA', () =>
            hoistError(500, {message: 'Database offline'})
        );

        await model.chatModel.sendAsync(CHART_PROMPT);

        expect(replyText(model)).toContain('`get_price_history` call did not return a result');
    });

    it('streams back any other message as the reply itself', async () => {
        await model.chatModel.sendAsync('root = Stack([])');
        expect(replyText(model)).toBe('root = Stack([])');
    });
});
