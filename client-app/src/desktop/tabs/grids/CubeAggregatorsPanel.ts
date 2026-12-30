import {cubeGrid, CubeGridModel} from '@xh/hoist/cmp/cubegrid';
import {FilterChooserModel} from '@xh/hoist/cmp/filter';
import {select} from '@xh/hoist/cmp/input';
import {vframe} from '@xh/hoist/cmp/layout';
import type {LoadSpec} from '@xh/hoist/core';
import {creates, hoistCmp, HoistModel, managed} from '@xh/hoist/core';
import {colChooserButton} from '@xh/hoist/desktop/cmp/button';
import {filterChooser} from '@xh/hoist/desktop/cmp/filter';
import {panel} from '@xh/hoist/desktop/cmp/panel';
import {Icon} from '@xh/hoist/icon';
import {bindable} from '@xh/hoist/mobx';
import {wrapper} from '../../common/Wrapper';
import {positionColumnNotes} from './PositionColumnNotes';
import {createPositionCube, loadPositionsAsync, POSITION_COLUMNS, ytdReturns} from './PositionCube';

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
                '**External** values come from outside the Cube, for measures it cannot compute.',
                'YTD RoR depends on capital flows over the year, so a performance system reports it',
                'for each group. The `EXTERNAL` aggregator shows the value passed to the Cube for the',
                "row's dimension values, or null where none was passed.",
                '',
                '**Custom** aggregators cover anything else: extend `Aggregator` and implement',
                '`aggregate()`. `HitRateAggregator`, in `PositionCube.ts`, keeps counts as',
                "aggregator state, so each row adds up its children's counts. It also overrides",
                '`replace()`, to adjust those counts when one position changes instead of recounting.',
                '',
                'The table below the grid lists the aggregator behind each column. Group by',
                '**Trader › Fund** to see the fund values combine across funds. Group by',
                '**Sector › Fund** to see YTD RoR only on the total, the one group given a value there.'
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
                children: vframe(cubeGrid({model: model.cubeGridModel}), positionColumnNotes()),
                tbar: [
                    select({
                        bind: 'groupBy',
                        leftIcon: Icon.stack(),
                        options: [
                            {value: 'fund,trader', label: 'Fund › Trader'},
                            {value: 'trader,fund', label: 'Trader › Fund'},
                            {value: 'sector,fund', label: 'Sector › Fund'},
                            {value: 'region,sector', label: 'Region › Sector'}
                        ],
                        width: 190,
                        enableFilter: false
                    }),
                    filterChooser({model: model.filterChooserModel, flex: 1}),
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
            autosizeOptions: {mode: 'managed'}
        }
    });

    @managed filterChooserModel = new FilterChooserModel({
        bind: this.cubeGridModel.view,
        fieldSpecs: ['fund', 'trader', 'model', 'sector', 'region', 'symbol', 'mktVal', 'pnl']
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
        await this.cube.loadExternalAggregatesAsync(ytdReturns(rows));
    }

    private queryConfig() {
        return {dimensions: this.groupBy.split(','), includeRoot: true};
    }
}

const THIS_FILE = '$TB/client-app/src/desktop/tabs/grids/CubeAggregatorsPanel.ts',
    SHARED_FILE = '$TB/client-app/src/desktop/tabs/grids/PositionCube.ts';
