// The trade ticket teaches document state: its inputs write the state, and its buttons follow it.
// These check that each button's action matches the state, since the page shows the reasons.
import type {ChatUiDocument, ChatUiStateSpec} from '@xh/hoist-chat-kit/genui';
import {describe, expect, it} from 'vitest';
import type {TradeTicketPayload} from './tradeTicket';
import {TRADE_TICKET_ADAPTER} from './tradeTicket';

const PAYLOAD: TradeTicketPayload = {
    symbol: 'NVDA',
    sector: 'Semiconductors',
    price: 100,
    position: 24000,
    nav: 10000000,
    sectorValue: 3000000,
    limit: 0.25,
    suggested: 2000
};

describe('Trade ticket', () => {
    it('starts as a sell of the suggested shares, with every button able to run', () => {
        const {doc} = open();
        expect(doc.elements.qty.props.value).toBe(2000);
        expect(doc.elements.side.props.value).toBe('Sell');
        expect(doc.elements.toLimit.props.action.disabledReason).toBeUndefined();
        expect(doc.elements.submit.props.action).toMatchObject({
            type: 'send',
            context: {symbol: 'NVDA', side: 'Sell', quantity: 2000}
        });
    });

    it('writes the inputs to the state through their bindings', () => {
        const {spec, state} = open();
        let doc = spec.resolve(state, null);
        doc.elements.side.bindings.value.set('Buy');
        doc.elements.qty.bindings.value.set(500);

        doc = spec.resolve(state, null);
        expect(doc.elements.side.props.value).toBe('Buy');
        expect(doc.elements.figures.props.entries[1]).toMatchObject({value: 24500});
        // A buy cannot trim the sector, so the state refuses the step and says why.
        expect(doc.elements.toLimit.props.action.disabledReason).toMatch(/Switch to Sell/);
    });

    it('runs its own steps: trim to the limit, then reset', async () => {
        const {spec, state} = open();
        await state.runActionAsync({type: 'state', id: 'toLimit', summary: ''}, null);
        // (3,000,000 - 0.25 x 10,000,000) / 100 = 5,000 shares bring the sector to 25%.
        expect(spec.resolve(state, null).elements.qty.props.value).toBe(5000);

        await state.runActionAsync({type: 'state', id: 'reset', summary: ''}, null);
        expect(spec.resolve(state, null).elements.qty.props.value).toBe(2000);
    });

    it('will not send a quantity out of range, and says what is allowed', () => {
        const {spec, state} = open();
        spec.resolve(state, null).elements.qty.bindings.value.set(30000);
        expect(spec.resolve(state, null).elements.submit.props.action).toMatchObject({
            type: 'state',
            disabledReason: 'Enter a whole number of shares, from 1 to 24,000.'
        });

        spec.resolve(state, null).elements.qty.bindings.value.set(null);
        expect(spec.resolve(state, null).elements.submit.props.action.type).toBe('state');
    });
});

function open() {
    const translated = TRADE_TICKET_ADAPTER.translate(PAYLOAD, {
            catalog: null,
            isPartial: false
        }) as ChatUiDocument,
        spec = translated.state as ChatUiStateSpec,
        state = spec.create(null) as any;
    return {spec, state, doc: spec.resolve(state, null)};
}
