import type {PivotDimensionSpec} from '@xh/hoist/cmp/cubegrid';
import {cubeGrid, CubeGridModel} from '@xh/hoist/cmp/cubegrid';
import {FilterChooserModel} from '@xh/hoist/cmp/filter';
import type {ColumnSpec} from '@xh/hoist/cmp/grid';
import {GroupingChooserModel} from '@xh/hoist/cmp/grouping';
import type {HSide, LoadSpec} from '@xh/hoist/core';
import {creates, hoistCmp, HoistModel, managed, XH} from '@xh/hoist/core';
import type {CubeFieldSpec, PivotSpec} from '@xh/hoist/data';
import {Cube} from '@xh/hoist/data';
import {colChooserButton} from '@xh/hoist/desktop/cmp/button';
import {filterChooser} from '@xh/hoist/desktop/cmp/filter';
import {groupingChooser} from '@xh/hoist/desktop/cmp/grouping';
import {select, switchInput} from '@xh/hoist/cmp/input';
import {panel} from '@xh/hoist/desktop/cmp/panel';
import {fmtMillions, fmtNumber} from '@xh/hoist/format';
import {Icon} from '@xh/hoist/icon';
import {action, bindable, bindableRef} from '@xh/hoist/mobx';
import {capitalize, takeRight} from 'lodash';
import {sizingModeSlider} from '../../common/grid/options/GridDisplayOptions';
import {wrapper, wrapperOption, wrapperOptionGroup} from '../../common/Wrapper';

export const cubeGridPanel = hoistCmp.factory({
    model: creates(() => CubeGridPanelModel),
    render({model}) {
        return wrapper({
            title: 'Cube Views',
            icon: Icon.gridPanel(),
            description: [
                'A `Cube` holds flat records, here one per portfolio position. Its fields define the',
                'dimensions to group by, such as fund and trader, and how to aggregate each measure.',
                '',
                'A `View` is a live query over a Cube. It groups the records by the dimensions in the',
                'query, in order, into a tree of aggregated rows. As the data changes, a connected',
                'View updates its rows in place. Several Views can share one Cube, each with its own',
                'query. The toolbar controls here change the query with `view.updateQuery()`.',
                '',
                '`CubeGrid` shows a View as a tree grid, with a row level for each dimension. Give its',
                'model a cube and a query, and it creates the View, store and grid.',
                '',
                'The query can also set:',
                '- `includeRoot` to add a grand total row.',
                '- `includeLeaves` to show the records below the lowest level.',
                '- `pivot` to spread measures across a second set of dimensions, with a column group',
                'for each value.'
            ],
            links: [
                {
                    url: '$TB/client-app/src/desktop/tabs/grids/CubeGridPanel.ts',
                    notes: 'This example.'
                },
                {url: '$HR/cmp/cubegrid/CubeGrid.ts', notes: 'Hoist component.'},
                {
                    url: '$HR/cmp/cubegrid/CubeGridModel.ts',
                    notes: 'Fixed columns and pivot display settings.'
                },
                {url: '$HR/cmp/cubegrid/README.md', notes: 'CubeGrid README.'},
                {
                    url: '$HR/data/cube/README.md',
                    text: 'Cube README',
                    notes: 'Cubes, Views and queries.'
                },
                {url: '$HR/data/cube/View.ts', notes: 'The live query over a Cube.'},
                {
                    url: '$HR/data/cube/Query.ts',
                    notes: 'Query spec, including the pivot.'
                }
            ],
            options: [
                ...gridOptions(model),
                wrapperOptionGroup({label: 'Pivot columns', children: pivotOptions(model)})
            ],
            children: panel({
                className: 'tb-grid-wrapper-panel',
                mask: 'onLoad',
                children: cubeGrid({model: model.cubeGridModel}),
                tbar: [
                    groupingChooser({model: model.groupingChooserModel, icon: Icon.stack()}),
                    filterChooser({model: model.filterChooserModel, flex: 1}),
                    colChooserButton({gridModel: model.cubeGridModel})
                ]
            })
        });
    }
});

function gridOptions(model: CubeGridPanelModel) {
    const {cubeGridModel} = model,
        {gridModel} = cubeGridModel;
    return [
        wrapperOption({
            label: 'Summary row',
            propName: 'GridConfig.showSummary',
            control: select({
                model: cubeGridModel,
                bind: 'showSummary',
                options: V_SIDE_OPTIONS,
                enableFilter: false,
                width: 110
            }),
            info: 'Position of the grand total row. Needs includeRoot.'
        }),
        wrapperOption({
            label: 'Sizing mode',
            propName: 'GridModel.sizingMode',
            control: sizingModeSlider(gridModel)
        })
    ];
}

