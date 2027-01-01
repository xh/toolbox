import {callout} from '@xh/hoist/cmp/callout';
import {grid} from '@xh/hoist/cmp/grid';
import {vframe} from '@xh/hoist/cmp/layout';
import {text} from '@xh/hoist/cmp/text';
import {creates, hoistCmp} from '@xh/hoist/core';
import {button} from '@xh/hoist/cmp/button';
import {numberInput, switchInput} from '@xh/hoist/cmp/input';
import {panel} from '@xh/hoist/desktop/cmp/panel';
import {toolbar} from '@xh/hoist/desktop/cmp/toolbar';
import {Icon} from '@xh/hoist/icon';
import {wrapperOption, wrapperOptionGroup} from '../../../desktop/common/Wrapper';
import {HEAP_FLAGS, runButton, testPanel} from '../common/TestPanel';
import {PERF_CONFIGS, CubePerfMatrixTestModel} from './CubePerfMatrixTestModel';

export const cubePerfMatrixTestPanel = hoistCmp.factory({
    displayName: 'CubePerfMatrixTestPanel',
    model: creates(CubePerfMatrixTestModel),

    render({model}) {
        return testPanel({
            title: 'Cube Perf Matrix',
            icon: Icon.stopwatch(),
            intro: INTRO,
            options: options(model),
            bbar: bbar(),
            children: vframe(
                // Bind explicitly: a context lookup takes the model's first own GridModel, which is
                // `activeGrid` once a run sets it - mounting the grid under test in both slots.
                grid({model: model.gridModel, testId: 'cube-perf-matrix', flex: 1}),
                panel({
                    title: 'Grid under test',
                    icon: Icon.grid(),
                    compactHeader: true,
                    modelConfig: {side: 'bottom', defaultSize: 260, collapsible: false},
                    children: harnessGrid()
                })
            )
        });
    }
});

const INTRO = [
    'Times Cube builds, delta ticks and structural changes across a fixed set of data shapes.',
    '',
    'Run the full matrix, or one config from the bottom toolbar. Keep this tab visible during a',
    'run.'
];

/**
 * The grid being measured, genuinely mounted - ag-Grid is only instantiated by a rendered `grid()`,
 * so measuring an unmounted GridModel reports the model layer and calls it the grid layer.
 */
const harnessGrid = hoistCmp.factory<CubePerfMatrixTestModel>(({model}) =>
    model.activeGrid ? grid({model: model.activeGrid}) : null
);

const bbar = hoistCmp.factory<CubePerfMatrixTestModel>(({model}) =>
    toolbar(
        'Run single config',
        ...PERF_CONFIGS.map(c =>
            button({
                text: c.id,
                disabled: model.running,
                tooltip: c.label,
                onClick: () => model.runConfigAsync(c.id)
            })
        )
    )
);

const options = (model: CubePerfMatrixTestModel) => [
    wrapperOption({
        label: 'Data layer',
        info: 'Measure the Cube and View alone.',
        control: switchInput({bind: 'withoutGrid', disabled: model.running})
    }),
    wrapperOption({
        label: 'With grid',
        info: 'Also mount the grid under test.',
        control: switchInput({bind: 'withGrid', disabled: model.running})
    }),
    wrapperOption({
        label: 'Tick reps',
        control: numberInput({
            bind: 'reps',
            width: 70,
            min: 1,
            max: 11,
            disabled: model.running
        })
    }),
    wrapperOptionGroup({
        label: 'Actions',
        children: [
            runButton({
                text: 'Run Matrix',
                width: '100%',
                loading: model.running,
                onClick: () => model.runAllAsync()
            }),
            callout({
                omit: model.heapAvailable,
                intent: 'warning',
                size: 'compact',
                title: 'Heap unavailable',
                children: ['Relaunch Chrome with ', text({type: 'code', children: HEAP_FLAGS})]
            }),
            text({omit: !model.status, type: 'description', children: model.status})
        ]
    })
];
