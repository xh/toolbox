import {
    chatUiCategoryChartSpec,
    chatUiChartSpec,
    chatUiGridSpec,
    chatUiTimeSeriesChartSpec
} from '@xh/hoist-chat-kit/desktop/cmp/genui';
import {ChatUiCatalog} from '@xh/hoist-chat-kit/genui';
import type {ChatEvent, ScriptedItem} from '@xh/hoist-chat-kit/transport';
import {
    ScriptedChatTransport,
    scriptedDelay,
    textEvents,
    toolCallEvents
} from '@xh/hoist-chat-kit/transport';
import type {PlainObject} from '@xh/hoist/core';
import {Icon} from '@xh/hoist/icon';
import type {ChatDemoSpec} from '../common/ChatDemo';
import {chatDemoPanel, KIT_LINKS, tabSourceLink} from '../common/ChatDemo';
import {
    createResults,
    DAILY_PNL_ID,
    DESK_TRADES_ID,
    POSITIONS_ID,
    SYMBOL_DESK_PNL_ID,
    SYMBOL_PNL_ID,
    TRADES_ID
} from './dataByReferenceResults';
import {SyntheticDataSource} from './syntheticData';

/** The page's prompts, which the script answers. */
export const PROMPTS = {
    preview: 'Preview all 85,000 trades',
    complete: 'Show Rates desk buys from 2,500 trades',
    top: 'Show the top 20 trades by P&L',
    paged: 'Browse every trade, newest first',
    scale: 'Show the whole book: 50,000 positions by 30 columns',
    all: 'Show every way a grid loads',
    timeSeries: 'Chart cumulative P&L by desk over time',
    category: 'Chart Equities desk P&L by symbol',
    chartTop: 'Chart the top 10 trades by P&L',
    chartRefused: 'Chart the P&L of every trade',
    chartSwitch: 'Chart P&L by symbol, to switch its axes',
    allCharts: 'Show every way a chart loads',
    resolved: 'Save my trades to files, and show them'
};

/** Files the scripted code writes, and the result each holds. A path not listed names nothing. */
export const FILES: Record<string, string> = {'out/trades.parquet': TRADES_ID};

type StepKey = Exclude<keyof typeof PROMPTS, 'all' | 'allCharts' | 'resolved'>;

/**
 * Data by Reference: tools announce result sets as artifacts, and the model shows them in grids and
 * charts by id, with a view. A data source loads the rows each needs, and sorts large results.
 */
const DEMO: ChatDemoSpec = {
    pageId: 'dataByReference',
    description: [
        'A tool announces its result as an **artifact**: its columns and row count, with no rows.',
        'The model shows it by id in a grid or a chart, with a view: columns, sort, filter and',
        'top. It never writes a row, so a result of 85,000 rows costs the model a few tokens.',
        '',
        "The chat's `ChatDataSource` loads the rows each component needs. This one makes them on",
        'demand, sorts them itself, and waits 100 to 300 ms per load, so loading states show. It',
        'logs each load to the console, with the columns asked for.',
        '',
        '`planLoad()` picks how each grid loads. Each prompt shows one plan:',
        '',
        '- **Preview**: the card loads its first 8 rows of a large result.',
        '- **Complete**: a filter needs every row, so 2,500 rows load in one request.',
        '- **Top**: the source sorts 85,000 rows by P&L, and returns the top 20.',
        '- **Paged**: the full grid pages through 85,000 rows in a sort the source applies. A',
        '  header sort loads again from the first row.',
        '- **Scale**: 50,000 rows by 30 columns, the most a full grid loads whole.',
        '',
        'Expand a card, or click View Full Table, to open the full grid.',
        '',
        'A chart card loads only the columns it plots, once it scrolls into view, up to 5,000',
        'rows. A larger result needs a top, or the card says why it cannot draw and offers the',
        'table. The expanded chart loads every column, so its switchers redraw with no new load.',
        '',
        'Some backends announce no artifact. The model writes a reference, such as a file path,',
        "and the source's `resolveAsync()` turns it into an artifact once the reply has ended.",
        'The last prompt shows a file that resolves, and one that names nothing.'
    ],
    kitApi: [
        'ChatDataSource',
        'ChatDataLoadSpec',
        'ChatArtifact',
        'ChatDataResolveSpec',
        'fromColumnar',
        'planLoad',
        'chatUiGridSpec',
        'chatUiChartSpec',
        'chatUiTimeSeriesChartSpec',
        'chatUiCategoryChartSpec',
        'ChatUiGrid.defaults'
    ],
    links: [
        tabSourceLink('conversations/syntheticData.ts', 'The data source.'),
        tabSourceLink('conversations/dataByReferenceResults.ts', 'The result sets.'),
        KIT_LINKS.genui,
        KIT_LINKS.genuiCmps
    ],
    heading: 'Show large results by reference',
    intro:
        'Each prompt announces a result and shows it in a grid or a chart. Watch the card ' +
        'footers, then expand a card.',
    suggestions: [
        {text: PROMPTS.preview, icon: Icon.table()},
        {text: PROMPTS.complete, icon: Icon.filter()},
        {text: PROMPTS.top, icon: Icon.sortDesc()},
        {text: PROMPTS.paged, icon: Icon.list()},
        {text: PROMPTS.scale, icon: Icon.gridLarge()},
        {text: PROMPTS.all, icon: Icon.layout()},
        {text: PROMPTS.timeSeries, icon: Icon.chartLine()},
        {text: PROMPTS.category, icon: Icon.chartBar()},
        {text: PROMPTS.chartTop, icon: Icon.sortDesc()},
        {text: PROMPTS.chartRefused, icon: Icon.warning()},
        {text: PROMPTS.chartSwitch, icon: Icon.chartBar()},
        {text: PROMPTS.allCharts, icon: Icon.layout()},
        {text: PROMPTS.resolved, icon: Icon.file()}
    ],
    createChatConfig: () => {
        const dataSource = new SyntheticDataSource({results: createResults(), files: FILES});
        return {
            transport: new ScriptedChatTransport({
                delayMs: 15,
                // Component tools run in the browser, and the turn takes a second step for their
                // results. That step only closes the reply.
                respond: (request, {stepIndex, userMessage}) =>
                    stepIndex > 0
                        ? textEvents('Expand a card to open it in full.')
                        : createReply(dataSource, userMessage?.text ?? '')
            }),
            catalog: createCatalog(),
            dataSource
        };
    }
};

