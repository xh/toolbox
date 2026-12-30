import {ChatUiCatalog} from '@xh/hoist-chat-kit/genui';
import {
    ScriptedChatTransport,
    scriptedDelay,
    textEvents,
    toolCallEvents
} from '@xh/hoist-chat-kit/transport';
import type {ChatRunRequest, ScriptedRequestContext} from '@xh/hoist-chat-kit/transport';
import type {ChatDemoSpec} from '../common/ChatDemo';
import {chatDemoPanel, KIT_LINKS, tabSourceLink} from '../common/ChatDemo';
import type {LiquidityLadderProps} from './liquidityLadder';
import {liquidityLadderSpec} from './liquidityLadder';

/**
 * App Components: a catalog component the app writes for its own domain - a liquidity ladder that
 * shows how many days each position takes to sell.
 */
const DEMO: ChatDemoSpec = {
    pageId: 'appComponents',
    description: [
        'The built-in specs cover tables, charts and cards. An app adds **components of its own**',
        'for its domain, each a `ChatUiComponentSpec`. This one is a liquidity ladder: how many',
        'days each position in a small-cap book takes to sell, if the desk trades a share of its',
        'average daily volume.',
        '',
        'The spec has a tight JSON schema, which the model sees as the tool `show_liquidity_ladder`',
        'and the catalog checks. `validate` refuses a symbol listed twice, which the schema cannot',
        "say. `render` draws Hoist components in the kit's `chatUiFrame`, and leaves out the last",
        'row while the props stream. `result` tells the model what the user sees.',
        '',
        'The participation rate is a **state prop**. Switch it on the card: `setProp()` writes it,',
        'and the ladder sorts and colors itself again, with no new turn.'
    ],
    kitApi: [
        'ChatUiComponentSpec',
        'ChatUiComponentSpec.stateProps',
        'ChatUiRenderContext.setProp',
        'ChatUiRenderContext.isPartial',
        'chatUiFrame',
        'chatUiSkeleton'
    ],
    links: [
        tabSourceLink('conversations/liquidityLadder.ts', 'The component spec.'),
        KIT_LINKS.genui
    ],
    heading: 'Ask how liquid the book is',
    intro:
        'The model answers with a component this app wrote. Change the participation rate on ' +
        'the card to see which names fall outside the five-day horizon.',
    suggestions: [
        {text: 'How quickly could we exit the small-cap book?'},
        {text: 'What if we only trade 10% of volume?'}
    ],
    createChatConfig: () => ({
        transport: new ScriptedChatTransport({delayMs: 10, respond: createResponse}),
        catalog: new ChatUiCatalog({components: [liquidityLadderSpec]})
    })
};

export const appComponentsPanel = chatDemoPanel(DEMO);

//------------------
// Implementation
//------------------
export function createResponse(
    request: ChatRunRequest,
    {stepIndex, userMessage}: ScriptedRequestContext
) {
    if (stepIndex > 0) {
        return [
            scriptedDelay(300),
            textEvents(
                'Switch the rate on the card to see the picture at 10%, 20% or 30% of volume.'
            )
        ];
    }

    const isSlow = /10%/.test(userMessage?.text ?? '');
    return [
        scriptedDelay(500),
        textEvents(
            isSlow
                ? 'At 10% of volume, five names take longer than five days to sell, and ASUR ' +
                      'takes about three weeks:'
                : 'At 20% of daily volume, most of the book sells within two days. Three names ' +
                      'take longer than the five-day horizon:'
        ),
        toolCallEvents('show_liquidity_ladder', createLadder(isSlow ? 0.1 : 0.2), {chunkSize: 24})
    ];
}

export function createLadder(participation: number): LiquidityLadderProps {
    return {
        title: 'Small-cap book - days to sell',
        participation,
        horizonDays: 5,
        positions: SMALL_CAP_BOOK.map(([symbol, shares, price, adv]) => ({
            symbol,
            marketValue: shares * price,
            shares,
            adv
        }))
    };
}

// Symbol, shares held, price and average daily volume in shares. Sample figures.
const SMALL_CAP_BOOK: Array<[string, number, number, number]> = [
    ['ALRM', 180000, 58, 420000],
    ['APPF', 60000, 232, 250000],
    ['CWAN', 400000, 27, 1800000],
    ['DOCN', 300000, 38, 1400000],
    ['AGYS', 90000, 105, 180000],
    ['SPSC', 55000, 180, 280000],
    ['BL', 150000, 54, 600000],
    ['VERX', 200000, 42, 900000],
    ['JAMF', 450000, 16, 700000],
    ['FRSH', 500000, 15, 3000000],
    ['PRO', 260000, 22, 500000],
    ['MITK', 600000, 9.5, 450000],
    ['QLYS', 40000, 135, 450000],
    ['DCBO', 120000, 40, 90000],
    ['ASUR', 350000, 10, 160000]
];
