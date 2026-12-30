import type {ChatModelConfig} from '@xh/hoist-chat-kit/core';
import type {ChatEvent, ChatRunRequest, ScriptedItem} from '@xh/hoist-chat-kit/transport';
import {ScriptedChatTransport, scriptedDelay, textEvents} from '@xh/hoist-chat-kit/transport';
import {button} from '@xh/hoist/cmp/button';
import {div, filler, hbox, pre, span} from '@xh/hoist/cmp/layout';
import type {HoistProps, PlainObject} from '@xh/hoist/core';
import {hoistCmp, uses, XH} from '@xh/hoist/core';
import {select, textInput} from '@xh/hoist/cmp/input';
import {panel} from '@xh/hoist/desktop/cmp/panel';
import {Icon} from '@xh/hoist/icon';
import {bindable} from '@xh/hoist/mobx';
import classNames from 'classnames';
import {isString} from 'lodash';
import type {ChatDemoSpec} from '../common/ChatDemo';
import {ChatDemoModel, chatDemoPanel, KIT_LINKS} from '../common/ChatDemo';
import './SharedState.scss';

/**
 * Shared State: an agent shares its plan with the app as AG-UI state. The chat holds it in
 * `ChatModel.agentState`, and a panel beside the chat renders it. The user edits the plan between
 * turns with `setAgentState()`, `prepareAgentState` adds the app's selected desk to every run, and
 * the scripted agent reads both back from the request.
 */
const DEMO: ChatDemoSpec = {
    pageId: 'sharedState',
    description: [
        'An agent shares its **state** with the app - here, its plan. The scripted agent sends the',
        'plan in an AG-UI `STATE_SNAPSHOT`, then marks each step with a `STATE_DELTA` patch as it',
        'works. The chat holds the result in `ChatModel.agentState`, an observable JSON value, and',
        "the **Agent plan** panel renders it. The kit never reads the state: its shape is the agent's.",
        '',
        'Between turns, check off, remove or add a step. Each edit calls `setAgentState()`, which',
        'works only while `canSetAgentState` is true - the panel locks while the agent runs. The next',
        'request carries the edited state, and the agent works from it.',
        '',
        "The **Desk** select is the app's own value. `prepareAgentState` spreads it into the state",
        'before every run, so the agent always knows which desk the user picked.'
    ],
    kitApi: [
        'ChatModel.agentState',
        'STATE_SNAPSHOT',
        'STATE_DELTA',
        'setAgentState',
        'canSetAgentState',
        'ChatModelConfig.prepareAgentState',
        'ChatRunRequest.agentState'
    ],
    links: [
        {
            url: '$CK/core/README.md#share-state-with-an-agent',
            text: 'Share state with an agent',
            notes: 'agentState, setAgentState() and prepareAgentState.'
        },
        KIT_LINKS.protocols
    ],
    heading: 'Plan a rebalance with an agent',
    intro:
        'The agent writes its plan into shared state, and the panel at the right renders it. ' +
        'Edit the plan between turns, then let the agent carry on.',
    suggestions: [
        {text: 'Plan a rebalance of my book', icon: Icon.treeList()},
        {text: 'Carry on', icon: Icon.arrowRight()}
    ],
    placeholder: 'Ask the agent to plan, then to carry on...',
    createChatConfig: () => ({
        transport: new ScriptedChatTransport({
            delayMs: 14,
            respond: request => sharedStateReply(request)
        })
    }),
    aside: () => planPanel()
};

export const sharedStatePanel = chatDemoPanel(DEMO, () => new SharedStateModel());

//------------------
// Implementation
//------------------
type TodoStatus = 'pending' | 'inProgress' | 'done';

interface Todo {
    id: string;
    title: string;
    status: TodoStatus;
    /** Who added the step: the agent's plan, or the user in the panel. */
    addedBy: 'agent' | 'user';
}

const DESKS = ['Rates', 'Credit', 'FX', 'Equities'];

export class SharedStateModel extends ChatDemoModel {
    /** The desk the user picked. `prepareAgentState` sends it with every run. */
    @bindable accessor desk = 'Rates';

    /** Text of a step the user is adding. */
    @bindable accessor newTodo = '';

    constructor() {
        super(DEMO);
    }

    protected override createChatConfig(): ChatModelConfig {
        return {
            ...super.createChatConfig(),
            // Spread the state the chat holds, and add the app's value. Returning only the app's
            // value would drop the agent's plan from every request.
            prepareAgentState: state => ({...state, desk: this.desk})
        };
    }

