import {hbox, vbox} from '@xh/hoist/cmp/layout';
import {heading, text} from '@xh/hoist/cmp/text';
import {hoistCmp, XH} from '@xh/hoist/core';
import {button} from '@xh/hoist/cmp/button';
import {Icon} from '@xh/hoist/icon';
import './WelcomeWidget.scss';

/**
 * Mobile Welcome widget - the former landing page, now the top card of the home dashboard. Keeps the
 * pitch and the two key calls-to-action, trimmed to the phone-right subset of the desktop panel.
 */
export const welcomeWidget = hoistCmp.factory({
    displayName: 'WelcomeWidget',
    render() {
        return vbox({
            className: 'tb-welcome-widget',
            children: [
                heading({level: 2, children: 'Build serious web apps.'}),
                text({
                    children: [
                        "Hoist is Extremely Heavy's full-stack toolkit for data-dense enterprise apps. ",
                        'Toolbox is the live reference - every demo here is real Hoist code.'
                    ]
                }),
                hbox({
                    className: 'tb-welcome-widget__ctas',
                    children: [
                        button({
                            className: 'tb-welcome-widget__read-docs',
                            text: 'Read the Docs',
                            icon: Icon.book(),
                            intent: 'primary',
                            minimal: false,
                            onClick: () => XH.navigate('default.docs')
                        }),
                        button({
                            icon: Icon.code(),
                            minimal: false,
                            onClick: () => XH.openWindow('https://github.com/xh/toolbox', 'gitlink')
                        })
                    ]
                })
            ]
        });
    }
});
