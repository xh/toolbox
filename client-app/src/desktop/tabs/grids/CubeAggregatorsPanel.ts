import {cubeGrid, CubeGridModel} from '@xh/hoist/cmp/cubegrid';
import {select} from '@xh/hoist/cmp/input';
import {box, code, div, filler, span, vframe} from '@xh/hoist/cmp/layout';
import {propertyTable} from '@xh/hoist/cmp/propertytable';
import type {LoadSpec} from '@xh/hoist/core';
import {creates, hoistCmp, HoistModel, managed} from '@xh/hoist/core';
import {colChooserButton} from '@xh/hoist/desktop/cmp/button';
import {panel} from '@xh/hoist/desktop/cmp/panel';
import {Icon} from '@xh/hoist/icon';
import {bindable} from '@xh/hoist/mobx';
import {toolboxLink} from '../../../core/cmp/ToolboxLink';
import {wrapper} from '../../common/Wrapper';
import {createPositionCube, loadPositionsAsync, POSITION_COLUMNS} from './PositionCube';

export const cubeAggregatorsPanel = hoistCmp.factory({
    model: creates(() => CubeAggregatorsPanelModel),
    render({model}) {
        return wrapper({
            title: 'Cube Aggregators',
            icon: Icon.calculator(),
            description: [
                'A `Cube` field with an `aggregator` is a measure. A View computes its value on each',
                'group row from the rows directly beneath it, so a fund row combines its trader rows',
                'rather than rescanning every position.',
                '',
                '**Simple** built-in aggregators read only the field they aggregate. Name one by',
                'token, such as `SUM`, `AVG`, `MAX` or `LEAF_COUNT`. Most measures need nothing more.',
                '',
                '**Multi-field** built-in aggregators also read another field, such as the weight of',
                'a weighted average, the field that picks a top value, or the key of a value that',
                'belongs to a whole fund. Create one with that field, and it declares the field in',
                '`dependsOn`.',
                '',
                '**Custom** aggregators cover anything else: extend `Aggregator` and implement',
                '`aggregate()`. `HitRateAggregator`, in `PositionCube.ts`, keeps counts as',
                "aggregator state, so each row adds up its children's counts instead of revisiting",
                'every position.',
                '',
                'The table below the grid lists the aggregator behind each column. Group by',
                '**Trader › Fund** to see the fund values combine across funds.'
            ],
            links: [
                {
                    url: THIS_FILE,
                    notes: 'This example.'
                },
                {
                    url: SHARED_FILE,
                    notes: 'The Cube, its columns and the custom aggregator.'
                },
                {
                    url: '$HR/data/cube/README.md',
                    text: 'Cube README',
                    notes: 'Built-in aggregators, keyed values and custom aggregators.'
                },
                {
                    url: '$HR/data/cube/aggregate/Aggregator.ts',
                    notes: 'Base class for custom aggregators.'
                }
            ],
            children: panel({
                className: 'tb-grid-wrapper-panel',
                mask: 'onLoad',
                children: vframe(
                    cubeGrid({model: model.cubeGridModel}),
                    panel({
                        title: 'Columns',
                        icon: Icon.info(),
                        compactHeader: true,
                        modelConfig: {side: 'bottom', defaultSize: 300, collapsible: true},
                        children: box({
                            overflowY: 'auto',
                            padding: 8,
                            children: propertyTable({
                                entries: COLUMN_NOTES.map(([label, aggregator, url, notes]) => ({
                                    label,
                                    value: div(
                                        code(toolboxLink({url, text: aggregator})),
                                        div({className: 'xh-text-color-muted', children: notes})
                                    )
                                })),
                                columns: 2,
                                fillOrder: 'columns',
                                dividers: true,
                                size: 'compact'
                            })
                        })
                    })
                ),
                tbar: [
                    span('Group by:'),
                    select({
                        bind: 'groupBy',
                        options: [
                            {value: 'fund,trader', label: 'Fund › Trader'},
                            {value: 'trader,fund', label: 'Trader › Fund'},
                            {value: 'sector,fund', label: 'Sector › Fund'},
                            {value: 'region,sector', label: 'Region › Sector'}
                        ],
                        width: 190,
                        enableFilter: false
                    }),
                    filler(),
                    colChooserButton({gridModel: model.cubeGridModel.gridModel})
                ]
            })
        });
    }
});

