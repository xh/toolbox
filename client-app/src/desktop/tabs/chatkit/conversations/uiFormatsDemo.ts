import type {
    ChatUiProgressBarSpecProps,
    ChatUiStatCardStripSpecProps
} from '@xh/hoist-chat-kit/desktop/cmp/genui';
import {
    chatUiMarkdownSpec,
    chatUiProgressBarSpec,
    chatUiStackSpec,
    chatUiStatCardStripSpec
} from '@xh/hoist-chat-kit/desktop/cmp/genui';
import type {ChatUiAdapter, ChatUiDeliveryMode, ChatUiDocument} from '@xh/hoist-chat-kit/genui';
import {ChatUiCatalog, chatUiTagFormat} from '@xh/hoist-chat-kit/genui';
import {openUiLangAdapter, openUiLangFormat} from '@xh/hoist-chat-kit/genui/openui';
import type {ScriptedItem} from '@xh/hoist-chat-kit/transport';
import {
    dataEvents,
    ScriptedChatTransport,
    scriptedDelay,
    textEvents,
    toolCallEvents
} from '@xh/hoist-chat-kit/transport';
import {buttonGroup, button} from '@xh/hoist/cmp/button';
import {pre} from '@xh/hoist/cmp/layout';
import type {PlainObject} from '@xh/hoist/core';
import {XH} from '@xh/hoist/core';
import {Icon} from '@xh/hoist/icon';
import {dropRightWhile} from 'lodash';
import {wrapperOptionGroup} from '../../../common/Wrapper';
import type {ChatDemoSpec} from '../common/ChatDemo';
import {chatDemoPanel, KIT_LINKS} from '../common/ChatDemo';
import './UiFormats.scss';

/**
 * UI Formats: one answer, delivered over each wire the kit reads - a component tool call, a tag in
 * the text, a `show_ui` document, an `xh.chat.ui` data part, an OpenUI Lang program in the text,
 * an `openui` data part, and a custom protocol through an adapter. Each reply shows its wire
 * under the rendered answer.
 */
const DEMO: ChatDemoSpec = {
    pageId: 'uiFormats',
    description: [
        'The same answer - a desk summary - arrives over **each wire the kit reads**. Pick one,',
        'watch it render as it streams, and read its wire in the code block under it.',
        '',
        '- **Component tools**: a `show_stat_card_strip` call, checked against the props schema.',
        '- **Tags**: `<ui-statCardStrip .../>` in the reply text, read by `chatUiTagFormat()`.',
        '- **UI document**: the `show_ui` tool, or an `xh.chat.ui` data part, for a nested answer.',
        '- **OpenUI Lang**: a program in the text, read by `openUiLangFormat()`, or in an `openui`',
        '  data part, read by `openUiLangAdapter()`.',
        "- **A custom protocol**: a payload of the app's own shape, which a `ChatUiAdapter`",
        '  translates into a document.',
        '',
        'Tools and tags carry one **standalone** component. The progress bars are not standalone,',
        'so only the nested wires show them. The data parts stream as growing snapshots: watch',
        'the placeholders while `isPartial` is set.',
        '',
        'The rail buttons show **what the model is told** for each mode: the catalog writes the',
        'prompt for each wire from the same specs that parse it.'
    ],
    kitApi: [
        'ChatUiCatalogConfig.textFormats',
        'chatUiTagFormat',
        'openUiLangFormat',
        'openUiLangAdapter',
        'ChatUiAdapter.translate',
        'createDataRenderers',
        'ChatUiDocument.isPartial',
        'toPrompt'
    ],
    links: [
        KIT_LINKS.genui,
        {
            url: '$CK/genui/openui/README.md',
            text: 'OpenUI Lang format',
            notes: 'The format and the adapter, their options and limits.'
        },
        KIT_LINKS.protocols
    ],
    heading: 'One answer, every wire',
    intro:
        'Each prompt sends the same desk summary over a different wire. The reply shows the ' +
        'rendered answer, then the wire it came over.',
    suggestions: [
        {text: 'Send it as a component tool call', icon: Icon.wrench()},
        {text: 'Send it as a tag in the text', icon: Icon.code()},
        {text: 'Send it as a show_ui document', icon: Icon.treeList()},
        {text: 'Send it as an xh.chat.ui data part', icon: Icon.database()},
        {text: 'Send it as an OpenUI Lang program in the text', icon: Icon.experiment()},
        {text: 'Send it as an openui data part', icon: Icon.experiment()},
        {text: 'Send it through a custom protocol adapter', icon: Icon.link()},
        {text: 'Send it over every wire', icon: Icon.layout()}
    ],
    options: () => [
        wrapperOptionGroup({
            label: 'What the model is told',
            info: 'The prompt the catalog writes for each mode, from the specs that parse it.',
            children: buttonGroup({
                outlined: true,
                width: '100%',
                children: PROMPT_MODES.map(mode =>
                    button({
                        text: mode,
                        flex: 1,
                        tooltip: `Show the catalog's prompt for the ${mode} mode`,
                        onClick: () => showPrompt(mode)
                    })
                )
            })
        })
    ],
    createChatConfig: () => {
        const catalog = createCatalog();
        return {
            transport: new ScriptedChatTransport({
                delayMs: 30,
                // A component tool runs in the browser, and the turn takes a second step for
                // its result. That step only closes the reply.
                respond: (request, {stepIndex, userMessage}) =>
                    stepIndex > 0
                        ? textEvents('Pick another wire to compare.')
                        : createReply(userMessage?.text ?? '')
            }),
            catalog,
            dataRenderers: catalog.createDataRenderers([
                openUiLangAdapter({root: 'stack'}),
                DESK_REPORT_ADAPTER
            ])
        };
    }
};

