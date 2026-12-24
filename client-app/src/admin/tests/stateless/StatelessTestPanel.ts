import {grid} from '@xh/hoist/cmp/grid';
import {textInput} from '@xh/hoist/cmp/input';
import {div, filler, span} from '@xh/hoist/cmp/layout';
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
                span('API key'),
                textInput({bind: 'apiKey', width: 320, commitOnChange: true}),
                span(`served as ${model.apiUser ?? '…'}`),
                filler(),
                button({
                    text: 'Run Checks',
                    icon: Icon.play(),
                    intent: 'success',
                    minimal: false,
                    disabled: !model.apiKey,
                    onClick: () => model.runChecksAsync()
                })
            ],
            mask: model.runTask,
            items: [div({className: 'xh-pad xh-border-bottom', item: INTRO}), grid()]
        });
    }
});

const INTRO =
    'Tests stateless requests: requests that carry their own credentials and have no HTTP ' +
    'session. Hoist authenticates every request to a @Stateless controller or WebSocket endpoint ' +
    'with AuthenticationService.completeStatelessAuthentication, which accepts the statelessApiKey ' +
    'config as a bearer token and serves the caller as the statelessApiUser config. Other ' +
    'controllers ignore the key. Run Checks sends requests with and without the key and session ' +
    'cookie, and compares each outcome with the expected one.';
