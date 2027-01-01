import {grid} from '@xh/hoist/cmp/grid';
import {creates, hoistCmp} from '@xh/hoist/core';
import {Icon} from '@xh/hoist/icon';
import {runButton, testPanel} from '../common/TestPanel';
import {SubscriptionsTestModel} from './SubscriptionsTestModel';

export const subscriptionsTestPanel = hoistCmp.factory({
    displayName: 'SubscriptionsTestPanel',
    model: creates(SubscriptionsTestModel),

    render({model}) {
        const {subscribedLocal, subscribedCluster} = model;

        return testPanel({
            title: 'Subscriptions',
            icon: Icon.bolt(),
            intro: INTRO,
            tbar: [
                runButton({
                    text: 'Subscribe Local',
                    icon: Icon.playCircle(),
                    omit: subscribedLocal,
                    onClick: () => model.subscribeLocalAsync()
                }),
                runButton({
                    text: 'Unsubscribe Local',
                    icon: Icon.stopCircle(),
                    intent: 'danger',
                    omit: !subscribedLocal,
                    onClick: () => model.unsubscribeLocalAsync()
                }),
                runButton({
                    text: 'Subscribe Cluster',
                    icon: Icon.playCircle(),
                    omit: subscribedCluster,
                    onClick: () => model.subscribeClusterAsync()
                }),
                runButton({
                    text: 'Unsubscribe Cluster',
                    icon: Icon.stopCircle(),
                    intent: 'danger',
                    omit: !subscribedCluster,
                    onClick: () => model.unsubscribeClusterAsync()
                })
            ],
            children: grid()
        });
    }
});

const INTRO = [
    'Tests server push over the built-in Hoist WebSocket, the connection that',
    '`XH.webSocketService` manages for every app. After you subscribe, the server pushes a mock',
    'update every 3 seconds.',
    '',
    '- **Local** subscribes on the server instance that handles the request.',
    '- **Cluster** subscribes on all instances, to test that each one can push to this client.'
];