    /** The agent's plan, checked for shape: the agent may send any JSON value. */
    get todos(): Todo[] {
        const {todos} = this.chatModel.agentState;
        return Array.isArray(todos) ? todos.filter(isTodo) : [];
    }

    toggleDone(id: string) {
        this.updateTodos(
            this.todos.map(it =>
                it.id === id ? {...it, status: it.status === 'done' ? 'pending' : 'done'} : it
            )
        );
    }

    remove(id: string) {
        this.updateTodos(this.todos.filter(it => it.id !== id));
    }

    add() {
        const title = this.newTodo.trim();
        if (!title) return;
        this.updateTodos([
            ...this.todos,
            {id: XH.genId(), title, status: 'pending', addedBy: 'user'}
        ]);
        this.newTodo = '';
    }

    // The chat takes a change only while no turn runs - see `canSetAgentState`.
    private updateTodos(todos: Todo[]) {
        const {chatModel} = this;
        if (!chatModel.canSetAgentState) return;
        chatModel.setAgentState({...chatModel.agentState, todos});
    }
}

const planPanel = hoistCmp.factory<HoistProps<SharedStateModel>>({
    displayName: 'SharedStatePlanPanel',
    model: uses(SharedStateModel),

    render({model}) {
        const {chatModel, todos} = model,
            locked = !chatModel.canSetAgentState;

        return panel({
            className: 'tb-shared-state',
            title: 'Agent plan',
            icon: Icon.treeList(),
            compactHeader: true,
            width: 360,
            children: div({
                className: 'tb-shared-state__scroll',
                children: [
                    locked
                        ? div({
                              className: 'tb-shared-state__note',
                              children: 'The agent is working. The plan unlocks when the turn ends.'
                          })
                        : null,
                    todos.length
                        ? div({
                              className: 'tb-shared-state__todos',
                              children: todos.map(todo => todoRow({todo, locked, key: todo.id}))
                          })
                        : div({
                              className: 'tb-shared-state__note',
                              children: 'No plan yet. Ask the agent to plan a rebalance.'
                          }),
                    hbox({
                        className: 'tb-shared-state__add',
                        children: [
                            textInput({
                                bind: 'newTodo',
                                commitOnChange: true,
                                placeholder: 'Add a step...',
                                disabled: locked,
                                flex: 1,
                                onKeyDown: e => {
                                    if (e.key === 'Enter') model.add();
                                }
                            }),
                            button({
                                icon: Icon.add(),
                                tooltip: 'Add the step to the plan, with setAgentState()',
                                disabled: locked || !model.newTodo.trim(),
                                onClick: () => model.add()
                            })
                        ]
                    }),
                    div({className: 'tb-shared-state__label', children: 'Desk'}),
                    select({
                        bind: 'desk',
                        options: DESKS,
                        enableFilter: false,
                        width: '100%'
                    }),
                    div({
                        className: 'tb-shared-state__note',
                        children:
                            "The app's own value. prepareAgentState adds it to the state before every run."
                    }),
                    div({className: 'tb-shared-state__label', children: 'ChatModel.agentState'}),
                    pre({
                        className: 'tb-shared-state__json',
                        children: JSON.stringify(chatModel.agentState ?? {}, null, 2)
                    })
                ]
            })
        });
    }
});

interface TodoRowProps extends HoistProps<SharedStateModel> {
    todo: Todo;
    locked: boolean;
}

const todoRow = hoistCmp.factory<TodoRowProps>({
    displayName: 'SharedStateTodoRow',
    model: uses(SharedStateModel),

    render({model, todo, locked}) {
        const {id, title, status, addedBy} = todo;

        return hbox({
            className: classNames('tb-shared-state__todo', `tb-shared-state__todo--${status}`),
            children: [
                STATUS_ICONS[status](),
                span({className: 'tb-shared-state__todo-title', children: title}),
                addedBy === 'user'
                    ? span({className: 'tb-shared-state__tag', children: 'yours'})
                    : null,
                filler(),
                button({
                    icon: status === 'done' ? Icon.reset() : Icon.check(),
                    tooltip: status === 'done' ? 'Mark the step as not done' : 'Check the step off',
                    disabled: locked || status === 'inProgress',
                    onClick: () => model.toggleDone(id)
                }),
                button({
                    icon: Icon.x(),
                    tooltip: 'Remove the step from the plan',
                    disabled: locked || status === 'inProgress',
                    onClick: () => model.remove(id)
                })
            ]
        });
    }
});

const STATUS_ICONS: Record<TodoStatus, () => ReturnType<typeof Icon.circle>> = {
    pending: () => Icon.circle(),
    inProgress: () => Icon.circleNotch({intent: 'primary', spin: true}),
    done: () => Icon.checkCircle({intent: 'success'})
};

