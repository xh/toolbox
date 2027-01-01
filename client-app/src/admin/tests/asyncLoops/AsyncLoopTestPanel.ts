import {numberInput, select} from '@xh/hoist/cmp/input';
import {text} from '@xh/hoist/cmp/text';
import {creates, hoistCmp} from '@xh/hoist/core';
import {fmtNumber} from '@xh/hoist/format';
import {Icon} from '@xh/hoist/icon';
import {sampleGrid} from '../../../desktop/common/grid/SampleGrid';
import {wrapperOption, wrapperOptionGroup} from '../../../desktop/common/Wrapper';
import {runButton, testPanel} from '../common/TestPanel';
import {AsyncLoopTestModel} from './AsyncLoopTestModel';

export const asyncLoopTestPanel = hoistCmp.factory({
    displayName: 'AsyncLoopTestPanel',
    model: creates(AsyncLoopTestModel),

    render({model}) {
        return testPanel({
            title: 'Async Loops',
            icon: Icon.refresh(),
            intro: INTRO,
            options: options(model),
            children: sampleGrid({omitGridTools: true})
        });
    }
});

const INTRO = [
    'Tests `forEachAsync` and `whileAsync`, which yield to the browser during a long loop.',
    '',
    'Run a loop of random work, then scroll and select in the grid while it runs. The grid should',
    'stay responsive with the async loops, and freeze with plain `forEach` and `while`.'
];

const options = (model: AsyncLoopTestModel) => [
    wrapperOption({
        label: 'Iterations',
        control: numberInput({bind: 'iterations', displayWithCommas: true, width: 130})
    }),
    wrapperOption({
        label: 'Loop type',
        control: select({
            bind: 'loopType',
            options: ['forEach', 'while', 'forEachAsync', 'whileAsync'],
            enableFilter: false,
            width: 130
        })
    }),
    wrapperOption({
        label: 'Auto-refresh',
        control: select({
            bind: 'refreshInterval',
            options: [
                {value: -1, label: 'Off'},
                {value: 5, label: '5 secs'},
                {value: 10, label: '10 secs'},
                {value: 30, label: '30 secs'}
            ],
            enableFilter: false,
            width: 130
        })
    }),
    wrapperOptionGroup({
        label: 'Actions',
        children: [
            runButton({
                text: 'Run Loop',
                width: '100%',
                loading: model.loadObserver,
                onClick: () => model.loadAsync()
            }),
            text({
                omit: !model.lastRunDuration,
                type: 'description',
                children: ['Last run took ', fmtNumber(model.lastRunDuration, {label: 'ms'})]
            })
        ]
    })
];
