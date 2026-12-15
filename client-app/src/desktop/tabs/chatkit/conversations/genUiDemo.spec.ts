// The Built-in Components page routes each message to a scripted reply by its text. The record
// card's buttons send the follow-ups, so each one must reach the reply it names.
import {ChatMessage} from '@xh/hoist-chat-kit/core';
import type {ChatUiCatalog} from '@xh/hoist-chat-kit/genui';
import type {ChatRunRequest, ScriptedRequestContext} from '@xh/hoist-chat-kit/transport';
import type {PlainObject} from '@xh/hoist/core';
import {flattenDeep} from 'lodash';
import {describe, expect, it} from 'vitest';
import {createCatalog} from './catalog';
import {createResponse} from './genUiDemo';

describe('Built-in Components replies', () => {
    it.each([
        ['How is the Tech book doing?', 'show_stat_card_strip'],
        ['Show my recent NVDA trades.', 'show_grid'],
        ['How is the book spread across sectors?', 'show_grid']
    ])('answers "%s" with a reply that starts with %s', (text, tool) => {
        expect(toolCalls(text)[0]?.name).toBe(tool);
    });

    it('reads back the context that "Explain the move" sends', () => {
        const text = replyText('Why did NVDA fall 6% today?', {ticker: 'NVDA'});
        expect(text).toContain('ticker: NVDA');
    });

    it('sends props that the catalog accepts', () => {
        const catalog = createCatalog(),
            calls = [
                ...toolCalls('How is the Tech book doing?'),
                ...toolCalls('Show my recent NVDA trades.')
            ];
        calls.forEach(({name, args}) => {
            const errors =
                name === 'show_ui'
                    ? catalog.validateDocument(args)
                    : catalog.validate(componentFor(catalog, name), args);
            expect(errors, name).toEqual([]);
        });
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

/** The tool calls of a reply, with their arguments put back together. */
function toolCalls(text: string): Array<{name: string; args: any}> {
    const ret: Array<{id: string; name: string; json: string}> = [];
    events(text).forEach(it => {
        if (it.type === 'TOOL_CALL_START') {
            ret.push({id: it.toolCallId, name: it.toolCallName, json: ''});
        } else if (it.type === 'TOOL_CALL_ARGS') {
            ret.find(call => call.id === it.toolCallId).json += it.delta;
        }
    });
    return ret.map(({name, json}) => ({name, args: JSON.parse(json)}));
}

function componentFor(catalog: ChatUiCatalog, toolName: string): string {
    return catalog.components.find(it => (it.toolName ?? `show_${it.name}`) === toolName).name;
}
