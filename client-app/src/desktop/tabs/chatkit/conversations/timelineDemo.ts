import type {ChatPartRenderContext, ChatToolCallPart, ChatToolSpec} from '@xh/hoist-chat-kit/core';
import {chatSpinner} from '@xh/hoist-chat-kit/desktop/cmp/chat';
import {
    ScriptedChatTransport,
    type ScriptedItem,
    scriptedDelay,
    subagentEvents,
    textEvents,
    toolCallEvents
} from '@xh/hoist-chat-kit/transport';
import {div, li, span, ul} from '@xh/hoist/cmp/layout';
import {hoistCmp} from '@xh/hoist/core';
import type {HoistProps} from '@xh/hoist/core';
import {Icon} from '@xh/hoist/icon';
import {find, findLast, isArray} from 'lodash';
import type {ReactNode} from 'react';
import type {ChatDemoSpec} from '../common/ChatDemo';
import {chatDemoPanel, KIT_LINKS} from '../common/ChatDemo';

/**
 * An agentic run in the activity timeline: a plan, a query, narration, a batch of three calls, a
 * sub-agent whose call fails and is retried, and the answer. Every call is a backend call with its
 * result in the script, so the browser runs no tools.
 *
 * The plan is a tool of its own, shown inline where the agent calls it, as a checklist drawn by
 * the tool's renderer. The agent calls it to set out the plan and again to mark it done.
 */
const DEMO: ChatDemoSpec = {
    pageId: 'timeline',
    description: [
        "An agent that makes many calls per reply. Tools with `display: 'timeline'` gather into",
        'one 28px block that sums up the run as it goes - the current step, then "Used 7 tools and',
        '1 agent" - and opens to a tree of calls, batches and sub-agents.',
        '',
        "The plan is a tool with `display: 'inline'` and a `renderer`, so it shows where the",
        "agent calls it, as a checklist in this app's own design. A sub-agent's failed call is",
        'retried, which the block reports as "1 failed, retried".'
    ],
    kitApi: ['subagentEvents', 'toolCallEvents', 'ChatToolSpec.display', 'ChatToolSpec.renderer'],
    links: [
        {
            url: '$CK/desktop/cmp/chat/README.md#activity-timeline',
            text: 'Activity timeline',
            notes: 'How the block sums up a run, and its tree of rows.'
        },
        KIT_LINKS.core
    ],
    heading: 'Follow an agent at work',
    intro:
        'The agent plans, queries, fans out, and hands part of the work to a sub-agent whose ' +
        'first call fails. The timeline summarizes the run as it goes, then folds to one line.',
    suggestions: [{text: 'Which desks are over their gross limit today?'}],
    createChatConfig: () => ({
        transport: new ScriptedChatTransport({delayMs: 20, respond: () => createRun()}),
        tools: TOOLS
    })
};

export const timelinePanel = chatDemoPanel(DEMO);

//------------------
// Implementation
//------------------
function createRun(): ScriptedItem[] {
    const pause = (ms: number) => [scriptedDelay(ms)];
    return [
        toolCallEvents(
            'update_plan',
            {
                items: [
                    {title: 'Load desk limits', status: 'active'},
                    {title: 'Pull gross exposure per desk', status: 'pending'},
                    {title: 'Compare to limits and flag breaches', status: 'pending'}
                ]
            },
            {toolCallId: 'plan1', result: 'ok'}
        ),
        toolCallEvents(
            'run_sql',
            {sql: 'SELECT desk, gross_limit FROM limits WHERE as_of = :today'},
            {toolCallId: 'sql1', result: [{desk: 'Technology', gross_limit: 250_000_000}]}
        ),
        pause(400),
        textEvents('Six desks have limits today. Pulling gross exposure for each in parallel.', {
            messageId: 'n1'
        }),
        ['Technology', 'Regional Banks', 'Energy'].map((desk, idx) =>
            toolCallEvents('query_exposure', {desk}, {toolCallId: `q${idx + 1}`, result: {desk}})
        ),
        pause(400),
        subagentEvents(
            'Limits Checker',
            [
                toolCallEvents(
                    'read_policy',
                    {file: 'Risk Policy 2026.pdf'},
                    {toolCallId: 'p1', result: 'Gross limits apply per desk.'}
                ),
                toolCallEvents(
                    'fetch_marks',
                    {url: 'GET marks-service/v2/marks'},
                    {toolCallId: 'm1', error: '504 Timeout'}
                ),
                pause(400),
                toolCallEvents(
                    'fetch_marks',
                    {url: 'GET marks-service/v2/marks'},
                    {toolCallId: 'm2', result: {marks: 6}}
                )
            ],
            {
                subagentRunId: 'agent1',
                description: 'Compare exposure to limits and explain breaches',
                result: '2 desks over limit. Technology at 112%, Regional Banks at 104%.'
            }
        ),
        toolCallEvents(
            'update_plan',
            {
                items: [
                    {title: 'Load desk limits', status: 'done'},
                    {title: 'Pull gross exposure per desk', status: 'done'},
                    {title: 'Compare to limits and flag breaches', status: 'done'}
                ]
            },
            {toolCallId: 'plan2', result: 'ok'}
        ),
        textEvents(
            'Two desks are over their gross limit: **Technology (112%)** and **Regional Banks (104%)**.',
            {messageId: 'answer'}
        )
    ];
}