function pivotOptions(model: CubeGridPanelModel) {
    const {pivotModel} = model.cubeGridModel,
        disabled = !model.pivotBy;
    return [
        wrapperOption({
            label: 'Pivot by',
            control: select({
                bind: 'pivotBy',
                options: [
                    {value: null, label: 'None'},
                    {value: 'region', label: 'Region'},
                    {value: 'region,sector', label: 'Region › Sector'}
                ],
                enableFilter: false,
                width: 200
            })
        }),
        wrapperOption({
            label: 'Region order',
            propName: 'PivotDimensionSpec.sortBy',
            control: select({
                bind: 'regionSort',
                disabled,
                options: SORT_OPTIONS,
                enableFilter: false,
                width: 110
            }),
            info: 'Order of the region columns. Custom lists US and EU first, the rest after.'
        }),
        wrapperOption({
            label: 'Measures',
            control: select({
                bind: 'pivotMeasures',
                options: [
                    {value: 'mktVal', label: 'Mkt Val'},
                    {value: 'pnl', label: 'P&L'},
                    {value: 'positions', label: '# Pos'}
                ],
                enableMulti: true,
                enableClear: false,
                enableFilter: false,
                hideDropdownIndicator: true,
                placeholder: 'Measures...',
                disabled,
                width: 200
            }),
            info: 'Shown for each pivot value, up to two.'
        }),
        wrapperOption({
            label: 'Measures outermost',
            propName: 'CubeGridPivotConfig.measuresOutermost',
            control: switchInput({model: pivotModel, bind: 'measuresOutermost', disabled}),
            info: 'With two or more measures, group columns by measure, then pivot value.'
        }),
        wrapperOption({
            label: 'Show root group',
            propName: 'CubeGridPivotConfig.showRootGroup',
            control: switchInput({model: pivotModel, bind: 'showRootGroup', disabled}),
            info: 'Head the pivot columns with a group that collapses to the row summary.'
        }),
        wrapperOption({
            label: 'Expand pivot to',
            propName: 'CubeGridPivotModel.expandToLevel',
            control: select({
                value: pivotModel.expandLevel,
                onChange: v => pivotModel.expandToLevel(v),
                disabled,
                options: levelOptions(model.pivotBy),
                enableFilter: false,
                width: 110
            })
        }),
        wrapperOption({
            label: 'Pivot groups collapsible',
            propName: 'PivotDimensionSpec.collapsible',
            control: switchInput({bind: 'pivotCollapsible', disabled}),
            info: 'Let pivot groups collapse to their summaries.'
        }),
        wrapperOption({
            label: 'Show collapsed label',
            propName: 'PivotDimensionSpec.showCollapsedLabel',
            control: switchInput({bind: 'pivotShowCollapsedLabel', disabled}),
            info: 'Keep the summary label over a collapsed group, or drop it to save a header row.'
        }),
        wrapperOption({
            label: 'Show pivot summaries',
            propName: 'PivotDimensionSpec.showSummary',
            control: select({
                bind: 'pivotShowSummaries',
                disabled,
                options: H_SIDE_OPTIONS,
                enableFilter: false,
                width: 110
            }),
            info: 'Where each pivot group shows its summary while expanded.'
        }),
        wrapperOption({
            label: 'Linked sizing',
            propName: 'CubeGridPivotConfig.linkedSizing',
            control: switchInput({model: pivotModel, bind: 'linkedSizing', disabled}),
            info: "Give all of a measure's pivot columns one shared width."
        })
    ];
}

// Levels for a comma-separated dimension list: collapsed, each dimension's own, and all.
function levelOptions(dims: string) {
    const names = dims ? dims.split(',') : [];
    return [
        {value: 0, label: 'None'},
        ...names.slice(0, -1).map((it, idx) => ({value: idx + 1, label: capitalize(it)})),
        {value: -1, label: 'All'}
    ];
}

class CubeGridPanelModel extends HoistModel {
    @bindable accessor pivotBy = 'region';

    /** Measures pivoted into columns, capped at two - each one multiplies the column count. */
    @bindableRef accessor pivotMeasures = ['mktVal', 'pnl'];

    /** Applied to every pivot dimension through `pivotModel.dimensionDefaults`. */
    @bindable accessor pivotShowSummaries: boolean | HSide = 'left';
    @bindable accessor pivotCollapsible = true;
    @bindable accessor pivotShowCollapsedLabel = true;

    /** Region's `sortBy` - `custom` is an explicit value order. */
    @bindable accessor regionSort: 'asc' | 'desc' | 'custom' = 'asc';

    @managed cube: Cube;
    @managed cubeGridModel: CubeGridModel;
    @managed groupingChooserModel: GroupingChooserModel;
    @managed filterChooserModel: FilterChooserModel;

