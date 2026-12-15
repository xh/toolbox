// The Document State page answers the ticket's own Send with a reply that reads its context, and
// any other message with a new ticket.
import {ChatMessage} from '@xh/hoist-chat-kit/core';
import type {ChatRunRequest, ScriptedRequestContext} from '@xh/hoist-chat-kit/transport';
import type {PlainObject} from '@xh/hoist/core';
import {flattenDeep} from 'lodash';
import {describe, expect, it} from 'vitest';
import {createResponse} from './documentStateDemo';

describe('Document State replies', () => {
    it('drafts a ticket, sent as a data part', () => {
        const ticket = events('Draft a ticket to trim NVDA').find(it => it.type === 'CUSTOM');
        expect(ticket?.value).toMatchObject({
            dataType: 'trade-ticket',
            data: {symbol: 'NVDA', suggested: 2000}
        });
    });

    it('reads the values that a sent ticket carries', () => {
        const context = {symbol: 'NVDA', side: 'Sell', quantity: 2000};
        expect(replyText('Send the NVDA ticket.', context)).toContain('sell 2,000 NVDA');
    });
});

function events(text: string, context?: PlainObject): any[] {
    const userMessage = new ChatMessage({
            role: 'user',
            content: text,
            metadata: context ? {context} : undefined
        }),
        reply = createResponse(
            {messages: [userMessage]} as ChatRunRequest,
            {stepIndex: 0, userMessage} as ScriptedRequestContext
        );
    return flattenDeep(reply as any[]).filter(it => 'type' in it);
}

function replyText(text: string, context?: PlainObject): string {
    return events(text, context)
        .filter(it => it.type === 'TEXT_MESSAGE_CONTENT')
        .map(it => it.delta)
        .join('');
}