export const uiFormatsPanel = chatDemoPanel(DEMO);

//------------------
// Implementation
//------------------
const PROMPT_MODES: ChatUiDeliveryMode[] = ['tools', 'tags', 'document', 'openui'];

/**
 * The page's catalog. `textFormats` replaces the default tag format, so it lists that format too:
 * the chat reads both tags and OpenUI Lang in reply text. `modes` names the wires the chat sends
 * tools for - the component tools and `show_ui`.
 */
export function createCatalog(): ChatUiCatalog {
    return new ChatUiCatalog({
        components: [
            chatUiStatCardStripSpec(),
            chatUiStackSpec(),
            chatUiProgressBarSpec(),
            chatUiMarkdownSpec()
        ],
        textFormats: [chatUiTagFormat(), openUiLangFormat({root: 'stack'})],
        modes: ['tools', 'document']
    });
}

function showPrompt(mode: ChatUiDeliveryMode) {
    XH.alert({
        title: `What the model is told - ${mode}`,
        className: 'tb-ui-formats-prompt',
        message: pre({
            className: 'tb-ui-formats-prompt__text',
            children: createCatalog().toPrompt({modes: [mode]})
        })
    });
}

//------------------
// The answer
//------------------
const DESK = 'Rates desk';

const CARDS: ChatUiStatCardStripSpecProps['cards'] = [
    {
        label: 'P&L',
        value: 1250000,
        format: 'currency',
        decimals: 0,
        delta: 0.042,
        deltaFormat: 'percent',
        deltaLabel: 'vs. last week'
    },
    {label: 'Gross exposure', value: 41800000, format: 'currency', decimals: 0},
    {label: 'Limit breaches', value: 2, intent: 'danger'}
];

const BARS: ChatUiProgressBarSpecProps[] = [
    {
        label: 'VaR against limit',
        value: 0.62,
        max: 1,
        format: 'percent',
        intent: 'warning',
        target: 0.75
    },
    {label: 'Gross against limit', value: 41.8, max: 50, intent: 'primary'}
];

/**
 * The nested answer as a document: a titled stack of stat cards over a column of progress bars,
 * one element per bar.
 */
function createDocument(isPartial = false): ChatUiDocument {
    return {
        root: 'desk',
        elements: {
            desk: {component: 'stack', props: {title: DESK}, children: ['figures', 'limits']},
            figures: {component: 'statCardStrip', props: {cards: CARDS}},
            limits: {component: 'stack', props: {}, children: BARS.map((_, idx) => `limit${idx}`)},
            ...Object.fromEntries(
                BARS.map((props, idx) => [`limit${idx}`, {component: 'progressBar', props}])
            )
        },
        isPartial
    };
}

/** The nested answer as an OpenUI Lang program. */
const OPEN_UI_PROGRAM = [
    `root = Stack([figures, limits], "column", "medium", "${DESK}")`,
    `figures = StatCardStrip(${toOpenUiValue(CARDS)})`,
    `limits = Stack([${BARS.map((_, idx) => `limit${idx}`).join(', ')}])`,
    ...BARS.map(
        ({label, value, max, format, intent, target}, idx) =>
            `limit${idx} = ProgressBar(${toOpenUiArgs([label, value, max, format, intent, target])})`
    )
].join('\n');

/** The answer's single-component form, as a tag. Values that are JSON go in single quotes. */
const TAG = `<ui-statCardStrip cards='${JSON.stringify(CARDS)}'/>`;

