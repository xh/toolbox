import {select, switchInput} from '@xh/hoist/cmp/input';
import {hframe} from '@xh/hoist/cmp/layout';
import {tabContainer} from '@xh/hoist/cmp/tab';
import {creates, hoistCmp} from '@xh/hoist/core';
import {jsonInput} from '@xh/hoist/desktop/cmp/input';
import {panel} from '@xh/hoist/desktop/cmp/panel';
import {Icon} from '@xh/hoist/icon';
import {wrapperOption} from '../../../desktop/common/Wrapper';
import {testPanel} from '../common/TestPanel';
import {FetchApiTestModel} from './FetchApiTestModel';
import './FetchApiTestPanel.scss';

export const fetchApiTestPanel = hoistCmp.factory({
    displayName: 'FetchApiTestPanel',
    model: creates(FetchApiTestModel),

    render({model}) {
        return testPanel({
            title: 'Fetch API',
            icon: Icon.cloudDownload(),
            intro: INTRO,
            options: options(model),
            mask: model.runTask,
            children: hframe(
                panel({
                    title: 'Requests',
                    icon: Icon.play(),
                    compactHeader: true,
                    className: 'xh-border-right',
                    width: 425,
                    flex: 'none',
                    children: tabContainer()
                }),
                panel({
                    title: 'Outcome',
                    icon: Icon.json(),
                    compactHeader: true,
                    flex: 1,
                    children: jsonInput({
                        flex: 1,
                        width: '100%',
                        readonly: true,
                        value: model.outcome
                    })
                })
            )
        });
    }
});

const INTRO = [
    'Tests how `FetchService` handles each HTTP status code, plus aborts and timeouts.',
    '',
    'Pick a server and method, then send a request. Outcome shows the parsed response or the',
    'exception.'
];

const options = (model: FetchApiTestModel) => {
    const disabled = model.runTask.isPending;
    return [
        wrapperOption({
            label: 'Server',
            control: select({
                bind: 'testServer',
                options: model.testServers,
                enableFilter: false,
                width: 130,
                disabled
            })
        }),
        wrapperOption({
            label: 'Method',
            control: select({
                bind: 'testMethod',
                options: model.testMethods,
                enableFilter: false,
                width: 130,
                disabled
            })
        }),
        wrapperOption({
            label: 'Correlation IDs',
            control: switchInput({bind: 'testCorrelationIds', disabled})
        })
    ];
};
