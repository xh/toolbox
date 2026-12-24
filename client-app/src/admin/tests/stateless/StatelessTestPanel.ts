import {grid} from '@xh/hoist/cmp/grid';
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
                span(`served as ${model.apiUser ?? '…'}`),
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
    'Tests stateless requests: requests that carry their own credentials and have no HTTP ' +
    'session. Hoist authenticates every request to a @Stateless controller or WebSocket endpoint ' +
    'with AuthenticationService.completeStatelessAuthentication, which accepts an Entra ID ' +
    'app-only access token for Toolbox and serves the caller as the bootstrap admin user. Run ' +
    'Checks first has the server get a token as an outside service would, with the ' +
    'statelessTestCallerId and statelessTestCallerSecret configs. It then sends requests with and ' +
    'without the token and session cookie, and compares each outcome with the expected one. ' +
    'Other controllers ignore the token.';
