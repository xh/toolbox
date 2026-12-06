import {creates, hoistCmp, HoistModel, XH} from '@xh/hoist/core';
import {bindable} from '@xh/hoist/mobx';
import {p, vframe} from '@xh/hoist/cmp/layout';
import {button} from '@xh/hoist/cmp/button';
import {Icon} from '@xh/hoist/icon';
import {fmtDate} from '@xh/hoist/format';
import {getTestId} from '@xh/hoist/utils/js';

export const explodingPanel = hoistCmp.factory({
    model: creates(() => ErrorExampleModel),
    render({model, extraText, ...props}) {
        if (model.clicks === 3) throw XH.exception('Too many clicks!');
        return vframe({
            alignItems: 'center',
            justifyContent: 'center',
            padding: 10,
            maxWidth: 500,
            margin: '0 auto',
            ...props,
            children: [
                p(
                    'If the button below is clicked too many times, this component will throw an exception during rendering.'
                ),
                p(extraText),
                button({
                    testId: getTestId(props, 'click-btn'),
                    text: 'Click me a few times...',
                    icon: Icon.skull(),
                    intent: 'danger',
                    minimal: false,
                    margin: '20 0',
                    onClick: () => model.clicks++
                }),
                p(`You have clicked me ${model.clicks} times...`),
                p(`I was last (re)mounted at ${fmtDate(model.mounted, {fmt: 'hh:mm:ss'})}`)
            ]
        });
    }
});

class ErrorExampleModel extends HoistModel {
    @bindable accessor clicks = 0;
    mounted = null;

    constructor() {
        super();
        this.mounted = new Date();
    }
}
