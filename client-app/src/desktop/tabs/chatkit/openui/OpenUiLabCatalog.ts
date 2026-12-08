import {
    chatUiBadgeSpec,
    chatUiCalloutSpec,
    chatUiCardSpec,
    chatUiCategoryChartSpec,
    chatUiChartSpec,
    chatUiSeparatorSpec,
    chatUiGridSpec,
    chatUiIconSpec,
    chatUiInputSpecs,
    chatUiMarkdownSpec,
    chatUiProgressBarSpec,
    chatUiPropertyTableSpec,
    chatUiRecordCardSpec,
    chatUiStatCardStripSpec,
    chatUiStackSpec,
    chatUiTabContainerSpec,
    chatUiTimeSeriesChartSpec,
    chatUiTreeMapSpec,
    chatUiXYChartSpec
} from '@xh/hoist-chat-kit/desktop/cmp/genui';
import {ChatUiCatalog} from '@xh/hoist-chat-kit/genui';
import type {OpenUiToolSpec} from '@xh/hoist-chat-kit/genui/openui';
import {openUiLangFormat} from '@xh/hoist-chat-kit/genui/openui';

/** What the lab's catalog needs from the chat that uses it. */
export interface OpenUiLabCatalogConfig {
    /**
     * The chat tools that a program may call with `Query()`, with no click by the user. List only
     * tools that read, have no side effects, and need no approval. Default none.
     */
    queryTools?: OpenUiToolSpec[];
}

/**
 * The catalog of the OpenUI Lab: every component a model may use in an OpenUI Lang program. Each
 * is a Hoist component from the kit - the lab has no OpenUI components of its own.
 *
 * To offer the model a new component, add its spec to `components`. The format derives the
 * component's OpenUI name, its signature and its prompt text from the spec, and the inspector
 * reads the same catalog.
 *
 * The format runs program state: `$variables`, the expressions that read them, `@Set` and
 * `@Reset`, and `Query()` on the tools in `queryTools`. A program cannot change data.
 */
export function createOpenUiLabCatalog({
    queryTools = []
}: OpenUiLabCatalogConfig = {}): ChatUiCatalog {
    return new ChatUiCatalog({
        components: [
            // Layout. The stack is the root of every program.
            chatUiStackSpec(),
            chatUiTabContainerSpec(),
            chatUiCardSpec(),
            chatUiSeparatorSpec(),
            // Words and labels.
            chatUiMarkdownSpec(),
            chatUiCalloutSpec(),
            chatUiBadgeSpec(),
            // A status mark beside a line of text, such as a warning on a breach.
            chatUiIconSpec(),
            // Values that the model writes into the program.
            chatUiStatCardStripSpec({maxItems: 6}),
            chatUiPropertyTableSpec(),
            chatUiProgressBarSpec(),
            chatUiGridSpec({maxRows: 50}),
            chatUiChartSpec(),
            chatUiTreeMapSpec(),
            chatUiRecordCardSpec(),
            // Rows that a tool produced, named by artifact id.
            chatUiGridSpec({name: 'dataGrid', byReference: true}),
            // Series over time: rows a tool produced, by artifact id, or the rows of a Query. The
            // cap is low enough that a comparison of many symbols over two years shows its notice.
            chatUiTimeSeriesChartSpec({maxRows: TIME_SERIES_MAX_ROWS}),
            // Values across categories, such as P&L by sector: by artifact id, or the rows of a
            // Query. The cap is low enough that positions by symbol and fund show its notice.
            chatUiCategoryChartSpec({maxRows: CATEGORY_MAX_ROWS}),
            // One point per row, such as return against volatility: a scatter, a bubble or a line.
            chatUiXYChartSpec(),
            // A form, a button, and an input of each kind. Each input can bind a `$variable`.
            ...chatUiInputSpecs()
        ],
        textFormats: [openUiLangFormat({root: 'stack', bindings: true, queryTools})],
        // With only `openui` here, the chat sends no catalog tools: UI arrives as reply text.
        modes: ['openui'],
        instructions: INSTRUCTIONS
    });
}

//------------------
// Implementation
//------------------
const TIME_SERIES_MAX_ROWS = 2_000,
    CATEGORY_MAX_ROWS = 200;

// The generated prompt names two ways to show a tool's data, and does not say when to use which.
// These lines settle that, and say which chart fits which data.
const INSTRUCTIONS = [
    'The user explores a sample trading portfolio. There are two ways to show its data:',
    '- For a fixed view, call a data tool yourself first. Its result names its rows as an ' +
        'artifact. Show them by that id, with DataGrid or a chart below, and write its summary ' +
        'figures into StatCardStrip.',
    '- For a view that the user should change, such as its sector or its sort, bind an input ' +
        'to a $variable and read the data in the program with Query. A Query result has no ' +
        'artifact, so DataGrid cannot show it. Read its summary for StatCardStrip and its ' +
        'firstRows for a Grid or a chart, and set preview to the number of rows you show.',
    '- For prices or any other values over time, use TimeSeriesChart. Pass it the artifact id ' +
        'of a tool you called, or the firstRows of a Query. Use compare_prices and split the ' +
        'close by symbol to compare symbols.',
    '- For values across categories, such as P&L by sector or market value by fund, use ' +
        'CategoryChart, with the artifact id or the firstRows of a Query. Split a series by ' +
        'fund to compare funds, and put pnlReturn on a right axis as a line.',
    'Never make up a figure, a status, a history or a trend, and never show one series as ' +
        'another. If no tool has the data, leave it out and say in words what is missing.'
].join('\n');
