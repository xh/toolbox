import type {ChatModelConfig} from '@xh/hoist-chat-kit/core';
import {ChatModel} from '@xh/hoist-chat-kit/core';
import type {ChatSuggestion} from '@xh/hoist-chat-kit/desktop/cmp/chat';
import {chatClearButton, chatPanel} from '@xh/hoist-chat-kit/desktop/cmp/chat';
import {button} from '@xh/hoist/cmp/button';
import {box, code, div, hframe, span} from '@xh/hoist/cmp/layout';
import type {HoistProps} from '@xh/hoist/core';
import {creates, hoistCmp, HoistModel, managed, uses} from '@xh/hoist/core';
import {switchInput} from '@xh/hoist/cmp/input';
import {bindable} from '@xh/hoist/mobx';
import classNames from 'classnames';
import {isEmpty, isString} from 'lodash';
import type {ReactNode} from 'react';
import type {ToolboxLinkProps} from '../../../../core/cmp/ToolboxLink';
import {wrapper, wrapperOption, wrapperOptionGroup} from '../../../common/Wrapper';
import type {ChatKitPage} from '../ChatKitCatalog';
import {chatKitPage} from '../ChatKitCatalog';

/**
 * Links to the kit's docs and source, for the rail of any Chat Kit page. The `$CK` token routes a
 * markdown doc into Toolbox's own doc viewer, and a source path to the kit's GitHub repo.
 */
export const KIT_LINKS = {
    readme: {
        url: '$CK/README.md',
        text: 'Hoist Chat Kit',
        notes: 'The kit: what it provides and how to install it.'
    },
    docsIndex: {
        url: '$CK/docs/README.md',
        text: 'Documentation index',
        notes: 'Every doc, with a quick reference by task.'
    },
    core: {
        url: '$CK/core/README.md',
        text: 'Core models',
        notes: '`ChatModel`, messages, parts, tools and the composer model.'
    },
    transport: {
        url: '$CK/transport/README.md',
        text: 'Transports and codecs',
        notes: 'Scripted, Hoist, SSE and HTTP transports, and the codecs.'
    },
    desktop: {
        url: '$CK/desktop/cmp/chat/README.md',
        text: 'Desktop chat components',
        notes: 'Panel, list, composer, tool cards, sources and theming.'
    },
    genui: {
        url: '$CK/genui/README.md',
        text: 'Generative UI',
        notes: 'The catalog of components a model can show inline.'
    },
    genuiCmps: {
        url: '$CK/desktop/cmp/genui/README.md',
        text: 'Built-in generative UI components',
        notes: 'Every built-in spec: displays, containers, the form and its inputs.'
    },
    markdown: {
        url: '$CK/cmp/markdown/README.md',
        text: 'Streaming markdown',
        notes: 'The renderer behind every reply.'
    },
    threads: {
        url: '$CK/threads/README.md',
        text: 'Thread layer',
        notes: '`ChatThreadsModel` and the `ChatThreadStore` an app implements.'
    },
    workspace: {
        url: '$CK/desktop/cmp/workspace/README.md',
        text: 'Desktop workspace',
        notes: 'The full-page chat with a thread sidebar.'
    },
    threadList: {
        url: '$CK/desktop/cmp/threads/README.md',
        text: 'Desktop thread list',
        notes: 'The sidebar list of threads.'
    },
    architecture: {
        url: '$CK/docs/architecture.md',
        text: 'Architecture',
        notes: 'Layers, the flow of one turn and the extension seams.'
    },
    protocols: {
        url: '$CK/docs/protocols.md',
        text: 'Protocols',
        notes: 'AG-UI, Anthropic, OpenAI, A2UI, OpenUI and the Vercel AI SDK.'
    }
} satisfies Record<string, ToolboxLinkProps>;

/** The Toolbox source link for a file under the Chat Kit tab's folder. */
export function tabSourceLink(path: string, notes = 'This example.'): ToolboxLinkProps {
    return {url: `$TB/client-app/src/desktop/tabs/chatkit/${path}`, notes};
}

