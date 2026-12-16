import {button} from '@xh/hoist/cmp/button';
import {cubeGrid} from '@xh/hoist/cmp/cubegrid';
import {select} from '@xh/hoist/cmp/input';
import {filler, hframe, span, vframe} from '@xh/hoist/cmp/layout';
import {propertyTable} from '@xh/hoist/cmp/propertytable';
import {sparkline} from '@xh/hoist/cmp/sparkline';
import {statCard, statCardStrip} from '@xh/hoist/cmp/statcard';
import {creates, hoistCmp} from '@xh/hoist/core';
import {colChooserButton} from '@xh/hoist/desktop/cmp/button';
import {filterChooser} from '@xh/hoist/desktop/cmp/filter';
import {groupingChooser} from '@xh/hoist/desktop/cmp/grouping';
import {panel} from '@xh/hoist/desktop/cmp/panel';
import {toolbar, toolbarSep} from '@xh/hoist/desktop/cmp/toolbar';
import {Icon} from '@xh/hoist/icon';
import {wrapper} from '../../common/Wrapper';
import {CubePerformancePanelModel} from './CubePerformancePanelModel';
import {positionColumnNotes} from './PositionColumnNotes';

export const cubePerformancePanel = hoistCmp.factory({
    model: creates(CubePerformancePanelModel),
    render({model}) {
        return wrapper({
            title: 'Cube Performance',
            icon: Icon.gauge(),
            description: [
                'A cube grid stays responsive under a steady stream of updates. Start the stream to',
                'move the price of random positions, and watch what each update costs. The cube is',
                'the one from the Aggregators example, with most of its columns hidden at first.',
                '',
                '- **Incremental aggregation.** An update re-aggregates only the rows above the',
                'positions it changes, and only the fields it declares in `changedFields`. Aggregators',
                "such as averages compose from their children's state rather than rescanning leaves.",
                '- **Only the fields shown.** The View aggregates only the fields of visible columns,',
                'set by its query. Show more columns to see what their aggregators cost.',
                '- **Row reuse.** A `View` reuses its rows across updates, regrouping and filtering,',
                "so the grid's store processes only the rows that changed.",
                '- **Patched stores.** A small change applies as a patch over a shared collection, so',
                'its cost follows the size of the change rather than the size of the store.',
                '- **Targeted grid updates.** The grid redraws only the cells that changed, and',
                're-sorts only when an update touches a sorted column.',
                '- **Throttled re-sort and autosize.** The grid defers both, spacing them by their',
                'measured cost, so a slow pass runs less often.',
                '',
                'The defaults suit most apps. To tune the pacing, set the `experimental` flags',
                '`deferredSortFactor` and `deferredAutosizeFactor` on a `GridModel`, or app-wide',
                'with the `xhGridExperimental` config. `GridModel.ts` describes each flag.',
                '',
                'The metrics read the `diagnostics` that each Store, View and GridModel publishes.'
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
            children: panel({
                className: 'tb-grid-wrapper-panel',
                mask: 'onLoad',
                tbar: tbar(),
                bbar: bbar(),
                children: vframe(
                    heroMetrics(),
                    hframe(cubeGrid({model: model.cubeGridModel}), stagesPanel()),
                    positionColumnNotes({defaultCollapsed: true})
                )
            })
        });
    }
});

const tbar = hoistCmp.factory<CubePerformancePanelModel>(({model}) =>
    toolbar(
        span('Updates per sec:'),
        select({
            bind: 'updatesPerSec',
            options: [1, 2, 5, 10],
            width: 70,
            enableFilter: false
        }),
        span('Rows per update:'),
        select({
            bind: 'rowsPerUpdate',
            options: [10, 100, 1000, 10000].map(it => ({value: it, label: it.toLocaleString()})),
            width: 90,
            enableFilter: false
        }),
        toolbarSep(),
        button({
            text: model.isStreaming ? 'Stop' : 'Start',
            icon: model.isStreaming ? Icon.stop() : Icon.play(),
            intent: model.isStreaming ? 'danger' : 'success',
            outlined: true,
            onClick: () => (model.isStreaming = !model.isStreaming)
        }),
        filler(),
        button({
            text: 'Reset metrics',
            icon: Icon.reset(),
            onClick: () => model.resetMetrics()
        })
    )
);

const bbar = hoistCmp.factory<CubePerformancePanelModel>(({model}) =>
    toolbar(
        groupingChooser({model: model.groupingChooserModel}),
        filterChooser({model: model.filterChooserModel, flex: 1}),
        colChooserButton({gridModel: model.gridModel}),
        span('Cube size:'),
        select({
            bind: 'positionCount',
            options: [20_000, 100_000, 250_000, 500_000].map(it => ({
                value: it,
                label: `${it.toLocaleString()} positions`
            })),
            width: 150,
            enableFilter: false
        })
    )
);

const heroMetrics = hoistCmp.factory<CubePerformancePanelModel>(({model}) => {
    const {cube, gridModel, latencies, avgLatency} = model;
    return statCardStrip({
        margin: 8,
        children: [
            statCard({
                title: 'Last update',
                value: ms(latencies.at(-1)),
                subValue: avgLatency != null ? `avg ${ms(avgLatency)}` : null,
                detail: sparkline({data: latencies, type: 'area', width: '100%', height: 24}),
                infoTooltip: 'End-to-end time of each update, last 100.'
            }),
            statCard({
                title: 'Updates applied',
                value: num(model.updateCount),
                detail: `${num(model.rowUpdateCount)} positions changed`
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
const num = (v: number) => (v != null ? v.toLocaleString() : '-');
const ms = (v: number) => (v != null ? `${v.toFixed(1)}ms` : '-');
