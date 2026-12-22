import {cubeGrid} from '@xh/hoist/cmp/cubegrid';
import {box, hframe, vframe} from '@xh/hoist/cmp/layout';
import {propertyTable} from '@xh/hoist/cmp/propertytable';
import {sparkline} from '@xh/hoist/cmp/sparkline';
import {statCard, statCardStrip} from '@xh/hoist/cmp/statcard';
import {text} from '@xh/hoist/cmp/text';
import {creates, hoistCmp} from '@xh/hoist/core';
import {colChooserButton} from '@xh/hoist/desktop/cmp/button';
import {filterChooser} from '@xh/hoist/desktop/cmp/filter';
import {groupingChooser} from '@xh/hoist/desktop/cmp/grouping';
import {slider} from '@xh/hoist/desktop/cmp/input';
import {panel} from '@xh/hoist/desktop/cmp/panel';
import {toolbar} from '@xh/hoist/desktop/cmp/toolbar';
import {Icon} from '@xh/hoist/icon';
import {wrapper, wrapperAction, wrapperOption} from '../../common/Wrapper';
import {CubePerformancePanelModel} from './CubePerformancePanelModel';
import {positionColumnNotes} from './PositionColumnNotes';

export const cubePerformancePanel = hoistCmp.factory({
    model: creates(CubePerformancePanelModel),
    render({model}) {
        return wrapper({
            title: 'Cube Performance',
            icon: Icon.gauge(),
            description: [
                'A cube grid stays responsive while its data streams. Press **Start** to move the',
                'price of random positions, and watch what each update costs.',
                '',
                'Each stage does only the work a change needs:',
                '',
                '- **Aggregation.** The View re-aggregates only the fields listed in `changedFields`,',
                'on the rows above the changed positions.',
                "- **Rows.** The View reuses unchanged rows, so the grid's store skips them.",
                '- **Stores.** A small change applies as a patch, so its cost follows the size of the',
                'change, not the size of the store.',
                '- **Grid.** Only changed cells redraw. The grid spaces out re-sorts and autosizes by',
                'their measured cost, so a slow pass runs less often.',
                '',
                'This example also limits its query to the fields of visible columns. Show more',
                'columns to see what their aggregators cost.'
            ],
            links: [
                {
                    url: '$TB/client-app/src/desktop/tabs/grids/CubePerformancePanelModel.ts',
                    notes: 'This example.'
                },
                {
                    url: '$TB/client-app/src/desktop/tabs/grids/PositionCube.ts',
                    notes: 'The Cube, shared with the Aggregators example.'
                },
                {
                    url: '$HR/data/README.md#performance-and-memory',
                    text: 'Performance and Memory',
                    notes: 'Store reuse, patching and projections.'
                },
                {
                    url: '$HR/data/README.md#diagnostics',
                    text: 'Diagnostics',
                    notes: 'The per-operation metrics shown here.'
                },
                {url: '$HR/data/cube/View.ts', notes: 'Incremental View updates and row reuse.'},
                {
                    url: '$HR/cmp/grid/GridModel.ts',
                    notes: 'Experimental flags that tune the pacing.'
                }
            ],
            options: [
                sliderOption(model, {
                    label: 'Positions in cube',
                    bind: 'positionCount',
                    stops: [20_000, 100_000, 250_000, 500_000]
                }),
                sliderOption(model, {
                    label: 'Updates per second',
                    bind: 'updatesPerSec',
                    stops: [1, 2, 5, 10]
                }),
                sliderOption(model, {
                    label: 'Positions per update',
                    bind: 'rowsPerUpdate',
                    stops: [10, 100, 1000, 10_000]
                }),
                wrapperAction({
                    text: model.isStreaming ? 'Stop' : 'Start',
                    icon: model.isStreaming ? Icon.stop() : Icon.play(),
                    intent: 'primary',
                    onClick: () => (model.isStreaming = !model.isStreaming)
                }),
                wrapperAction({
                    text: 'Reset metrics',
                    icon: Icon.reset(),
                    onClick: () => model.resetMetrics()
                })
            ],
            children: panel({
                className: 'tb-grid-wrapper-panel',
                mask: 'onLoad',
                children: vframe(
                    heroMetrics(),
                    gridToolbar(),
                    hframe(cubeGrid({model: model.cubeGridModel}), stagesPanel()),
                    positionColumnNotes()
                )
            })
        });
    }
});

interface SliderOptionSpec {
    label: string;
    bind: 'positionCount' | 'updatesPerSec' | 'rowsPerUpdate';
    stops: number[];
}

