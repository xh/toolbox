// The UI Formats page compares the wires the kit reads, so each scripted wire must render cleanly:
// a tag or program the catalog rejects, or a wire block that renders a second time, would teach
// the wrong thing. These parse each reply's text with the page's own catalog.
import type {ScriptedItem} from '@xh/hoist-chat-kit/transport';
import {describe, expect, it} from 'vitest';
import {createCatalog, createReply} from './uiFormatsDemo';

const catalog = createCatalog();

describe('UI Formats wires', () => {
    it('renders the tag in the text once, and leaves the fenced copy as text', () => {
        const segments = parse('Send it as a tag in the text');
        expect(segments.filter(it => it.type === 'component')).toMatchObject([
            {element: {component: 'statCardStrip'}}
        ]);
        expect(segments.some(it => it.type === 'fallback')).toBe(false);
        expect(markdown(segments)).toContain('```text\n<ui-statCardStrip');
    });

    it('renders the OpenUI Lang program once, with no errors, and leaves the copy as text', () => {
        const segments = parse('Send it as an OpenUI Lang program in the text'),
            docs = segments.filter(it => it.type === 'document');
        expect(docs).toHaveLength(1);
        expect(docs[0]).toMatchObject({isPartial: false});
        expect(docs[0].elementErrors ?? {}).toEqual({});
        expect(Object.values(docs[0].document.elements).map(it => it.component)).toEqual([
            'stack',
            'statCardStrip',
            'stack',
            'progressBar',
            'progressBar'
        ]);
        expect(markdown(segments)).toContain('```text\nroot = Stack(');
    });

    it('sends valid props on the tool and document wires', () => {
        const stats = toolCall('Send it as a component tool call', 'show_stat_card_strip');
        expect(catalog.validate('statCardStrip', stats)).toEqual([]);

        const doc = toolCall('Send it as a show_ui document', 'show_ui');
        Object.values<any>(doc.elements).forEach(({component, props}) =>
            expect(catalog.validate(component, props)).toEqual([])
        );
    });

    it('streams each data part as snapshots of one part, the last one complete', () => {
        [
            ['Send it as an xh.chat.ui data part', 'xh.chat.ui'],
            ['Send it as an openui data part', 'openui'],
            ['Send it through a custom protocol adapter', 'desk-report']
        ].forEach(([prompt, dataType]) => {
            const parts = events(prompt)
                .filter(it => it.name === 'xh.chat.data')
                .map(it => it.value);
            expect(parts.length).toBeGreaterThan(1);
            expect(new Set(parts.map(it => it.id)).size).toBe(1);
            expect(parts.every(it => it.dataType === dataType)).toBe(true);
            if (dataType === 'xh.chat.ui') expect(parts.at(-1).data.isPartial).toBe(false);
        });
    });
});

//------------------
// Helpers
//------------------
function events(prompt: string): any[] {
    return flatten(createReply(prompt)).filter(it => it.type);
}

function flatten(items: ScriptedItem[]): any[] {
    return items.flatMap(it => (Array.isArray(it) ? flatten(it) : [it]));
}

/**
 * The reply's text, parsed by the page's text formats. Each text message is a part of its own in
 * the chat, so a blank line keeps one from running into the next.
 */
function parse(prompt: string) {
    const text = events(prompt)
        .map(it =>
            it.type === 'TEXT_MESSAGE_START'
                ? '\n\n'
                : it.type === 'TEXT_MESSAGE_CONTENT'
                  ? it.delta
                  : ''
        )
        .join('');
    return catalog.parseText(text);
}

function markdown(segments: ReturnType<typeof parse>): string {
    return segments.map(it => (it.type === 'markdown' ? it.text : '')).join('');
}

/** The arguments of the reply's call to a tool. */
function toolCall(prompt: string, toolName: string): any {
    const evts = events(prompt),
        start = evts.find(it => it.type === 'TOOL_CALL_START' && it.toolCallName === toolName),
        args = evts
            .filter(it => it.type === 'TOOL_CALL_ARGS' && it.toolCallId === start.toolCallId)
            .map(it => it.delta)
            .join('');
    return JSON.parse(args);
}
