// Each scripted reply announces an artifact, then shows it with a component tool. These check that
// the catalog accepts each call, and that each card takes the load plan its prompt describes.
import type {ChatArtifact, ChatDataView, ChatUiCatalog} from '@xh/hoist-chat-kit/genui';
import {planLoad} from '@xh/hoist-chat-kit/genui';
import {flattenDeep, pick} from 'lodash';
import {describe, expect, it} from 'vitest';
import {createCatalog, createReply, FILES, PROMPTS} from './dataByReferenceDemo';
import {createResults} from './dataByReferenceResults';
import {SyntheticDataSource} from './syntheticData';

const source = new SyntheticDataSource({results: createResults(), files: FILES}),
    catalog = createCatalog();

describe('Data by Reference replies', () => {
    it.each(Object.values(PROMPTS))('sends props that the catalog accepts: %s', prompt => {
        const {artifacts, calls} = parseReply(prompt);
        expect(calls.length).toBeGreaterThan(0);
        calls.forEach(({name, args}) => {
            // A reply with references names files, which resolve when it ends.
            if (prompt !== PROMPTS.resolved) {
                expect(
                    artifacts.map(it => it.id),
                    name
                ).toContain(args.data);
            }
            expect(catalog.validate(componentFor(catalog, name), args), name).toEqual([]);
        });
    });

    it('names one file that resolves and one that names nothing, with no artifact', async () => {
        const {artifacts, calls} = parseReply(PROMPTS.resolved),
            signal = new AbortController().signal,
            message = {id: 'm1'} as any,
            [found, missing] = await Promise.all(
                calls.map(({args}) => source.resolveAsync({ref: args.data, message, signal}))
            );
        expect(artifacts).toEqual([]);
        expect(found).toMatchObject({totalRows: 85_000, metadata: {path: 'out/trades.parquet'}});
        expect(missing).toBeNull();
    });

    it.each([
        [PROMPTS.timeSeries, 'complete'],
        [PROMPTS.category, 'complete'],
        [PROMPTS.chartTop, 'top'],
        [PROMPTS.chartRefused, 'refused'],
        [PROMPTS.chartSwitch, 'complete']
    ])('plans the chart card of "%s" as %s', (prompt, type) => {
        const {artifacts, calls} = parseReply(prompt),
            [{args}] = calls,
            artifact = artifacts.find(it => it.id === args.data),
            view = pick(args, ['filter', 'sortBy', 'top']) as ChatDataView,
            plan = planLoad(view, artifact, {source: 'sorts', maxRows: 5_000, consumer: 'chart'});
        expect(plan.type).toBe(type);
    });
});

//------------------
// Helpers
//------------------
function parseReply(prompt: string) {
    const events = flattenDeep(createReply(source, prompt) as any[]).filter(it => 'type' in it),
        artifacts: ChatArtifact[] = events
            .filter(it => it.type === 'CUSTOM' && it.name === 'xh.chat.artifact')
            .map(it => it.value),
        calls: Array<{id: string; name: string; json: string}> = [];
    events.forEach(it => {
        if (it.type === 'TOOL_CALL_START') {
            calls.push({id: it.toolCallId, name: it.toolCallName, json: ''});
        } else if (it.type === 'TOOL_CALL_ARGS') {
            calls.find(call => call.id === it.toolCallId).json += it.delta;
        }
    });
    return {artifacts, calls: calls.map(({name, json}) => ({name, args: JSON.parse(json)}))};
}

function componentFor(catalog: ChatUiCatalog, toolName: string): string {
    return catalog.components.find(it => (it.toolName ?? `show_${it.name}`) === toolName).name;
}
