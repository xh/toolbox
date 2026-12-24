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
            contentBoxProps: {padding: true},
            children: replies.map((reply, key) => div({key, children: reply}))
        });
    }
});
