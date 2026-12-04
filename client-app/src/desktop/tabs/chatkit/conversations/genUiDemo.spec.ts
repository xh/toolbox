// The Generative UI page routes each message to a scripted reply by its text. The messages that
// its own buttons send also name a ticket or the risk desk, so the order of the routes decides
// which reply each one gets.
import {ChatMessage} from '@xh/hoist-chat-kit/core';
import type {ChatRunRequest, ScriptedRequestContext} from '@xh/hoist-chat-kit/transport';
import type {PlainObject} from '@xh/hoist/core';
import {flattenDeep} from 'lodash';
import {describe, expect, it} from 'vitest';
import {createResponse} from './genUiDemo';

describe('Generative UI replies', () => {
    it.each([
        ['Request a rebalance of the risk ticket.', 'rebalance'],
        ['Send the NVDA ticket for the risk desk.', 'ticketSent'],
        ['Draft a ticket to cut risk.', 'ticket'],
        ['Show me the risk picture', 'risk'],
        ['Give me a portfolio review', 'review']
    ])('answers "%s" with the %s reply', (text, expected) => {
        expect(replyTo(text)).toBe(expected);
    });

    it('reads the values that a sent ticket carries', () => {
        const context = {symbol: 'NVDA', side: 'Sell', quantity: 2000};
        expect(replyText('Send the NVDA ticket.', context)).toContain('sell 2,000 NVDA');
    });
});

//------------------
// Helpers
//------------------
/** The events of the first step of a reply to the given message. */
function events(text: string, context?: PlainObject): any[] {
    const userMessage = new ChatMessage({
            role: 'user',
            content: text,
            metadata: context ? {context} : undefined
        }),
        reply = createResponse(
            {messages: [userMessage]} as ChatRunRequest,
            {
                stepIndex: 0,
                userMessage
            } as ScriptedRequestContext
        );
    return flattenDeep(reply as any[]).filter(it => 'type' in it);
}

function replyText(text: string, context?: PlainObject): string {
    return events(text, context)
        .filter(it => it.type === 'TEXT_MESSAGE_CONTENT')
        .map(it => it.delta)
        .join('');
}

/** Which of the page's replies a message gets, told apart by its first tool or its text. */
function replyTo(text: string): string {
    const firstTool = events(text).find(it => it.type === 'TOOL_CALL_START')?.toolCallName,
        reply = replyText(text);
    if (firstTool === 'show_callout') return 'risk';
    if (firstTool === 'show_stat_card_strip') return 'review';
    if (reply.startsWith('The form sent no values')) return 'rebalance';
    if (reply.startsWith('The ticket sent no values')) return 'ticketSent';
    if (reply.startsWith('Here is a ticket')) return 'ticket';
    return reply;
}
