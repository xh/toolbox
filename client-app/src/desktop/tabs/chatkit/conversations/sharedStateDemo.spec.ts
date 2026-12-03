// The Shared State page teaches how an agent and the app share one state. Its scripted agent must
// read the user's edits and the app's desk back from the request, and its patches must land on
// the steps they name, or the page shows the wrong lesson.
import type {ChatRunRequest, ScriptedItem} from '@xh/hoist-chat-kit/transport';
import type {PlainObject} from '@xh/hoist/core';
import {describe, expect, it} from 'vitest';
import {SharedStateModel, sharedStateReply} from './sharedStateDemo';

describe('Shared State agent', () => {
    it('plans with a snapshot that keeps the desk, then works the first two steps', () => {
        const {state, text} = run({desk: 'Credit'});

        expect(state.desk).toBe('Credit');
        expect(state.todos.map(it => it.status)).toEqual([
            'done',
            'done',
            'pending',
            'pending',
            'pending'
        ]);
        expect(text).toContain('**Credit** desk');
    });

    it("carries on from the user's edits: skips a removed step and works an added one", () => {
        const planned = run({desk: 'Rates'}).state,
            edited = {
                desk: 'FX',
                todos: [
                    ...planned.todos.filter(it => it.id !== 'risk'),
                    {id: 'mine', title: 'Call the PM', status: 'pending', addedBy: 'user'}
                ]
            },
            {state, text} = run(edited);

        expect(state.todos.map(it => it.id)).toEqual([
            'positions',
            'breaches',
            'trades',
            'writeUp',
            'mine'
        ]);
        expect(state.todos.every(it => it.status === 'done')).toBe(true);
        expect(text).toContain('you removed "Check the trades against the risk budget"');
        expect(text).toContain('you added "Call the PM"');
        expect(text).toContain('**FX** desk');
    });

    it('patches the step it works, past a malformed entry that comes before it', () => {
        const {state} = run({
            todos: [
                {id: 'junk'},
                {id: 'mine', title: 'Call the PM', status: 'pending', addedBy: 'user'}
            ]
        });

        expect(state.todos).toEqual([
            {id: 'junk'},
            {id: 'mine', title: 'Call the PM', status: 'done', addedBy: 'user'}
        ]);
    });
});

describe('Shared State model', () => {
    it('edits the plan through setAgentState, keeping the keys it does not change', () => {
        const model = new SharedStateModel(),
            {chatModel} = model;
        chatModel.setAgentState({
            desk: 'Rates',
            todos: [{id: 'a', title: 'A', status: 'pending', addedBy: 'agent'}]
        });

        model.toggleDone('a');
        model.newTodo = '  Call the PM ';
        model.add();
        expect(chatModel.agentState.desk).toBe('Rates');
        expect(chatModel.agentState.todos).toMatchObject([
            {id: 'a', status: 'done'},
            {title: 'Call the PM', status: 'pending', addedBy: 'user'}
        ]);
        expect(model.newTodo).toBe('');

        model.remove('a');
        expect(model.todos.map(it => it.title)).toEqual(['Call the PM']);
        model.destroy();
    });

    it('ignores todos of the wrong shape, since the agent may send any JSON', () => {
        const model = new SharedStateModel();
        model.chatModel.setAgentState({todos: [{id: 'a', title: 'A', status: 'pending'}, 7, {}]});
        expect(model.todos.map(it => it.id)).toEqual(['a']);
        model.chatModel.setAgentState({todos: 'nope'});
        expect(model.todos).toEqual([]);
        model.destroy();
    });
});

//------------------
// Helpers
//------------------
/** Runs one reply on the given state, as the chat would: applies its state events, joins its text. */
function run(agentState: PlainObject) {
    const events = flatten(sharedStateReply({agentState} as ChatRunRequest));
    let state: PlainObject = structuredClone(agentState),
        text = '';
    events.forEach(it => {
        if (it.type === 'STATE_SNAPSHOT') state = structuredClone(it.snapshot);
        if (it.type === 'STATE_DELTA') it.delta.forEach(op => applyReplace(state, op));
        if (it.type === 'TEXT_MESSAGE_CONTENT') text += it.delta;
    });
    return {state, text};
}

function flatten(items: ScriptedItem[]): any[] {
    return items.flatMap(it => (Array.isArray(it) ? flatten(it) : [it]));
}

// The agent sends only `replace` ops on a step's status.
function applyReplace(state: PlainObject, {op, path, value}: PlainObject) {
    expect(op).toBe('replace');
    const keys = path.split('/').slice(1),
        last = keys.pop(),
        target = keys.reduce((obj, key) => obj[key], state);
    expect(target).toBeDefined();
    target[last] = value;
}
