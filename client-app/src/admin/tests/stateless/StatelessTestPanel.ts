import {grid} from '@xh/hoist/cmp/grid';
import {filler} from '@xh/hoist/cmp/layout';
import {creates, hoistCmp} from '@xh/hoist/core';
import {Icon} from '@xh/hoist/icon';
import {checkSummary, runButton, testPanel} from '../common/TestPanel';
import {StatelessTestModel} from './StatelessTestModel';

export const statelessTestPanel = hoistCmp.factory({
    displayName: 'StatelessTestPanel',
    model: creates(StatelessTestModel),

    render({model}) {
        return testPanel({
            title: 'Stateless Requests',
            icon: Icon.lock(),
            intro: INTRO,
            tbar: [
                runButton({text: 'Run Checks', onClick: () => model.runChecksAsync()}),
                filler(),
                checkSummary(model.checkCount, model.failureCount)
            ],
            mask: model.runTask,
            children: grid()
        });
    }
});

const INTRO = [
    'Calls a `@Stateless` controller as an outside service would, with an Entra ID token instead',
    'of a login session. Needs the `statelessTestCallerId` and `statelessTestCallerSecret`',
    'configs.',
    '',
    'Run Checks gets a fresh token. It then calls with that token, a tampered token, and the',
    'login of the app itself. Only the first call should get in.'
];
