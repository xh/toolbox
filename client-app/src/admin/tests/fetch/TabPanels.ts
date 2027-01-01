import type {ButtonProps} from '@xh/hoist/cmp/button';
import {button} from '@xh/hoist/cmp/button';
import {hbox, vbox} from '@xh/hoist/cmp/layout';
import type {ElementSpec} from '@xh/hoist/core';
import {hoistCmp, XH} from '@xh/hoist/core';
import {Icon} from '@xh/hoist/icon';
import type {ReactNode} from 'react';
import {codes} from './Codes';
import type {FetchApiTestModel} from './FetchApiTestModel';

export const individualBtns = hoistCmp.factory<FetchApiTestModel>(({model}) =>
    buttonList(
        codes.map(it =>
            hbox({
                key: it.code,
                flex: 'none',
                gap: true,
                children: [
                    requestButton({
                        flex: 1,
                        text: `${it.code}: ${it.description}`,
                        onClick: () => model.testCodeAsync(it.code)
                    }),
                    button({
                        icon: Icon.info(),
                        minimal: false,
                        onClick: () => XH.openWindow(`${model.referenceSite}${it.code}`)
                    })
                ]
            })
        )
    )
);

export const codeGroupBtns = hoistCmp.factory<FetchApiTestModel>(({model}) =>
    buttonList(
        codes
            .filter(it => !(it.code % 100))
            .map(it =>
                requestButton({
                    key: it.code,
                    text: `${it.code.toString().replace(/00$/, 'XX')}: Test all ${it.code}s`,
                    onClick: () => model.testCodeGroupAsync(it.code)
                })
            )
    )
);

export const fetchServiceFeatures = hoistCmp.factory<FetchApiTestModel>(({model}) =>
    buttonList([
        requestButton({
            key: 'aborted',
            text: 'Aborted',
            onClick: () => model.testAbortAsync()
        }),
        requestButton({
            key: 'timeout',
            text: 'Timeout (5s)',
            onClick: () => model.testTimeoutAsync()
        })
    ])
);

//------------------------
// Implementation
//------------------------
function buttonList(items: ReactNode[]) {
    return vbox({className: 'xh-pad', flex: 1, gap: true, overflowY: 'auto', children: items});
}

function requestButton(props: ElementSpec<ButtonProps>) {
    return button({
        className: 'tb-fetch-test__request-button',
        flex: 'none',
        minimal: false,
        ...props
    });
}
