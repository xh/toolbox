import {cubeGrid} from '@xh/hoist/cmp/cubegrid';
import {filler, fragment, hframe, hspacer} from '@xh/hoist/cmp/layout';
import {creates, hoistCmp, XH} from '@xh/hoist/core';
import {select} from '@xh/hoist/desktop/cmp/input';
import {switchInput} from '@xh/hoist/cmp/input';
import {panel} from '@xh/hoist/desktop/cmp/panel';
import {storeFilterField} from '@xh/hoist/cmp/store';
import {toolbar, toolbarSep} from '@xh/hoist/desktop/cmp/toolbar';
import {Icon} from '@xh/hoist/icon';
import {CubeTestModel, PIVOT_MEASURES} from './CubeTestModel';
import {groupingChooser} from '@xh/hoist/desktop/cmp/grouping';
import {diagnosticsPanel} from './DiagnosticsPanel';
import {button} from '@xh/hoist/cmp/button';
import {colChooserButton} from '@xh/hoist/desktop/cmp/button';
import './CubeTestPanel.scss';

export const CubeTestPanel = hoistCmp({
    className: 'tb-cube-test-panel',
    model: creates(CubeTestModel),

    render({className, model}) {
        return panel({
            className,
            children: hframe(
                panel({
                    title: 'Cube Perf',
                    icon: Icon.grid(),
                    flex: 1,
                    children: cubeGrid({model: model.cubeGridModel}),
                    mask: 'onLoad',
                    tbar: tbar(),
                    bbar: bbar()
                }),
                diagnosticsPanel()
            )
        });
    }
});

const tbar = hoistCmp.factory<CubeTestModel>(() => fragment(queryBar(), pivotBar(), storeBar()));

const queryBar = hoistCmp.factory<CubeTestModel>(({model}) =>
    toolbar(
        groupingChooser({model: model.groupingChooserModel}),
        toolbarSep(),
        switchInput({bind: 'showSummary', label: 'Summary?', labelSide: 'left'}),
        switchInput({bind: 'includeLeaves', label: 'Leaves?', labelSide: 'left'}),
        switchInput({bind: 'includeGlobalAgg', label: 'Global Agg?', labelSide: 'left'}),
        select({
            bind: 'fundFilter',
            options: XH.portfolioService.lookups.funds,
            placeholder: 'Fund filter...',
            enableClear: true,
            enableMulti: true,
            width: 300
        }),
        filler(),
        'x',
        select({
            bind: 'recordMultiplier',
            options: [1, 2, 5, 10, 20, 50],
            width: 70
        }),
        toolbarSep(),
        button({
            icon: Icon.reset(),
            text: 'Clear Cube',
            onClick: () => model.clear()
        }),
        button({
            intent: 'success',
            icon: Icon.refresh(),
            text: 'Load Cube',
            onClick: () => model.loadAsync()
        })
    )
);

const pivotBar = hoistCmp.factory<CubeTestModel>(({model}) =>
    toolbar(
        'Pivot by: ',
        select({
            bind: 'pivotBy',
            options: model.pivotDimOptions,
            placeholder: 'No pivot',
            enableMulti: true,
            enableClear: true,
            width: 300
        }),
        hspacer(5),
        'Measures: ',
        select({
            bind: 'pivotMeasures',
            options: PIVOT_MEASURES,
            enableMulti: true,
            enableClear: true,
            width: 400
        })
    )
);

const storeBar = hoistCmp.factory<CubeTestModel>(() =>
    toolbar(
        'Patch Ratio: ',
        select({
            bind: 'maxPatchRatio',
            options: [0, 0.1, 0.25, 0.5],
            width: 70
        }),
        hspacer(5),
        'Defer Factor: ',
        select({
            bind: 'deferredSortFactor',
            options: [0, 1, 4, 8, 16],
            width: 70
        }),
        hspacer(5),
        'Delta Ratio: ',
        select({
            bind: 'deltaSortRatio',
            options: [0, 25, 50, 75, 90],
            width: 70
        }),
        filler(),
        'Update Secs: ',
        select({
            bind: 'updateFreq',
            options: [-1, 0.1, 0.5, 1, 2, 5, 10, 20],
            width: 80
        }),
        hspacer(5),
        'Update Rows: ',
        select({
            bind: 'updateCount',
            options: [0, 5, 10, 100, 200, 500, 1000, 2000, 5000, 10000, 20000],
            width: 80
        })
    )
);

const bbar = hoistCmp.factory<CubeTestModel>(({model}) =>
    toolbar(
        filler(),
        storeFilterField({gridModel: model.gridModel}),
        colChooserButton({gridModel: model.gridModel})
    )
);
