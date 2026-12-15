import {ChatUiCatalog} from '@xh/hoist-chat-kit/genui';
import {
    chatUiBadgeSpec,
    chatUiCalloutSpec,
    chatUiCardSpec,
    chatUiCategoryChartSpec,
    chatUiChartSpec,
    chatUiGridSpec,
    chatUiIconSpec,
    chatUiInputSpecs,
    chatUiMarkdownSpec,
    chatUiProgressBarSpec,
    chatUiPropertyTableSpec,
    chatUiRecordCardSpec,
    chatUiSeparatorSpec,
    chatUiStackSpec,
    chatUiStatCardStripSpec,
    chatUiTabContainerSpec,
    chatUiTimeSeriesChartSpec,
    chatUiTreeMapSpec
} from '@xh/hoist-chat-kit/desktop/cmp/genui';

/**
 * The generative UI catalog for the Chat Kit demos and the Live Model page, with every built-in
 * component.
 *
 * Standalone components each have a tool: `show_stat_card_strip`, `show_grid`, `show_chart`,
 * `show_time_series_chart`, `show_category_chart`, `show_record_card`, `show_callout` and
 * `show_tree_map`. The rest - the stack, tab container, card, separator, markdown, badge, icon,
 * property table, progress bar, and the form with its inputs and buttons - show only nested in a
 * `show_ui` document.
 */
export function createCatalog(): ChatUiCatalog {
    return new ChatUiCatalog({
        components: [
            // Standalone, each with a tool.
            chatUiStatCardStripSpec(),
            chatUiGridSpec({maxRows: 50}),
            chatUiChartSpec(),
            chatUiTimeSeriesChartSpec(),
            chatUiCategoryChartSpec(),
            chatUiRecordCardSpec(),
            chatUiCalloutSpec(),
            chatUiTreeMapSpec(),
            // Containers and parts, for nested answers.
            chatUiStackSpec(),
            chatUiTabContainerSpec(),
            chatUiCardSpec(),
            chatUiSeparatorSpec(),
            chatUiMarkdownSpec(),
            chatUiBadgeSpec(),
            chatUiIconSpec(),
            chatUiProgressBarSpec(),
            chatUiPropertyTableSpec(),
            // A form, a button and an input of each kind.
            ...chatUiInputSpecs()
        ],
        modes: ['tools', 'document'],
        instructions: [
            'The user is a portfolio manager.',
            '- Lead with a stat card strip for headline numbers. Use a grid for positions or ' +
                'trades, a time series chart for performance over time, a category chart to compare ' +
                'groups, a tree map for where the money sits, ' +
                'and a record card for the details of a single security.',
            '- Flag a breach or a risk with a callout, before the detail.',
            '- In a show_ui document, show weights or usage against a limit as progress bars, ' +
                'facts that need no record card as a property table, labels as badges, and a ' +
                'status beside a line of text as an icon. Group ' +
                'detail by item in a tab container or in cards.',
            '- To ask the user for values, put inputs and a button in a form in a show_ui ' +
                'document. The button sends the values with its message.'
        ].join('\n')
    });
}
