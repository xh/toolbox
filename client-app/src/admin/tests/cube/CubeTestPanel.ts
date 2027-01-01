import {button} from '@xh/hoist/cmp/button';
import {cubeGrid} from '@xh/hoist/cmp/cubegrid';
import {select, switchInput} from '@xh/hoist/cmp/input';
import {filler, hframe} from '@xh/hoist/cmp/layout';
import {storeFilterField} from '@xh/hoist/cmp/store';
import {text} from '@xh/hoist/cmp/text';
import {creates, hoistCmp, XH} from '@xh/hoist/core';
import {colChooserButton} from '@xh/hoist/desktop/cmp/button';
import {groupingChooser} from '@xh/hoist/desktop/cmp/grouping';
import {picker} from '@xh/hoist/desktop/cmp/input';
import {panel} from '@xh/hoist/desktop/cmp/panel';
import {toolbar} from '@xh/hoist/desktop/cmp/toolbar';
import {Icon} from '@xh/hoist/icon';
import {wrapperOption, wrapperOptionGroup} from '../../../desktop/common/Wrapper';
import {HEAP_FLAGS, runButton, testPanel} from '../common/TestPanel';
import {CubeTestModel, PIVOT_MEASURES} from './CubeTestModel';
import {diagnosticsPanel} from './DiagnosticsPanel';
import './CubeTestPanel.scss';

export const cubeTestPanel = hoistCmp.factory({
    displayName: 'CubeTestPanel',
    model: creates(CubeTestModel),

    render({model}) {
        return testPanel({
            title: 'Cube Perf',
            icon: Icon.cube(),
            intro: INTRO,
            className: 'tb-cube-test-panel',
            options: options(model),
            tbar: tbar(),
            children: hframe(
                panel({
                    flex: 1,
                    children: cubeGrid({model: model.cubeGridModel}),
                    mask: 'onLoad',
                    bbar: bbar()
                }),
                diagnosticsPanel()
            )
        });
    }
});

const INTRO = [
    'Times each stage of a Cube data change, from fetch to grid render.',
    '',
    'Load the Cube, then change the query or turn on updates. Diagnostics shows the cost of each',
    'stage.'
];

const tbar = hoistCmp.factory<CubeTestModel>(({model}) =>
    toolbar(
        runButton({
            icon: Icon.refresh(),
            text: 'Load Cube',
            onClick: () => model.loadAsync()
        }),
        button({
            icon: Icon.reset(),
            text: 'Clear Cube',
            onClick: () => model.clear()
        })
    )
);

const options = (model: CubeTestModel) => [
    wrapperOptionGroup({
        label: 'Data',
        children: [
            wrapperOption({
                label: 'Record multiplier',
                info: 'Copies of the fetched orders to load. Applies on the next load.',
                control: select({
                    bind: 'recordMultiplier',
                    options: [1, 2, 5, 10, 20, 50],
                    width: 90
                })
            }),
            wrapperOption({
                label: 'Update every',
                control: select({
                    bind: 'updateFreq',
                    options: [
                        {value: -1, label: 'Off'},
                        ...[0.1, 0.5, 1, 2, 5, 10, 20].map(it => ({value: it, label: `${it}s`}))
                    ],
                    width: 90
                })
            }),
            wrapperOption({
                label: 'Rows per update',
                control: select({
                    bind: 'updateCount',
                    options: [0, 5, 10, 100, 200, 500, 1000, 2000, 5000, 10000, 20000],
                    width: 90
                })
            })
        ]
    }),
    wrapperOptionGroup({
        label: 'Query',
        children: [
            wrapperOption({
                label: 'Group by',
                stacked: true,
                control: groupingChooser({model: model.groupingChooserModel, width: '100%'})
            }),
            wrapperOption({
                label: 'Funds',
                stacked: true,
                control: select({
                    bind: 'fundFilter',
                    options: XH.portfolioService.lookups.funds,
                    placeholder: 'All funds',
                    enableClear: true,
                    enableMulti: true,
                    width: '100%'
                })
            }),
            wrapperOption({
                label: 'Pivot by',
                stacked: true,
                control: select({
                    bind: 'pivotBy',
                    options: model.pivotDimOptions,
                    placeholder: 'No pivot',
                    enableMulti: true,
                    enableClear: true,
                    width: '100%'
                })
            }),
            wrapperOption({
                label: 'Pivot measures',
                stacked: true,
                control: select({
                    bind: 'pivotMeasures',
                    options: PIVOT_MEASURES,
                    enableMulti: true,
                    enableClear: true,
                    width: '100%'
                })
            }),
            wrapperOption({
                label: 'Summary row',
                control: switchInput({bind: 'showSummary'})
            }),
            wrapperOption({
                label: 'Include leaves',
                propName: 'QueryConfig.includeLeaves',
                control: switchInput({bind: 'includeLeaves'})
            }),
            wrapperOption({
                label: 'Global aggregate',
                info: 'Add Pct Commission, which depends on the total of all rows.',
                control: switchInput({bind: 'includeGlobalAgg'})
            })
        ]
    }),
    wrapperOptionGroup({
        label: 'Tuning',
        children: [
            wrapperOption({
                label: 'Max patch ratio',
                propName: 'experimental.maxPatchRatio',
                info: 'Largest change a Store applies as a patch, as a share of its records. 0 turns patching off.',
                control: select({
                    bind: 'maxPatchRatio',
                    options: [0, 0.1, 0.25, 0.5],
                    width: 90
                })
            }),
            wrapperOption({
                label: 'Deferred sort factor',
                propName: 'experimental.deferredSortFactor',
                info: 'Wait between grid sorts, as a multiple of the last sort time. 0 sorts on every change.',
                control: select({
                    bind: 'deferredSortFactor',
                    options: [0, 1, 4, 8, 16],
                    width: 90
                })
            }),
            wrapperOption({
                label: 'Delta sort ratio',
                propName: 'experimental.deltaSortRatio',
                info: 'Percent of changed rows above which the grid runs a full sort.',
                control: select({
                    bind: 'deltaSortRatio',
                    options: [0, 25, 50, 75, 90],
                    width: 90
                })
            })
        ]
    }),
    wrapperOptionGroup({
        label: 'Diagnostics',
        children: [
            wrapperOption({
                label: 'Log stages',
                info: 'Log each operation in these stages to the console.',
                stacked: true,
                control: picker({
                    bind: 'logStages',
                    width: '100%',
                    // Values must match the keys on `CubeTestModel.diagnosticsByStage`.
                    options: [
                        {value: 'cubeStore', label: 'Cube Store'},
                        {value: 'view', label: 'View'},
                        {value: 'gridStore', label: 'Grid Store'},
                        {value: 'grid', label: 'Grid'}
                    ],
                    enableMulti: true,
                    enableClear: true,
                    enableSelectAll: true,
                    displayNoun: 'stage',
                    multiSelectButtonStyle: 'values',
                    multiSelectShowCount: true
                })
            }),
            wrapperOption({
                label: 'Chart memory',
                info: model.gcAvailable
                    ? "Chart the GC'd JS heap after each load, at most once per 10s."
                    : [
                          'To enable, relaunch Chrome with ',
                          text({type: 'code', children: HEAP_FLAGS}),
                          '.'
                      ],
                control: switchInput({bind: 'monitorMemory', disabled: !model.gcAvailable})
            })
        ]
    })
];

const bbar = hoistCmp.factory<CubeTestModel>(({model}) =>
    toolbar(
        filler(),
        storeFilterField({gridModel: model.gridModel}),
        colChooserButton({gridModel: model.gridModel})
    )
);
