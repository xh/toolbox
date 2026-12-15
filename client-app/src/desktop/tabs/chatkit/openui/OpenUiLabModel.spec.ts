// The replay page runs each scenario through the chat as a model's reply would run: its tool
// rounds call the real data tools, and its reply reads their outputs back from the chat.
import type {InitContext} from '@xh/hoist/core';
import {XH} from '@xh/hoist/core';
import {hoistCore, hoistError, initTestAppAsync, TestAppModel} from '@xh/hoist/test-support';
import {findLast} from 'lodash';
import {afterEach, beforeAll, beforeEach, describe, expect, it} from 'vitest';
import {PortfolioService} from '../../../../core/svc/PortfolioService';
import {OpenUiLabModel} from './OpenUiLabModel';

class PortfolioTestModel extends TestAppModel {
    override async initAsync(ctx: InitContext) {
        await XH.installServicesAsync(PortfolioService, ctx);
    }
}

const CHART_PROMPT =
    'Replay a time series chart of the most profitable symbol: price, daily change and volume in three panes.';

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

describe('OpenUiLabModel replay', () => {
    let model: OpenUiLabModel;

    beforeEach(() => {
        model = new OpenUiLabModel('replay');
    });

    afterEach(() => model.destroy());

    // A scripted reply streams at the pace of the page.
    it('writes the reply from the outputs of two rounds of tool calls', async () => {
        await model.chatModel.sendAsync(CHART_PROMPT);

        const text = replyText(model);
        expect(text).toContain('**AAA** is the most profitable symbol.');
        expect(text).toContain('"AAA: 2026-01-05 to 2026-01-06"');
    }, 15_000);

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