//------------------
// A custom protocol
//------------------
/**
 * A payload of the app's own shape, as a server might send it: a title, figures and limits. The
 * adapter translates it into a document. The chat calls `translate()` with `isPartial` while the
 * reply still streams, and the adapter passes it on, so the catalog shows placeholders for the
 * elements that have not arrived.
 */
interface DeskReport {
    title?: string;
    figures?: Array<{label: string; value: number; format?: 'currency'; decimals?: number}>;
    limits?: Array<{label: string; used: number; limit: number}>;
}

const DESK_REPORT_ADAPTER: ChatUiAdapter = {
    dataType: 'desk-report',
    translate: (payload: DeskReport, {isPartial}): ChatUiDocument => ({
        root: 'report',
        elements: {
            report: {
                component: 'stack',
                props: {title: payload.title ?? ''},
                // Name every part the protocol has. While the document is partial, a part that
                // has not arrived shows as a placeholder.
                children: ['figures', 'limits']
            },
            // This protocol sends each part whole, so a part that has arrived is complete. Mark
            // it so, and it renders in full while the rest streams.
            ...(payload.figures
                ? {
                      figures: {
                          component: 'statCardStrip',
                          props: {cards: payload.figures},
                          isPartial: false
                      }
                  }
                : {}),
            ...(payload.limits
                ? {
                      limits: {
                          component: 'stack',
                          isPartial: false,
                          props: {},
                          children: payload.limits.map((_, idx) => `limit${idx}`)
                      },
                      ...Object.fromEntries(
                          payload.limits.map((it, idx) => [
                              `limit${idx}`,
                              {
                                  component: 'progressBar',
                                  isPartial: false,
                                  props: {label: it.label, value: it.used, max: it.limit}
                              }
                          ])
                      )
                  }
                : {})
        },
        isPartial
    })
};

const DESK_REPORT: DeskReport = {
    title: DESK,
    figures: [
        {label: 'P&L', value: 1250000, format: 'currency', decimals: 0},
        {label: 'Gross exposure', value: 41800000, format: 'currency', decimals: 0}
    ],
    limits: [
        {label: 'VaR used, $M', used: 6.2, limit: 10},
        {label: 'Gross used, $M', used: 41.8, limit: 50}
    ]
};

//------------------
// The script
//------------------
interface Wire {
    prompt: string;
    heading: string;
    /** The reply: what it says, the events that deliver the answer, and the wire to show. */
    reply: () => ScriptedItem[];
}