/**
 * One scripted conversation in the Conversations group. Each runs its own `ChatModel`, on a
 * `ScriptedChatTransport` for all but the live demo, so it needs no server, model or API key.
 */
export interface ChatDemoSpec {
    /** Id of the page in the catalog, which supplies the title and icon. */
    pageId: string;

    /** Rail intro, as markdown lines - what the demo shows and what to watch for. */
    description: string[];

    /** Kit APIs the demo rests on, listed in the rail as code. */
    kitApi?: string[];

    /** Rail links beyond this demo's own source. */
    links?: ToolboxLinkProps[];

    /** Heading for the empty conversation - what to try. */
    heading: string;

    /** Supporting text for the empty conversation - what to try and what to watch for. */
    intro: string;

    /**
     * The demo's prompts: cards in the empty conversation, then chips above the input. The script
     * answers only these, so Send accepts no other text.
     */
    suggestions: Array<ChatSuggestion | string>;

    /** Placeholder for the composer. */
    placeholder?: string;

    /** Rail option rows of the demo's own, shown after the display options. */
    options?: () => ReactNode[];

    /**
     * Content beside the chat, such as a panel that renders state the chat holds. It renders in
     * the context of the page's model, so it can look up a `ChatDemoModel` subclass.
     */
    aside?: () => ReactNode;

    /** Creates the config for the demo's ChatModel - its transport, tools and composer. */
    createChatConfig: () => ChatModelConfig;
}

/** The model behind a conversation page: the demo's `ChatModel` and the rail's display options. */
export class ChatDemoModel extends HoistModel {
    readonly spec: ChatDemoSpec;
    readonly page: ChatKitPage;

    @managed readonly chatModel: ChatModel;

    /** True to show the chat in a narrow frame docked to the right, as an app's side panel. */
    @bindable accessor docked = false;
    /** True to add `xh-chat--reduced-motion` above the chat, for the static twins of its cues. */
    @bindable accessor reducedMotion = false;

    constructor(spec: ChatDemoSpec) {
        super();
        this.spec = spec;
        this.page = chatKitPage(spec.pageId);
        this.chatModel = new ChatModel(this.createChatConfig());
        this.chatModel.addSendBlocker(() => this.offScriptReason);
    }

    /** The text of each prompt the script answers. */
    get prompts(): string[] {
        return this.spec.suggestions.map(it => (isString(it) ? it : (it.prompt ?? it.text)));
    }

    /**
     * Why the draft cannot be sent, or null. The script answers only its prompts, so it refuses
     * other text rather than fake a reply. An empty draft passes, so the demo's own buttons and
     * files sent alone still work.
     */
    get offScriptReason(): string {
        const {text, attachments} = this.chatModel.composerModel,
            draft = normalize(text);
        if (!draft || !isEmpty(attachments)) return null;
        return this.prompts.some(it => normalize(it) === draft)
            ? null
            : 'This demo is scripted. Send one of its prompts.';
    }

    /** The config for the chat. A subclass can extend it, such as with `prepareAgentState`. */
    protected createChatConfig(): ChatModelConfig {
        return this.spec.createChatConfig();
    }
}