function isTodo(it: any): it is Todo {
    return (
        it &&
        isString(it.id) &&
        isString(it.title) &&
        ['pending', 'inProgress', 'done'].includes(it.status)
    );
}

//------------------
// The scripted agent
//------------------
const PLAN: Array<{id: string; title: string}> = [
    {id: 'positions', title: 'Pull positions and limits for the desk'},
    {id: 'breaches', title: 'Find positions over their weight limit'},
    {id: 'trades', title: 'Draft trades that bring them back inside'},
    {id: 'risk', title: 'Check the trades against the risk budget'},
    {id: 'writeUp', title: 'Write up the rebalance for sign-off'}
];

/** What the agent says as it finishes each step of its own plan. */
const STEP_NOTES: Record<string, (desk: string) => string> = {
    positions: desk => `Pulled 48 positions and their limits for the **${desk}** desk.`,
    breaches: () => 'Three positions sit over their weight limit, the largest by 2.4 points.',
    trades: () => 'Drafted four trades that bring all three back inside their limits.',
    risk: () => 'The trades use 61% of the risk budget, inside the 75% cap.',
    writeUp: desk => `Wrote up the **${desk}** rebalance for sign-off.`
};

/**
 * The agent's reply to one request. With no plan in the state, it plans and works the first two
 * steps. With a plan, it works every step still open, in the order the state lists them. It reads
 * the plan and the desk from `request.agentState`, so it sees the user's edits.
 */
export function sharedStateReply(request: ChatRunRequest): ScriptedItem[] {
    const state = request.agentState ?? {},
        desk = isString(state.desk) ? state.desk : 'Rates',
        // Patches index the array as the state holds it, malformed entries included.
        entries: any[] = Array.isArray(state.todos) ? state.todos : [],
        todos: Todo[] = entries.filter(isTodo);

    if (!todos.length) {
        const plan: Todo[] = PLAN.map(it => ({...it, status: 'pending', addedBy: 'agent'}));
        return [
            scriptedDelay(400),
            textEvents(`I'll plan a rebalance of the **${desk}** desk, then start on it.`),
            // A snapshot replaces the whole state, so keep the keys the agent did not write.
            snapshot({...state, todos: plan}),
            ...workSteps(plan, [0, 1], desk),
            textEvents(
                'Two steps done. Now edit the plan at the right - check a step off, remove one or ' +
                    'add your own - then say **carry on**.'
            )
        ];
    }

    const open = entries.flatMap((it, idx) => (isTodo(it) && it.status !== 'done' ? [idx] : [])),
        removed = PLAN.filter(step => !todos.some(it => it.id === step.id)).map(it => it.title),
        added = todos.filter(it => it.addedBy === 'user').map(it => it.title);

    return [
        scriptedDelay(400),
        textEvents(describeEdits(removed, added, desk)),
        ...workSteps(entries, open, desk),
        textEvents(
            open.length
                ? `The plan is done for the **${desk}** desk.`
                : 'Every step of the plan is already done. Clear the chat to plan again.'
        )
    ];
}

/**
 * Move each step at the given indexes to in progress, say what it found, and mark it done. The
 * indexes are into `todos` as the state holds it.
 */
function workSteps(todos: Todo[], indexes: number[], desk: string): ScriptedItem[] {
    return indexes.flatMap(idx => {
        const todo = todos[idx],
            note = STEP_NOTES[todo.id]?.(desk) ?? `Done your step: "${todo.title}".`;
        return [
            status(idx, 'inProgress'),
            scriptedDelay(900),
            textEvents(note),
            status(idx, 'done')
        ];
    });
}

function describeEdits(removed: string[], added: string[], desk: string): string {
    const parts = [
        removed.length ? `you removed ${quoteList(removed)}` : null,
        added.length ? `you added ${quoteList(added)}` : null
    ].filter(Boolean);
    const edits = parts.length ? `I see ${parts.join(', and ')}.` : 'The plan is as I left it.';
    return `${edits} Working the **${desk}** desk.`;
}

function quoteList(titles: string[]): string {
    return titles.map(it => `"${it}"`).join(', ');
}

function snapshot(state: PlainObject): ChatEvent {
    return {type: 'STATE_SNAPSHOT', snapshot: state};
}

function status(idx: number, value: TodoStatus): ChatEvent {
    return {type: 'STATE_DELTA', delta: [{op: 'replace', path: `/todos/${idx}/status`, value}]};
}