class CubeAggregatorsPanelModel extends HoistModel {
    @bindable accessor groupBy = 'fund,trader';

    @managed cube = createPositionCube();

    @managed cubeGridModel = new CubeGridModel({
        cube: this.cube,
        query: this.queryConfig(),
        columns: POSITION_COLUMNS,
        gridConfig: {
            showSummary: 'top',
            sizingMode: 'compact',
            autosizeOptions: {mode: 'managed'}
        }
    });

    constructor() {
        super();
        this.addReaction({
            track: () => this.groupBy,
            run: () => this.cubeGridModel.view.updateQuery(this.queryConfig())
        });
    }

    override async doLoadAsync(loadSpec: LoadSpec) {
        const rows = await loadPositionsAsync(loadSpec);
        if (loadSpec.isStale) return;
        await this.cube.loadDataAsync(rows);
    }

    private queryConfig() {
        return {dimensions: this.groupBy.split(','), includeRoot: true};
    }
}

const THIS_FILE = '$TB/client-app/src/desktop/tabs/grids/CubeAggregatorsPanel.ts',
    SHARED_FILE = '$TB/client-app/src/desktop/tabs/grids/PositionCube.ts',
    AGGREGATORS = '$HR/data/cube/aggregate';

// Column, aggregator and what it shows, for the table below the grid.
const COLUMN_NOTES = [
    [
        '# Pos',
        'LEAF_COUNT',
        `${AGGREGATORS}/LeafCountAggregator.ts`,
        'Number of positions beneath the row.'
    ],
    [
        'Mkt Val',
        'SUM',
        `${AGGREGATORS}/SumAggregator.ts`,
        'Total market value, skipping nulls. SUM_STRICT shows null if any value is null.'
    ],
    ['P&L', 'SUM', `${AGGREGATORS}/SumAggregator.ts`, 'Total P&L.'],
    [
        'Avg P&L',
        'AVG',
        `${AGGREGATORS}/AverageAggregator.ts`,
        "Mean P&L per position, built from each child's running total and count."
    ],
    [
        'Last Trade',
        'MAX',
        `${AGGREGATORS}/MaxAggregator.ts`,
        'Time of the latest order beneath the row.'
    ],
    [
        'Return',
        "WeightedAverageAggregator('mktVal', {absolute: true})",
        `${AGGREGATORS}/WeightedAverageAggregator.ts`,
        'P&L over the size of market value, so short positions add weight.'
    ],
    [
        'Top Long',
        "MaxByAggregator('mktVal')",
        `${AGGREGATORS}/MaxByAggregator.ts`,
        'Symbol of the position with the greatest market value.'
    ],
    [
        'Top Short',
        "MinByAggregator('mktVal')",
        `${AGGREGATORS}/MinByAggregator.ts`,
        'Symbol of the position with the least market value.'
    ],
    [
        'Fund NAV',
        "KeyedUniqueAggregator({keyFields: ['fund'], acrossKeys: 'SUM'})",
        `${AGGREGATORS}/KeyedUniqueAggregator.ts`,
        'Each fund counts once. A row above a fund sums the funds it holds.'
    ],
    [
        'Fund Manager',
        "KeyedUniqueAggregator({keyFields: ['fund'], useNonStructuralKey: true})",
        `${AGGREGATORS}/KeyedUniqueAggregator.ts`,
        'Shows on any row whose positions are all in one fund.'
    ],
    [
        'Hit Rate',
        'HitRateAggregator',
        SHARED_FILE,
        'Custom - share of positions with a positive P&L.'
    ]
];
