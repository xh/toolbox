import {CubeGridModel} from '@xh/hoist/cmp/cubegrid';
import {FilterChooserModel} from '@xh/hoist/cmp/filter';
import {GroupingChooserModel} from '@xh/hoist/cmp/grouping';
import type {ColumnSpec} from '@xh/hoist/cmp/grid';
import type {LoadSpec, PlainObject} from '@xh/hoist/core';
import {HoistModel, managed} from '@xh/hoist/core';
import {action, bindable, observable, observableRef, runInAction} from '@xh/hoist/mobx';
import {SECONDS} from '@xh/hoist/utils/datetime';
import {intersection, mean, random, times} from 'lodash';
import {
    createPositionCube,
    CUSTOM_COLUMNS,
    loadPositionsAsync,
    MULTI_FIELD_COLUMNS,
    SIMPLE_COLUMNS,
    EXTERNAL_COLUMNS,
    withPnlFields,
    ytdReturns
} from './PositionCube';

export class CubePerformancePanelModel extends HoistModel {
    @bindable accessor positionCount = 20_000;
    @bindable accessor isStreaming = false;
    @bindable accessor updatesPerSec = 2;
    @bindable accessor rowsPerUpdate = 100;

    /** End-to-end time of each recent update, in ms. */
    @observableRef accessor latencies: number[] = [];
    @observable accessor updateCount = 0;
    @observable accessor rowUpdateCount = 0;

    /** Positions changed per second, measured at each recent update. */
    @observableRef accessor rates: number[] = [];

    // Each position carries a revision, bumped on every change - unchanged positions skip parsing.
    @managed cube = createPositionCube({store: {digestSpec: 'rev'}});

    @managed cubeGridModel = new CubeGridModel({
        cube: this.cube,
        query: {dimensions: ['fund', 'trader'], includeRoot: true},
        columns: COLUMNS,
        gridConfig: {
            showSummary: 'top',
            // Sorted by a streamed value, so updates move rows and exercise the managed re-sort.
            sortBy: 'pnl|desc|abs',
            autosizeOptions: {mode: 'managed'}
        }
    });

    @managed groupingChooserModel = new GroupingChooserModel({
        bind: this.view,
        initialValue: ['fund', 'trader'],
        initialFavorites: [
            ['fund', 'trader'],
            ['sector', 'symbol'],
            ['region', 'fund', 'model', 'trader']
        ],
        persistWith: {sessionStorageKey: 'toolboxCubePerformance', persistValue: false}
    });

    @managed filterChooserModel = new FilterChooserModel({
        bind: this.view,
        fieldSpecs: ['fund', 'trader', 'model', 'sector', 'region', 'symbol', 'mktVal', 'pnl']
    });

    get gridModel() {
        return this.cubeGridModel.gridModel;
    }

    get view() {
        return this.cubeGridModel.view;
    }

    get avgLatency(): number {
        return this.latencies.length ? mean(this.latencies) : null;
    }

    // Plain setInterval rather than Timer - sub-second rates fall below Timer's 500ms floor.
    private intervalId = null;
    private inFlight = false;
    private lastUpdateStart: number = null;
    private positions: PlainObject[] = [];

    constructor() {
        super();
        this.addReaction(
            {
                track: () => this.positionCount,
                run: () => this.loadAsync(),
                // A slider drag passes through the sizes between - load only the last.
                debounce: 300
            },
            {
                // Aggregate only the measures of visible columns.
                track: () => this.gridModel.getVisibleLeafColumns().map(it => it.field),
                run: fields =>
                    this.view.updateQuery({
                        fields: intersection(
                            fields,
                            this.cube.measures.map(it => it.name)
                        )
                    }),
                equals: 'structural',
                fireImmediately: true
            },
            {
                track: () => [this.isStreaming, this.updatesPerSec],
                run: () => this.restartStream()
            }
        );
    }

    override async doLoadAsync(loadSpec: LoadSpec) {
        // The stream supplies the changes here. A reload would undo them, and pause a large cube.
        if (loadSpec.isAutoRefresh) return;

        const source = await loadPositionsAsync(loadSpec);
        if (loadSpec.isStale) return;

        // Repeat the source positions, under new ids, to reach the chosen count.
        this.positions = times(this.positionCount, idx => {
            const position = source[idx % source.length];
            return {...position, id: `${position.id}-${Math.floor(idx / source.length)}`, rev: 0};
        });
        await this.cube.loadDataAsync(this.positions);
        await this.cube.loadExternalAggregatesAsync(ytdReturns(this.positions));
    }

    @action
    resetMetrics() {
        this.latencies = [];
        this.updateCount = 0;
        this.rowUpdateCount = 0;
        this.rates = [];
        this.cube.store.diagnostics.reset();
        this.view.diagnostics.reset();
        this.gridModel.store.diagnostics.reset();
        this.gridModel.diagnostics.reset();
    }

    override destroy() {
        clearInterval(this.intervalId);
        super.destroy();
    }

    //------------------
    // Implementation
    //------------------
    private restartStream() {
        clearInterval(this.intervalId);
        this.lastUpdateStart = null;
        this.intervalId = this.isStreaming
            ? setInterval(() => this.streamUpdateAsync(), SECONDS / this.updatesPerSec)
            : null;
    }

    // Move the price of random positions, which moves their market value and P&L alike. A tick
    // that arrives while the last update is still applying is skipped.
    private async streamUpdateAsync() {
        const {positions, rowsPerUpdate} = this;
        if (!positions.length || this.inFlight) return;

        const now = Date.now(),
            update = times(rowsPerUpdate, () => {
                const position = positions[random(positions.length - 1)],
                    move = Math.round(position.mktVal * random(-0.02, 0.02, true));
                position.mktVal += move;
                position.pnl += move;
                position.lastTrade = now;
                position.rev++;
                return withPnlFields(position);
            });

        this.inFlight = true;
        const start = performance.now();
        try {
            // Declaring the changed fields lets the View diff, and the grid sort, only those.
            await this.cube.updateDataAsync({update, changedFields: CHANGED_FIELDS});
        } finally {
            this.inFlight = false;
        }

        const elapsed = performance.now() - start;
        runInAction(() => {
            this.latencies = [...this.latencies.slice(-99), elapsed];
            this.updateCount++;
            this.rowUpdateCount += rowsPerUpdate;
            if (this.lastUpdateStart) {
                const rate = (rowsPerUpdate * SECONDS) / (start - this.lastUpdateStart);
                this.rates = [...this.rates.slice(-99), rate];
            }
            this.lastUpdateStart = start;
        });
    }
}

const CHANGED_FIELDS = new Set(['mktVal', 'pnl', 'avgPnl', 'returnPct', 'hitRate', 'lastTrade']);

const DEFAULT_FIELDS = ['mktVal', 'pnl', 'returnPct'];

// The Aggregators example's columns, ungrouped. All but the defaults start hidden, for the column
// chooser to show.
const COLUMNS: ColumnSpec[] = [
    ...SIMPLE_COLUMNS,
    ...MULTI_FIELD_COLUMNS,
    ...EXTERNAL_COLUMNS,
    ...CUSTOM_COLUMNS
].map(it => ({
    ...it,
    hidden: !DEFAULT_FIELDS.includes(it.field as string)
}));