// The stops are unevenly spaced, so the slider's value is the position of a stop in the list.
function sliderOption(model: CubePerformancePanelModel, {label, bind, stops}: SliderOptionSpec) {
    return wrapperOption({
        label,
        control: slider({
            value: stops.indexOf(model[bind]),
            onChange: (idx: number) => (model[bind] = stops[idx]),
            min: 0,
            max: stops.length - 1,
            labelRenderer: idx => fmtStop(stops[idx]),
            paddingLeft: 10,
            paddingRight: 10,
            width: 160,
            domAttrs: {'aria-label': label}
        })
    });
}

const gridToolbar = hoistCmp.factory<CubePerformancePanelModel>(({model}) =>
    toolbar(
        groupingChooser({model: model.groupingChooserModel, icon: Icon.stack()}),
        filterChooser({model: model.filterChooserModel, flex: 1}),
        colChooserButton({gridModel: model.gridModel})
    )
);

const heroMetrics = hoistCmp.factory<CubePerformancePanelModel>(({model}) => {
    const {cube, gridModel, latencies, avgLatency, rowUpdateCount, rates, isStreaming} = model,
        // Before the first update there is no figure to show, so the card offers to start the stream.
        showStart = !latencies.length && !isStreaming;
    return statCardStrip({
        margin: 8,
        children: [
            statCard({
                title: 'Last update',
                value: showStart
                    ? text({
                          intent: 'primary',
                          // Natural icon width, to line its left edge up with the title and detail.
                          children: [Icon.play({className: 'fa-width-auto'}), ' Start']
                      })
                    : ms(latencies.at(-1)),
                subValue: avgLatency != null ? `avg ${ms(avgLatency)}` : null,
                // Same height either way, so the strip does not resize when the stream starts.
                detail: showStart
                    ? box({height: 24, children: 'No updates yet'})
                    : sparkline({data: latencies, type: 'area', width: '100%', height: 24}),
                infoTooltip: 'End-to-end time of each update, last 100.',
                onClick: showStart ? () => (model.isStreaming = true) : null
            }),
            statCard({
                title: 'Updates applied',
                value: num(model.updateCount),
                subValue: rowUpdateCount ? `${compactNum(rowUpdateCount)} positions` : null,
                detail: rowUpdateCount
                    ? sparkline({data: rates, type: 'area', min: 0, width: '100%', height: 24})
                    : box({height: 24, children: 'No positions changed'}),
                infoTooltip: 'Chart shows positions changed per second, last 100 updates.'
            }),
            statCard({
                title: 'Positions in cube',
                value: num(cube.store.count),
                detail: `${num(gridModel.store.count)} rows in grid`
            })
        ]
    });
});

const stagesPanel = hoistCmp.factory<CubePerformancePanelModel>(({model}) => {
    const {cube, view, gridModel} = model,
        {applyTransaction, sortFlush, autosize} = gridModel.diagnostics;
    return panel({
        title: 'Diagnostics',
        icon: Icon.gauge(),
        compactHeader: true,
        modelConfig: {side: 'right', defaultSize: 280, collapsible: true},
        children: propertyTable({
            padding: 8,
            size: 'compact',
            dividers: true,
            entries: [
                {label: 'Cube store', value: stage(cube.store.diagnostics.update.last)},
                {label: 'View', value: stage(view.diagnostics.update.last)},
                {label: 'Grid', value: stage(applyTransaction.last)},
                {label: 'Grid re-sort', value: throttled(sortFlush, applyTransaction)},
                {label: 'Grid autosize', value: throttled(autosize, applyTransaction)}
            ]
        })
    });
});

// A throttled pass, with how many of the grid's updates it ran for.
const throttled = (pass: OpStats, updates: OpStats) =>
    pass.last
        ? `${ms(pass.last.elapsed)} · ${num(pass.count)} of ${num(updates.count)} updates`
        : null;

interface OpStats {
    last: {elapsed: number};
    count: number;
}

const stage = (op: {elapsed: number; type: string}) =>
    op ? `${ms(op.elapsed)} · ${op.type}` : null;
const fmtStop = (v: number) => (v >= 1000 ? `${v / 1000}k` : v);
const num = (v: number) => (v != null ? v.toLocaleString() : '-');
const compactNum = (v: number) =>
    v.toLocaleString(undefined, {notation: 'compact', maximumFractionDigits: 1});
const ms = (v: number) => (v != null ? `${v.toFixed(1)}ms` : '-');
