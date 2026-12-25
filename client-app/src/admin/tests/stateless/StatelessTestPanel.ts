import {grid} from '@xh/hoist/cmp/grid';
import {div, filler} from '@xh/hoist/cmp/layout';
import {creates, hoistCmp} from '@xh/hoist/core';
import {button} from '@xh/hoist/cmp/button';
import {panel} from '@xh/hoist/desktop/cmp/panel';
import {Icon} from '@xh/hoist/icon';
import {StatelessTestModel} from './StatelessTestModel';

export const statelessTestPanel = hoistCmp.factory({
    model: creates(StatelessTestModel),

    render({model}) {
        return panel({
            tbar: [
                filler(),
                button({
                    text: 'Run Checks',
                    icon: Icon.play(),
                    intent: 'success',
                    minimal: false,
                    onClick: () => model.runChecksAsync()
                })
            ],
            mask: model.runTask,
            items: [div({className: 'xh-pad xh-border-bottom', item: INTRO}), grid()]
        });
    }
});

const INTRO =
    'Calls a @Stateless controller as an outside service would: with an Entra ID token instead of ' +
    'a login session. Run Checks gets a fresh token, then calls with the token, a tampered token, ' +
    "and the app's own login. Only the first should get in. Needs the statelessTestCallerId and " +
    'statelessTestCallerSecret configs.';
