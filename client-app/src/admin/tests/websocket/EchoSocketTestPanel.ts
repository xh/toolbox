import {button} from '@xh/hoist/cmp/button';
import {div} from '@xh/hoist/cmp/layout';
import {creates, hoistCmp} from '@xh/hoist/core';
import {textInput} from '@xh/hoist/cmp/input';
import {panel} from '@xh/hoist/desktop/cmp/panel';
import {Icon} from '@xh/hoist/icon';
import {EchoSocketTestModel} from './EchoSocketTestModel';

export const echoSocketTestPanel = hoistCmp.factory({
    model: creates(EchoSocketTestModel),

    render({model}) {
        const {connected, replies} = model;
        return panel({
            tbar: [
                button({
                    text: 'Connect',
                    icon: Icon.playCircle(),
                    intent: 'success',
                    minimal: false,
                    omit: connected,
                    onClick: () => model.connect()
                }),
                textInput({bind: 'text', commitOnChange: true, omit: !connected}),
                button({text: 'Send', omit: !connected, onClick: () => model.send()})
            ],
            scrollable: true,
            children: [
                div({className: 'xh-pad xh-border-bottom', children: INTRO}),
                div({
                    className: 'xh-pad',
                    children: replies.map((reply, key) => div({key, children: reply}))
                })
            ]
        });
    }
});

const INTRO =
    'Tests a custom WebSocket endpoint that the app defines itself, separate from the built-in ' +
    'Hoist connection. Connect opens a plain browser WebSocket to /echoSocket, served by ' +
    'EchoSocketService. The server replies to each message with your username and the text you sent.';