/** The plan, inline in the reply, and the backend tools shown in the timeline. */
const TOOLS: ChatToolSpec[] = [
    {
        name: 'update_plan',
        displayName: 'Update plan',
        display: 'inline',
        renderer: (part, context) => planChecklist({part, context})
    },
    {name: 'run_sql', displayName: 'Load desk limits', display: 'timeline'},
    {name: 'query_exposure', displayName: 'Query exposure', display: 'timeline'},
    {name: 'read_policy', displayName: 'Read policy', display: 'timeline'},
    {name: 'fetch_marks', displayName: 'Fetch intraday marks', display: 'timeline'}
];

type PlanStatus = 'pending' | 'active' | 'done' | 'skipped';

interface PlanItem {
    title: string;
    status: PlanStatus;
}

interface PlanChecklistProps extends HoistProps {
    part: ChatToolCallPart;
    context: ChatPartRenderContext;
}

/**
 * The plan in a call to `update_plan`: each step with its status, and how far the agent is. Each
 * call holds a snapshot of the plan, so the active step spins only in the latest call of a reply
 * that is still running. An earlier call, or a reply that has ended, shows it as a static marker.
 */
const planChecklist = hoistCmp.factory<PlanChecklistProps>({
    displayName: 'PlanChecklist',
    className: 'tb-plan-checklist',

    render({className, part, context}) {
        const items = (part.input as {items?: PlanItem[]})?.items;
        if (!isArray(items)) return null;

        const activeIdx = items.findIndex(it => it.status === 'active'),
            position = activeIdx >= 0 ? activeIdx + 1 : items.filter(isDone).length,
            live = isLivePlan(part, context);
        return div({
            className,
            children: [
                div({
                    className: 'tb-plan-checklist__head',
                    children: `Plan · ${position} of ${items.length}`
                }),
                ul({
                    className: 'tb-plan-checklist__list',
                    children: items.map((it, idx) =>
                        li({
                            key: idx,
                            className: `tb-plan-checklist__item tb-plan-checklist__item--${it.status}`,
                            children: [
                                span({
                                    className: 'tb-plan-checklist__icon',
                                    children:
                                        it.status === 'active' && !live
                                            ? Icon.arrowRight()
                                            : (STATUS_ICONS[it.status]?.() ?? Icon.circle())
                                }),
                                span(it.title)
                            ]
                        })
                    )
                })
            ]
        });
    }
});

const STATUS_ICONS: Record<PlanStatus, () => ReactNode> = {
    done: () => Icon.check(),
    active: () => chatSpinner(),
    pending: () => Icon.circle(),
    skipped: () => Icon.slashedCircle()
};

/** True if the part is the reply's latest call to `update_plan` and the reply is still running. */
function isLivePlan(part: ChatToolCallPart, context: ChatPartRenderContext): boolean {
    const message = find(context.host?.messages, {id: context.messageId});
    if (!message || !['pending', 'streaming'].includes(message.status)) return false;

    const latest = findLast(
        message.parts,
        it => it.type === 'toolCall' && it.toolName === 'update_plan'
    );
    return latest?.id === part.id;
}

function isDone(item: PlanItem): boolean {
    return item.status === 'done';
}
