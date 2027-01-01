import {grid} from '@xh/hoist/cmp/grid';
import {filler, span, vframe} from '@xh/hoist/cmp/layout';
import {creates, hoistCmp, uses} from '@xh/hoist/core';
import {button} from '@xh/hoist/cmp/button';
import {numberInput, switchInput} from '@xh/hoist/cmp/input';
import {panel} from '@xh/hoist/desktop/cmp/panel';
import {toolbar} from '@xh/hoist/desktop/cmp/toolbar';
import {Icon} from '@xh/hoist/icon';
import {wrapperOption, wrapperOptionGroup} from '../../../desktop/common/Wrapper';
import {checkSummary, runButton, testPanel} from '../common/TestPanel';
import {PROFILES} from './CubeGridBenchData';
import {PivotViewBenchModel} from './PivotViewBenchModel';
import {PivotViewTestModel} from './PivotViewTestModel';

export const pivotViewTestPanel = hoistCmp.factory({
    displayName: 'PivotViewTestPanel',
    model: creates(PivotViewTestModel),

    render({model}) {
        return testPanel({
            title: 'Pivot View',
            icon: Icon.gridPivot(),
            intro: INTRO,
            options: options(model),
            children: vframe(
                panel({
                    title: 'Correctness',
                    icon: Icon.checkCircle(),
                    compactHeader: true,
                    flex: 1,
                    tbar: checkTbar(),
                    children: grid({testId: 'pivot-view-checks'})
                }),
                benchPanel({model: model.benchModel})
            )
        });
    }
});

const INTRO = [
    'Tests the pivoted output of a Cube `View`.',
    '',
    '- **Correctness** compares every aggregate with a value computed on its own, after a load',
    '  and after updates.',
    '- **Benchmark** times builds and ticks for a set of data profiles.'
];

const options = (model: PivotViewTestModel) => {
    const {benchModel} = model;
    return [
        wrapperOptionGroup({
            label: 'Correctness',
            children: [
                wrapperOption({
                    label: 'Tick %',
                    info: 'Share of leaves to change in each update.',
                    control: numberInput({
                        model,
                        bind: 'tickPct',
                        width: 70,
                        min: 0.1,
                        max: 100,
                        stepSize: 0.5
                    })
                }),
                wrapperOption({
                    label: 'Patch records',
                    propName: 'experimental.maxPatchRatio',
                    control: switchInput({model, bind: 'patchRecordSets', disabled: model.running})
                })
            ]
        }),
        wrapperOptionGroup({
            label: 'Benchmark',
            children: [
                wrapperOption({
                    label: 'Tick %',
                    control: numberInput({
                        model: benchModel,
                        bind: 'tickPct',
                        width: 70,
                        min: 0.1,
                        max: 100,
                        stepSize: 0.5,
                        disabled: benchModel.running
                    })
                }),
                wrapperOption({
                    label: 'Reps',
                    info: 'Ticks to time for each profile.',
                    control: numberInput({
                        model: benchModel,
                        bind: 'tickReps',
                        width: 70,
                        min: 1,
                        max: 25,
                        disabled: benchModel.running
                    })
                })
            ]
        })
    ];
};

const checkTbar = hoistCmp.factory<PivotViewTestModel>(({model}) =>
    toolbar(
        runButton({
            text: 'Run Checks',
            loading: model.running,
            onClick: () => model.runAllAsync()
        }),
        filler(),
        checkSummary(model.checkCount, model.failureCount)
    )
);

const benchPanel = hoistCmp.factory({
    model: uses(PivotViewBenchModel),

    render({model}) {
        return panel({
            title: 'Benchmark',
            icon: Icon.chartLine(),
            compactHeader: true,
            modelConfig: {side: 'bottom', defaultSize: 320},
            tbar: benchTbar(),
            children: grid({testId: 'pivot-view-bench'}),
            mask: model.running
        });
    }
});

const benchTbar = hoistCmp.factory<PivotViewBenchModel>(({model}) =>
    toolbar(
        runButton({
            text: 'Run Benchmark',
            loading: model.running,
            onClick: () => model.runAllAsync()
        }),
        '-',
        ...PROFILES.filter(p => !p.optIn).map(profile =>
            button({
                text: profile.label,
                disabled: model.running,
                tooltip: profile.description,
                onClick: () => model.runProfileAsync(profile.id)
            })
        ),
        filler(),
        span({omit: !model.status, className: 'xh-text-color-muted', children: model.status})
    )
);