const WIRES: Wire[] = [
    {
        prompt: 'Send it as a component tool call',
        heading: 'A component tool call',
        reply: () => [
            textEvents(
                `Here is the ${DESK}, as a \`show_stat_card_strip\` call. The browser checks its props, ` +
                    'and the cards render as the arguments stream. A tool shows one ' +
                    'standalone component, so the progress bars, which are not standalone, ' +
                    'cannot come this way.'
            ),
            toolCallEvents('show_stat_card_strip', {cards: CARDS}, {chunkSize: 8}),
            wireBlock('show_stat_card_strip(' + JSON.stringify({cards: CARDS}, null, 2) + ')')
        ]
    },
    {
        prompt: 'Send it as a tag in the text',
        heading: 'A tag in the text',
        reply: () => [
            textEvents(
                `Here is the ${DESK}, as a tag in this text. While the tag streams it shows as a ` +
                    'placeholder. A tag, like a tool, carries one standalone component, so no ' +
                    'progress bars here either.\n\n' +
                    TAG,
                {chunkSize: 4}
            ),
            textEvents('The tag below sits in a code fence, so it stays text and does not render:'),
            wireBlock(TAG)
        ]
    },
    {
        prompt: 'Send it as a show_ui document',
        heading: 'A show_ui document',
        reply: () => [
            textEvents(
                `Here is the whole ${DESK}, as a \`show_ui\` document. A document nests ` +
                    'components, so the stack holds the stat cards and the progress bars.'
            ),
            toolCallEvents('show_ui', documentInput(), {chunkSize: 10}),
            wireBlock('show_ui(' + JSON.stringify(documentInput(), null, 2) + ')')
        ]
    },
    {
        prompt: 'Send it as an xh.chat.ui data part',
        heading: 'An xh.chat.ui data part',
        reply: () => {
            const id = XH.genId();
            return [
                textEvents(
                    `Here is the ${DESK}, as an \`xh.chat.ui\` data part - a document a server ` +
                        'sends as data, not as a tool. It arrives as growing snapshots with ' +
                        '`isPartial: true`, so the part still to come shows as a placeholder.'
                ),
                dataEvents('xh.chat.ui', partialDocument(), {id}),
                scriptedDelay(1500),
                dataEvents('xh.chat.ui', createDocument(), {id}),
                wireBlock(JSON.stringify(createDocument(), null, 2), 'an `xh.chat.ui` data part')
            ];
        }
    },
    {
        prompt: 'Send it as an OpenUI Lang program in the text',
        heading: 'An OpenUI Lang program in the text',
        reply: () => [
            textEvents(
                `Here is the ${DESK}, as an OpenUI Lang program in this text. The format renders ` +
                    'each statement as it streams.\n\n' +
                    '```openui-lang\n' +
                    OPEN_UI_PROGRAM +
                    '\n```',
                {chunkSize: 4}
            ),
            textEvents(
                'The fence that holds the program is tagged `openui-lang`. The copy below is ' +
                    'tagged `text`, so it stays code:'
            ),
            wireBlock(OPEN_UI_PROGRAM)
        ]
    },
    {
        prompt: 'Send it as an openui data part',
        heading: 'An openui data part',
        reply: () => {
            const id = XH.genId(),
                lines = OPEN_UI_PROGRAM.split('\n');
            return [
                textEvents(
                    `Here is the ${DESK}, as an OpenUI Lang program in an \`openui\` data part. ` +
                        '`openUiLangAdapter()` translates it into a document. The program grows ' +
                        'one statement per snapshot.'
                ),
                ...lines.flatMap((_, idx) => [
                    dataEvents('openui', {program: lines.slice(0, idx + 1).join('\n')}, {id}),
                    scriptedDelay(900)
                ]),
                wireBlock(OPEN_UI_PROGRAM, 'an `openui` data part, with this program as its data')
            ];
        }
    },
    {
        prompt: 'Send it through a custom protocol adapter',
        heading: 'A custom protocol, through an adapter',
        reply: () => {
            const id = XH.genId(),
                {title, figures} = DESK_REPORT;
            return [
                textEvents(
                    `Here is the ${DESK}, as a \`desk-report\` payload - a shape of the app's own. ` +
                        'A `ChatUiAdapter` translates it into a document, with `isPartial` from ' +
                        'its context while the reply streams.'
                ),
                dataEvents('desk-report', {title}, {id}),
                scriptedDelay(900),
                dataEvents('desk-report', {title, figures}, {id}),
                scriptedDelay(900),
                dataEvents('desk-report', DESK_REPORT, {id}),
                wireBlock(JSON.stringify(DESK_REPORT, null, 2), 'a `desk-report` data part')
            ];
        }
    }
];

const ALL_PROMPT = 'Send it over every wire';

/** The reply to a message: one wire, or every wire under its heading. Any other text gets all. */
export function createReply(text: string): ScriptedItem[] {
    const wire = WIRES.find(it => it.prompt === text);
    if (wire) return [scriptedDelay(300), ...wire.reply()];

    return [
        scriptedDelay(300),
        textEvents(
            text === ALL_PROMPT
                ? 'Here is the same answer over every wire, one after another.'
                : 'Pick a wire from the suggestions. Meanwhile, here is the answer over each.'
        ),
        ...WIRES.flatMap(({heading, reply}, idx) => [
            textEvents(`### ${idx + 1}. ${heading}`),
            ...reply()
        ])
    ];
}

/** A fenced block that shows a wire as text. Tagged `text`, so no format reads it. */
function wireBlock(wire: string, what?: string): ScriptedItem {
    const intro = what ? `On the wire, ${what}:` : 'On the wire:';
    return textEvents(`${intro}\n\n\`\`\`text\n${wire}\n\`\`\``, {chunkSize: 40});
}

/** The `show_ui` tool's input: the document, without the flag that only a data part sets. */
function documentInput(): PlainObject {
    const {isPartial, ...doc} = createDocument();
    return doc;
}

/**
 * The document with only its frame and figures, the limits still to come. The figures are
 * complete, and say so with `isPartial: false`, so all three cards show while the rest streams.
 */
function partialDocument(): ChatUiDocument {
    const doc = createDocument(true);
    return {
        ...doc,
        elements: {desk: doc.elements.desk, figures: {...doc.elements.figures, isPartial: false}}
    };
}

/** Positional arguments as OpenUI Lang: null for a gap, and none after the last value. */
function toOpenUiArgs(args: unknown[]): string {
    return dropRightWhile(args, it => it == null)
        .map(it => (it == null ? 'null' : toOpenUiValue(it)))
        .join(', ');
}

/** A value as OpenUI Lang: JSON, with bare keys and a space after each comma between items. */
function toOpenUiValue(value: unknown): string {
    return JSON.stringify(value)
        .replace(/"([a-zA-Z_][a-zA-Z0-9_]*)":/g, '$1: ')
        .replace(/,(?=[a-zA-Z_{])/g, ', ');
}
