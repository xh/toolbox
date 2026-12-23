import {button} from '@xh/hoist/cmp/button';
import {p, vframe} from '@xh/hoist/cmp/layout';
import {creates, hoistCmp, HoistModel, XH} from '@xh/hoist/core';
import {panel} from '@xh/hoist/desktop/cmp/panel';
import {Icon} from '@xh/hoist/icon';
import {bindable} from '@xh/hoist/mobx';
import {getTestId} from '@xh/hoist/utils/js';

export const errorExample = hoistCmp.factory({
    model: creates(() => ErrorExampleModel),

    render({model, testId}) {
        // A routine exception is not logged on the server - this one exists only to be caught.
        if (model.throwOnRender) {
            throw XH.exception({message: 'Example error thrown while rendering.', isRoutine: true});
        }

        return panel({
            className: 'tb-layout-tabs__child',
            testId,
            children: vframe({
                alignItems: 'center',
                justifyContent: 'center',
                className: 'xh-pad',
                gap: true,
                children: [
                    p('Click to throw an error while this tab renders.'),
                    button({
                        testId: getTestId(testId, 'throw-btn'),
                        text: 'Throw an error',
                        icon: Icon.skull(),
                        intent: 'danger',
                        outlined: true,
                        size: 'large',
                        onClick: () => (model.throwOnRender = true)
                    })
                ]
            })
        });
    }
});

class ErrorExampleModel extends HoistModel {
    // The boundary unmounts this tab's content when it catches the error, so Retry mounts a
    // fresh model with this flag cleared.
    @bindable accessor throwOnRender = false;
}
