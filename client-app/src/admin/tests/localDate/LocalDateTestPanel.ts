import {grid} from '@xh/hoist/cmp/grid';
import {filler} from '@xh/hoist/cmp/layout';
import {creates, hoistCmp} from '@xh/hoist/core';
import {Icon} from '@xh/hoist/icon';
import {checkSummary, runButton, testPanel} from '../common/TestPanel';
import {LocalDateTestModel} from './LocalDateTestModel';

export const localDateTestPanel = hoistCmp.factory({
    displayName: 'LocalDateTestPanel',
    model: creates(LocalDateTestModel),

    render({model}) {
        return testPanel({
            title: 'LocalDate API',
            icon: Icon.calendar(),
            intro: INTRO,
            tbar: [
                runButton({text: 'Run Checks', onClick: () => model.runChecks()}),
                filler(),
                checkSummary(model.checkCount, model.failureCount)
            ],
            children: grid()
        });
    }
});

const INTRO = [
    'Checks how the `LocalDate` API creates, changes, formats and compares dates.',
    '',
    'The checks run when the page opens. Every one should pass.'
];
