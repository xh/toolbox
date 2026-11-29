import {ChatUiCatalog} from '@xh/hoist-chat-kit/genui';
import {
    chatUiBadgesSpec,
    chatUiCalloutSpec,
    chatUiCardSpec,
    chatUiChartSpec,
    chatUiGridSpec,
    chatUiInputSpecs,
    chatUiProgressBarsSpec,
    chatUiPropertyTableSpec,
    chatUiSectionSpec,
    chatUiSeparatorSpec,
    chatUiStackSpec,
    chatUiStatCardsSpec,
    chatUiTabsSpec,
    chatUiTextSpec,
    chatUiTreeMapSpec
} from '@xh/hoist-chat-kit/desktop/cmp/genui';

/**
 * The generative UI catalog for the Chat Kit demos, with every built-in component.
 *
 * Standalone components each have a tool: `show_stat_cards`, `show_grid`, `show_chart`,
 * `show_card`, `show_callout` and `show_treemap`. The rest - the stack, tabs, section, separator,
 * text, badges, property table, progress bars, and the form with its inputs and buttons - show
 * only nested in a `show_ui` document.
 */
export function createCatalog(): ChatUiCatalog {
    return new ChatUiCatalog({
        components: [
            // Standalone, each with a tool.
            chatUiStatCardsSpec(),
            chatUiGridSpec({maxRows: 50}),
            chatUiChartSpec(),
            chatUiCardSpec(),
            chatUiCalloutSpec(),
            chatUiTreeMapSpec(),
            // Containers and parts, for nested answers.
            chatUiStackSpec(),
            chatUiTabsSpec(),
            chatUiSectionSpec(),
            chatUiSeparatorSpec(),
            chatUiTextSpec(),
            chatUiBadgesSpec(),
            chatUiProgressBarsSpec(),
            chatUiPropertyTableSpec(),
            // A form, a button and an input of each kind.
            ...chatUiInputSpecs()
        ],
        modes: ['tools', 'document'],
        instructions: [
            'The user is a portfolio manager.',
            '- Lead with a row of stat cards for headline numbers. Use a grid for positions or ' +
                'trades, a chart for performance over time, a treemap for where the money sits, ' +
                'and a card for the details of a single security.',
            '- Flag a breach or a risk with a callout, before the detail.',
            '- In a show_ui document, show weights or usage against a limit as progress bars, ' +
                'facts that need no card as a property table, and labels as badges. Group detail ' +
                'by item in tabs or sections.',
            '- To ask the user for values, put inputs and a button in a form in a show_ui ' +
                'document. The button sends the values with its message.'
        ].join('\n')
    });
}
