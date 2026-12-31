import {hoistCmp, XH} from '@xh/hoist/core';
import {fragment, span} from '@xh/hoist/cmp/layout';
import {panel} from '@xh/hoist/mobile/cmp/panel';
import {Icon} from '@xh/hoist/icon';
import {exampleList, exampleRow} from '../cmp/example/ExampleList';
import {exampleScreen} from '../cmp/example/ExampleScreen';

export const popupsPage = hoistCmp.factory({
    render() {
        return exampleScreen({
            title: 'Popups',
            icon: Icon.comment(),
            description: [
                'Hoist surfaces alerts, confirms, prompts, configurable messages, and toasts through',
                'simple `XH` calls (most returning a Promise). Tap a row to show one.'
            ],
            links: [
                {url: '$TB/client-app/src/mobile/popups/PopupsPage.ts', notes: 'This example.'},
                {
                    url: '$HR/appcontainer/README.md',
                    text: 'Dialogs & Toasts',
                    notes: 'Alerts, confirms, prompts, messages, toasts.'
                },
                {
                    url: '$HR/core/XH.ts',
                    text: 'XH',
                    notes: 'XH.alert / confirm / prompt / message / toast.'
                }
            ],
            children: panel({
                className: 'tb-page xh-tiled-bg',
                scrollable: true,
                children: exampleList({
                    children: [
                        exampleRow({
                            title: 'Alert',
                            subtitle: 'One button to acknowledge.',
                            icon: Icon.warning(),
                            onClick: () => {
                                XH.alert({
                                    title: 'Alert',
                                    message: 'This is an alert dialog.'
                                });
                            }
                        }),
                        exampleRow({
                            title: 'Confirm',
                            subtitle: 'Confirm or cancel a choice.',
                            icon: Icon.question(),
                            onClick: () => {
                                XH.confirm({
                                    title: 'Confirm',
                                    message: 'This is a confirm dialog.'
                                }).then(ret =>
                                    XH.toast({
                                        message: span(`That popup resolved to ${ret}`),
                                        intent: ret ? 'success' : 'danger'
                                    })
                                );
                            }
                        }),
                        exampleRow({
                            title: 'Extra Confirm',
                            subtitle: 'Needs an explicit opt-in.',
                            icon: Icon.checkCircle(),
                            onClick: () => {
                                XH.confirm({
                                    title: 'Extra Confirm',
                                    message: 'This is a confirm dialog with extra confirm.',
                                    extraConfirmText: 'I agree'
                                });
                            }
                        }),
                        exampleRow({
                            title: 'Prompt',
                            subtitle: 'Collects text input.',
                            icon: Icon.edit(),
                            onClick: () => {
                                XH.prompt<string>({
                                    title: 'Prompt',
                                    message: 'This is a prompt dialog.'
                                }).then(ret =>
                                    XH.toast({
                                        message: span(`That popup resolved to ${ret}`)
                                    })
                                );
                            }
                        }),
                        exampleRow({
                            title: 'Message',
                            subtitle: 'Custom buttons and icons.',
                            icon: Icon.comment(),
                            onClick: () => {
                                XH.confirm({
                                    title: 'Message',
                                    icon: Icon.comment(),
                                    message: 'Messages are highly configurable.',
                                    confirmProps: {text: 'Ok, got it', icon: Icon.thumbsUp()},
                                    cancelProps: {text: 'Exit', intent: 'danger'},
                                    cancelAlign: 'left'
                                });
                            }
                        }),
                        exampleRow({
                            title: 'Toast',
                            subtitle: 'A brief notice that closes itself.',
                            icon: Icon.toast(),
                            onClick: () => {
                                XH.toast({
                                    message: 'This is a toast.',
                                    icon: Icon.comment()
                                });
                            }
                        }),
                        exampleRow({
                            title: 'Danger Toast',
                            subtitle: 'A toast styled as an error.',
                            icon: Icon.skull(),
                            onClick: () => {
                                XH.dangerToast({
                                    message: fragment('This is a toast shown via XH.dangerToast()'),
                                    icon: Icon.skull()
                                });
                            }
                        })
                    ]
                })
            })
        });
    }
});