export const dataByReferencePanel = chatDemoPanel(DEMO);

/** The page's catalog: a grid and three charts, each over an artifact by reference. */
export function createCatalog(): ChatUiCatalog {
    return new ChatUiCatalog({
        components: [
            chatUiGridSpec({byReference: true}),
            chatUiChartSpec({byReference: true}),
            chatUiTimeSeriesChartSpec(),
            chatUiCategoryChartSpec()
        ],
        modes: ['tools']
    });
}

//------------------
// Implementation
//------------------
interface Step {
    prompt: string;
    artifactId: string;
    text: string;
    /** The component tool, and its props other than the artifact id. */
    tool: string;
    props: PlainObject;
}

const GRID_STEPS: StepKey[] = ['preview', 'complete', 'top', 'paged', 'scale'],
    CHART_STEPS: StepKey[] = ['timeSeries', 'category', 'chartTop', 'chartRefused', 'chartSwitch'];

const STEPS: Record<StepKey, Step> = {
    preview: {
        prompt: PROMPTS.preview,
        artifactId: TRADES_ID,
        text:
            'The trade query returned **85,000 rows**. With no view, the card previews the ' +
            'first 8, and the full grid pages through the rest.',
        tool: 'show_grid',
        props: {title: 'Trades - all'}
    },
    complete: {
        prompt: PROMPTS.complete,
        artifactId: DESK_TRADES_ID,
        text:
            'This query returned **2,500 rows**. A filter needs every row, so the card loads ' +
            'the whole result in one request and filters it in the browser.',
        tool: 'show_grid',
        props: {
            title: 'Rates trades - buys',
            filter: [
                {field: 'desk', op: 'eq', value: 'Rates'},
                {field: 'side', op: 'eq', value: 'Buy'}
            ],
            sortBy: 'tradeDate|desc'
        }
    },
    top: {
        prompt: PROMPTS.top,
        artifactId: TRADES_ID,
        text:
            'The source sorts all **85,000 trades** by P&L and returns the top 20. The card ' +
            'previews 8 of them, and the full grid shows all 20.',
        tool: 'show_grid',
        props: {
            title: 'Top 20 trades by P&L',
            columns: ['tradeId', 'tradeDate', 'symbol', 'desk', 'trader', 'pnl'],
            sortBy: 'pnl|desc',
            top: 20
        }
    },
    paged: {
        prompt: PROMPTS.paged,
        artifactId: TRADES_ID,
        text:
            'Here are the **85,000 trades**, newest first. The source sorts them, and the full ' +
            'grid loads them a page at a time. Sort by a header to load again in that order.',
        tool: 'show_grid',
        props: {title: 'Trades - newest first', sortBy: 'tradeDate|desc'}
    },
    scale: {
        prompt: PROMPTS.scale,
        artifactId: POSITIONS_ID,
        text:
            'The book has **50,000 positions** across 30 columns. The card shows 6 of them. ' +
            'Expand it to load every row and column into one grid, with sort, Find and export.',
        tool: 'show_grid',
        props: {title: 'Positions - whole book', sortBy: 'mktVal|desc'}
    },
    timeSeries: {
        prompt: PROMPTS.timeSeries,
        artifactId: DAILY_PNL_ID,
        text:
            'The P&L query returned **3,000 rows**: 600 days for each of 5 desks. The chart ' +
            'loads all of them, but only the date, desk and cumulative P&L columns, and splits ' +
            'the series by desk.',
        tool: 'show_time_series_chart',
        props: {
            title: 'Cumulative P&L by desk',
            timeField: 'date',
            series: [{field: 'cumPnl', name: 'Cumulative P&L', splitBy: 'desk'}]
        }
    },
    category: {
        prompt: PROMPTS.category,
        artifactId: SYMBOL_DESK_PNL_ID,
        text:
            'This result has **150 rows**, one for each symbol on each desk. The chart loads ' +
            'them whole, and filters them to the Equities desk in the browser.',
        tool: 'show_category_chart',
        props: {
            title: 'Equities desk P&L by symbol',
            categoryField: 'symbol',
            series: [{field: 'pnl', name: 'P&L', colorBy: 'sign'}],
            filter: [{field: 'desk', op: 'eq', value: 'Equities'}]
        }
    },
    chartTop: {
        prompt: PROMPTS.chartTop,
        artifactId: TRADES_ID,
        text:
            'The source sorts all **85,000 trades** by P&L and returns only the top 10, with ' +
            'the two columns the chart plots.',
        tool: 'show_chart',
        props: {
            title: 'Top 10 trades by P&L',
            type: 'bar',
            x: 'tradeId',
            y: ['pnl'],
            sortBy: 'pnl|desc',
            top: 10
        }
    },
    chartRefused: {
        prompt: PROMPTS.chartRefused,
        artifactId: TRADES_ID,
        text:
            'A chart of all **85,000 trades** is past the 5,000 rows a chart plots, and has no ' +
            'top to cut it down. The card says so, and offers the table instead.',
        tool: 'show_chart',
        props: {title: 'P&L of every trade', type: 'line', x: 'tradeDate', y: ['pnl']}
    },
    chartSwitch: {
        prompt: PROMPTS.chartSwitch,
        artifactId: SYMBOL_PNL_ID,
        text:
            'Here is P&L for each of **30 symbols**. Expand the chart: it loads every column ' +
            'once, so switching the x or y column redraws from the rows already loaded.',
        tool: 'show_chart',
        props: {title: 'P&L by symbol', type: 'column', x: 'symbol', y: ['pnl']}
    }
};

