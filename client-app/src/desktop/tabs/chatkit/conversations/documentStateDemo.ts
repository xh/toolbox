import type {ChatMessage} from '@xh/hoist-chat-kit/core';
import {
    dataEvents,
    ScriptedChatTransport,
    scriptedDelay,
    textEvents
} from '@xh/hoist-chat-kit/transport';
import type {ChatRunRequest, ScriptedRequestContext} from '@xh/hoist-chat-kit/transport';
import {fmtNumber} from '@xh/hoist/format';
import {sumBy} from 'lodash';
import type {ChatDemoSpec} from '../common/ChatDemo';
import {chatDemoPanel, KIT_LINKS, tabSourceLink} from '../common/ChatDemo';
import {createCatalog} from './catalog';
import {getNav, getPosition, getPositions, SECTOR_LIMIT} from './techBook';
import type {TradeTicketPayload} from './tradeTicket';
import {TRADE_TICKET_ADAPTER} from './tradeTicket';

/**
 * Document State: a trade ticket whose inputs write to a state object, with figures and buttons
 * that follow it. A server sends the facts, and an adapter gives the document its state.
 */
const DEMO: ChatDemoSpec = {
    pageId: 'documentState',
    description: [
        'A document written as JSON holds no functions, so it cannot have **state**. State comes',
        'from code: here, an adapter that turns a data part into a document with a',
        '`ChatUiStateSpec`.',
        '',
        'The server sends the facts of the position in a `trade-ticket` data part. The inputs',
        'write the side and the quantity to the state through `bindings`, and the figures resolve',
        'again on each change. The buttons run `state` actions, whose `summary` shows on hover.',
        '**Trim to the limit** has a `disabledReason` while the side is Buy, and Send has one',
        'while the quantity is out of range.',
        '',
        'Send puts the ticket in the context of its message, which the reply reads back.'
    ],
    kitApi: [
        'ChatUiAdapter',
        'ChatUiStateSpec',
        'ChatUiState',
        'ChatUiElement.bindings',
        'ChatUiStateAction',
        'createDataRenderers'
    ],
    links: [
        tabSourceLink('conversations/tradeTicket.ts', 'The adapter and its state.'),
        KIT_LINKS.genui
    ],
    heading: 'Draft a trade ticket',
    intro:
        'The model drafts a ticket to trim NVDA. Change the side or the shares, and the figures ' +
        'and buttons follow.',
    suggestions: [{text: 'Draft a ticket to trim NVDA'}],
    createChatConfig: () => {
        const catalog = createCatalog();
        return {
            transport: new ScriptedChatTransport({delayMs: 10, respond: createResponse}),
            catalog,
            dataRenderers: catalog.createDataRenderers([TRADE_TICKET_ADAPTER])
        };
    }
};

export const documentStatePanel = chatDemoPanel(DEMO);

//------------------
// Implementation
//------------------
export function createResponse(request: ChatRunRequest, {userMessage}: ScriptedRequestContext) {
    return /^send the \w+ ticket/i.test(userMessage?.text ?? '')
        ? createTicketReply(userMessage)
        : createTicket();
}

// The server sends the facts of the position. The adapter in tradeTicket.ts gives the ticket its
// state.
function createTicket() {
    const nvda = getPosition('NVDA'),
        payload: TradeTicketPayload = {
            symbol: nvda.symbol,
            sector: nvda.sector,
            price: nvda.price,
            position: nvda.quantity,
            nav: getNav(),
            sectorValue: sumBy(
                getPositions().filter(it => it.sector === nvda.sector),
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
    const {symbol, side, quantity} = (userMessage.metadata?.context ?? {}) as Record<
            string,
            unknown
        >,
        shares = fmtNumber(quantity as number, {precision: 0, asHtml: false});
    return [
        scriptedDelay(400),
        textEvents(
            symbol
                ? `Ticket received: **${String(side).toLowerCase()} ${shares} ${symbol}**. In this demo nothing trades.`
                : 'The ticket sent no values.'
        )
    ];
}