/** The page for a conversation demo: a rail with the intro and display options, and its chat. */
export const chatDemoPage = hoistCmp.factory<HoistProps<ChatDemoModel>>({
    displayName: 'ChatDemoPage',
    model: uses(ChatDemoModel),

    render({model}) {
        const {spec, page, chatModel, docked, reducedMotion} = model,
            title = page.title,
            icon = page.icon();

        return wrapper({
            title,
            icon,
            description: [
                ...spec.description,
                ...(isEmpty(spec.kitApi)
                    ? []
                    : ['', `**Kit API:** ${spec.kitApi.map(it => `\`${it}\``).join(', ')}`])
            ],
            links: [
                tabSourceLink(`conversations/${spec.pageId}Demo.ts`),
                ...(spec.links ?? [KIT_LINKS.desktop, KIT_LINKS.core])
            ],
            options: [
                wrapperOptionGroup({
                    label: 'Display',
                    info: 'How the chat renders. The conversation itself comes from the script.',
                    children: [
                        wrapperOption({
                            label: 'Docked width',
                            info: `Shows the chat in a ${DOCKED_WIDTH} px frame at the right, as a side panel of an app. The kit compacts a chat this narrow.`,
                            control: switchInput({bind: 'docked'})
                        }),
                        wrapperOption({
                            label: 'Reduced motion',
                            info: span(
                                'Adds ',
                                code('xh-chat--reduced-motion'),
                                ', for the static twin of each cue.'
                            ),
                            control: switchInput({bind: 'reducedMotion'})
                        })
                    ]
                }),
                ...(spec.options?.() ?? [])
            ],
            children: withAside(
                dockedFrame({
                    docked,
                    children: chatPanel({
                        model: chatModel,
                        className: classNames(
                            'tb-chatkit-demo',
                            reducedMotion && 'xh-chat--reduced-motion'
                        ),
                        testId: `chatkit-${spec.pageId}`,
                        // The Wrapper centers its demo region's child, so fill it explicitly.
                        width: '100%',
                        height: '100%',
                        title,
                        icon,
                        compactHeader: true,
                        headerItems: [
                            span({
                                className: 'tb-chatkit-scripted',
                                title: 'The replies come from a script, not a model. The demo answers only its prompts. Live Model talks to a real one.',
                                children: 'Scripted'
                            }),
                            chatClearButton({
                                chatModel,
                                tooltip: 'Clear the conversation, to run the demo again'
                            })
                        ],
                        emptyStateProps: {icon: null, title: spec.heading, text: spec.intro},
                        suggestions: spec.suggestions,
                        composerProps: {
                            placeholder:
                                spec.placeholder ?? 'Scripted demo - send one of its prompts',
                            topItems: chatModel.isEmpty ? null : promptChips(model)
                        },
                        messageListProps: {assistantName: 'Chat Kit'}
                    })
                }),
                spec.aside?.()
            )
        });
    }
});

/** The demo's prompts as chips that send at once, for the turns after the first. */
function promptChips(model: ChatDemoModel): ReactNode {
    const {chatModel, prompts} = model;
    return div({
        className: 'tb-chatkit-prompts',
        children: prompts.map(text =>
            button({
                key: text,
                text,
                outlined: true,
                disabled: chatModel.isBusy,
                onClick: () => chatModel.sendAsync(text)
            })
        )
    });
}

/** Text for comparing a draft with a prompt: case, spacing and closing punctuation aside. */
function normalize(text: string): string {
    return (text ?? '')
        .trim()
        .replace(/[.?!]+$/, '')
        .replace(/\s+/g, ' ')
        .toLowerCase();
}

/** The demo region's content, with any aside at its right. */
function withAside(content: ReactNode, aside: ReactNode): ReactNode {
    if (!aside) return content;
    return hframe({
        // The demo region centers its child. Stretch, so the chat takes the free width.
        alignSelf: 'stretch',
        minHeight: 0,
        minWidth: 0,
        children: [box({flex: 1, minWidth: 380, children: content}), aside]
    });
}

/** Width of the docked frame, at or under the width where the kit compacts a chat. */
export const DOCKED_WIDTH = 380;

/**
 * The demo region's content, or with `docked` the same content in a narrow frame at the right,
 * as a side panel beside an app's own content.
 */
export const dockedFrame = hoistCmp.factory<HoistProps & {docked: boolean}>({
    displayName: 'ChatDockedFrame',
    model: false,

    render({docked, children}) {
        if (!docked) return children;
        return hframe({
            className: 'tb-chatkit-docked',
            children: [
                div({className: 'tb-chatkit-docked__app'}),
                box({
                    className: 'tb-chatkit-docked__frame',
                    width: DOCKED_WIDTH,
                    children
                })
            ]
        });
    }
});

/** A page component for a conversation demo, for the tab's content. */
export function chatDemoPanel(
    spec: ChatDemoSpec,
    createModel: () => ChatDemoModel = () => new ChatDemoModel(spec)
) {
    return hoistCmp.factory({
        displayName: `ChatDemo-${spec.pageId}`,
        model: creates(createModel),
        render: () => chatDemoPage()
    });
}