    constructor() {
        super();

        this.cube = new Cube({idSpec: 'id', fields: FIELDS});

        // The model owns the view it creates here. Pivot columns appear once the cube has data.
        this.cubeGridModel = new CubeGridModel({
            cube: this.cube,
            query: {
                dimensions: ['fund', 'trader'],
                includeRoot: true,
                pivot: this.pivotSpec
            },
            columns: COLUMNS,
            // Managed autosize fits the tree column to its fund names, and re-fits whenever a
            // structural change mints new columns.
            gridConfig: {
                showSummary: 'top',
                autosizeOptions: {mode: 'managed'}
            },
            pivotConfig: {
                dimensions: this.pivotDimensions,
                dimensionDefaults: this.pivotDimensionDefaults,
                measures: COLUMNS.map(column => ({field: column.field, column}))
            }
        });

        this.groupingChooserModel = new GroupingChooserModel({
            bind: this.cubeGridModel.view,
            initialValue: ['fund', 'trader'],
            initialFavorites: [
                ['fund', 'trader'],
                ['fund', 'trader', 'model'],
                ['sector', 'fund']
            ],
            persistWith: {localStorageKey: 'toolboxCubeViews', persistValue: false}
        });

        this.filterChooserModel = new FilterChooserModel({
            bind: this.cubeGridModel.view,
            fieldSpecs: ['fund', 'trader', 'model', 'sector', 'region', 'mktVal', 'pnl']
        });

        // Query config lives on the query - the grid follows without being rebuilt.
        this.addReaction(
            {
                track: () => this.pivotSpec,
                equals: 'structural',
                run: pivot => this.cubeGridModel.view.updateQuery({pivot})
            },
            {
                track: () => this.pivotDimensions,
                equals: 'structural',
                run: dimensions => (this.cubeGridModel.pivotModel.dimensions = dimensions)
            },
            {
                track: () => this.pivotDimensionDefaults,
                equals: 'structural',
                run: defaults => (this.cubeGridModel.pivotModel.dimensionDefaults = defaults)
            }
        );
    }

    // Each dimension's summary names what it aggregates.
    private get pivotDimensions(): PivotDimensionSpec[] {
        const {regionSort} = this;
        return [
            {
                field: 'region',
                summaryLabel: 'All Regions',
                sortBy: regionSort === 'custom' ? ['US', 'EU'] : regionSort
            },
            {field: 'sector', summaryLabel: 'All Sectors'}
        ];
    }

    private get pivotDimensionDefaults(): Omit<PivotDimensionSpec, 'field'> {
        return {
            showSummary: this.pivotShowSummaries,
            collapsible: this.pivotCollapsible,
            showCollapsedLabel: this.pivotShowCollapsedLabel
        };
    }

    /** Keeps the most recent picks, so a third choice replaces the oldest. */
    @action
    setPivotMeasures(measures: string[]) {
        this.pivotMeasures = takeRight(measures ?? [], 2);
    }

    override async doLoadAsync(loadSpec: LoadSpec) {
        const raw = await XH.portfolioService.getPricedRawPositionsAsync({loadSpec});
        if (loadSpec.isStale) return;
        await this.cube.loadDataAsync(raw.map((it, id) => ({...it, id})));
    }

    private get pivotSpec(): PivotSpec {
        const {pivotBy, pivotMeasures} = this;
        return pivotBy ? {dimensions: pivotBy.split(','), measures: pivotMeasures} : null;
    }
}

const FIELDS: CubeFieldSpec[] = [
    ...['fund', 'trader', 'model', 'region', 'sector'].map((name): CubeFieldSpec => ({
        name,
        type: 'string',
        isDimension: true
    })),
    // A short display name heads columns and pivot headers - the full one is kept for the column
    // chooser, menus and export.
    {
        name: 'mktVal',
        displayName: 'Market Value',
        shortDisplayName: 'Mkt Val',
        type: 'number',
        aggregator: 'SUM'
    },
    {name: 'pnl', displayName: 'P&L', type: 'number', aggregator: 'SUM'},
    {name: 'positions', shortDisplayName: '# Pos', type: 'int', aggregator: 'LEAF_COUNT'}
];

// One set of specs serves both regions: as fixed columns, shown whether or not the query pivots,
// where a measure's bare field is its row summary - and as the pivot columns built for each path
// to their right.
const COLUMNS = [
    {
        field: 'positions',
        width: 80,
        align: 'right',
        renderer: v => fmtNumber(v, {precision: 0})
    },
    {
        field: 'mktVal',
        width: 120,
        renderer: v => fmtMillions(v, {precision: 2, label: true})
    },
    {
        field: 'pnl',
        width: 110,
        absSort: true,
        renderer: v => fmtNumber(v, {precision: 0, colorSpec: true})
    }
] satisfies ColumnSpec[];

const SORT_OPTIONS = [
    {value: 'asc', label: 'Ascending'},
    {value: 'desc', label: 'Descending'},
    {value: 'custom', label: 'Custom'}
];

const H_SIDE_OPTIONS = [
    {value: false, label: 'None'},
    {value: 'left', label: 'Left'},
    {value: 'right', label: 'Right'}
];

const V_SIDE_OPTIONS = [
    {value: false, label: 'None'},
    {value: 'top', label: 'Top'},
    {value: 'bottom', label: 'Bottom'}
];