/** The reply to a prompt: one plan, or all the plans of grids or of charts. */
export function createReply(source: SyntheticDataSource, text: string): ScriptedItem[] {
    const step = Object.values(STEPS).find(it => it.prompt === text);
    if (step) return [scriptedDelay(300), ...stepItems(source, step)];
    if (text === PROMPTS.resolved) return resolvedItems();

    const isCharts = text === PROMPTS.allCharts;
    return [
        scriptedDelay(300),
        textEvents(
            isCharts
                ? 'Here is one chart for each way a chart loads.'
                : 'Here is one grid for each way a grid loads.'
        ),
        ...(isCharts ? CHART_STEPS : GRID_STEPS).flatMap(it => stepItems(source, STEPS[it]))
    ];
}

function stepItems(source: SyntheticDataSource, step: Step): ScriptedItem[] {
    const {artifactId, text, tool, props} = step;
    return [
        artifactEvent(source, artifactId),
        textEvents(text),
        toolCallEvents(tool, {data: artifactId, ...props})
    ];
}

// Grids over files the model's code wrote, with no artifact announced. Each card waits while the
// reply streams, then the source resolves its file.
function resolvedItems(): ScriptedItem[] {
    return [
        scriptedDelay(300),
        textEvents(
            'My code wrote the trades to `out/trades.parquet`. The backend fixes that file only ' +
                'when this reply ends, so each card waits, then the app resolves its file.'
        ),
        toolCallEvents('show_grid', {
            data: 'out/trades.parquet',
            title: 'Trades file - newest first',
            sortBy: 'tradeDate|desc'
        }),
        textEvents('The archive file was never written, so the app finds nothing for it.'),
        toolCallEvents('show_grid', {data: 'out/archive.parquet', title: 'Archived trades file'})
    ];
}

// A tool's result set, as a server announces it: the columns and row count, with no rows.
function artifactEvent(source: SyntheticDataSource, id: string): ChatEvent[] {
    return [{type: 'CUSTOM', name: 'xh.chat.artifact', value: source.artifact(id)}];
}
