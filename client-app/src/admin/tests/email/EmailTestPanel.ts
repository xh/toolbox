import {button} from '@xh/hoist/cmp/button';
import type {CardProps} from '@xh/hoist/cmp/card';
import {card} from '@xh/hoist/cmp/card';
import {form} from '@xh/hoist/cmp/form';
import {select, switchInput, textArea, textInput} from '@xh/hoist/cmp/input';
import {div, filler, fragment, hbox, pre, vframe} from '@xh/hoist/cmp/layout';
import {mask} from '@xh/hoist/cmp/mask';
import type {ElementSpec} from '@xh/hoist/core';
import {creates, hoistCmp} from '@xh/hoist/core';
import {formField} from '@xh/hoist/desktop/cmp/form';
import {Icon} from '@xh/hoist/icon';
import {runButton, testPanel} from '../common/TestPanel';
import {EmailTestModel} from './EmailTestModel';

export const emailTestPanel = hoistCmp.factory({
    displayName: 'EmailTestPanel',
    model: creates(EmailTestModel),

    render() {
        return testPanel({
            title: 'Email',
            icon: Icon.mail(),
            intro: INTRO,
            children: vframe({
                padding: true,
                gap: true,
                items: [
                    hbox({flex: 1, minHeight: 0, gap: true, items: [sendForm(), sendResult()]}),
                    hbox({height: '25%', gap: true, items: [parseAddresses(), configs()]})
                ]
            })
        });
    }
});

const INTRO = [
    'Sends an email through `EmailService`, and shows how the service parses addresses and the',
    '`xhEmail*` configs.',
    '',
    'Leave a field blank to use its default. Send delivers a real email, unless the configs block',
    'it.'
];

const sendForm = hoistCmp.factory<EmailTestModel>(({model}) =>
    fillCard({
        title: 'EmailService.sendEmail()',
        icon: Icon.mail(),
        width: 480,
        flex: 'none',
        position: 'relative',
        children: [
            form({
                fieldDefaults: {labelSide: 'left', minimal: true, labelWidth: 110},
                children: div({
                    style: {flex: 1, minHeight: 0, overflowY: 'auto'},
                    children: [
                        formField({field: 'to', children: addressInput()}),
                        formField({field: 'cc', children: addressInput()}),
                        formField({field: 'bcc', children: addressInput()}),
                        formField({
                            field: 'from',
                            children: addressInput({placeholder: 'xhEmailDefaultSender'})
                        }),
                        formField({field: 'subject', children: textInput()}),
                        formField({
                            field: 'bodyType',
                            children: select({
                                options: ['html', 'text'],
                                enableFilter: false,
                                width: 120
                            })
                        }),
                        formField({field: 'body', children: textArea({height: 60})}),
                        formField({
                            field: 'attachmentType',
                            children: select({
                                options: [
                                    {label: 'None', value: null},
                                    {label: 'byte[]', value: 'bytes'},
                                    {label: 'File', value: 'file'},
                                    {label: 'InputStreamSource', value: 'inputStreamSource'},
                                    {label: 'Invalid (String)', value: 'invalid'}
                                ],
                                enableFilter: false
                            })
                        }),
                        hbox(
                            formField({field: 'markImportant', flex: 1, children: switchInput()}),
                            formField({field: 'async', flex: 1, children: switchInput()})
                        )
                    ]
                })
            }),
            hbox({
                flex: 'none',
                items: [
                    filler(),
                    runButton({
                        text: 'Send',
                        icon: Icon.mail(),
                        onClick: () => model.sendAsync()
                    })
                ]
            }),
            mask({bind: model.sendTask})
        ]
    })
);

const sendResult = hoistCmp.factory<EmailTestModel>(({model}) => {
    const {sendResult} = model;
    return fillCard({
        title: 'Last sendEmail() result',
        icon: sendResult ? (sendResult.success ? Icon.check() : Icon.warning()) : Icon.info(),
        children: jsonOutput({value: sendResult, placeholder: 'No email sent yet.'})
    });
});

const parseAddresses = hoistCmp.factory<EmailTestModel>(({model}) =>
    fillCard({
        title: 'EmailService.parseAddresses()',
        icon: Icon.code(),
        children: [
            hbox({
                flex: 'none',
                gap: true,
                items: [
                    textInput({
                        bind: 'parseInput',
                        flex: 1,
                        placeholder: 'e.g.  a, ,b@c.com,,  or  NONE'
                    }),
                    button({
                        text: 'Parse',
                        icon: Icon.play(),
                        minimal: false,
                        onClick: () => model.parseAddressesAsync()
                    })
                ]
            }),
            jsonOutput({
                value: model.parseResult,
                placeholder:
                    'Blank entries should be dropped and "none" (any case) should return null.'
            })
        ]
    })
);

const configs = hoistCmp.factory<EmailTestModel>(({model}) =>
    fillCard({
        title: fragment(
            'xhEmail* configs',
            button({
                text: 'Refresh',
                intent: 'primary',
                size: 'compact',
                minHeight: 20, // Fits the card header without making it taller.
                onClick: () => model.refreshAsync()
            })
        ),
        icon: Icon.settings(),
        children: jsonOutput({value: model.configs, placeholder: 'Loading...'})
    })
);

/** A Card that fills its row, with content that fills the card and scrolls within it. */
const fillCard = (props: ElementSpec<CardProps>) =>
    card({
        flex: 1,
        minWidth: 0,
        display: 'flex',
        flexDirection: 'column',
        contentBoxProps: {flex: 1, minHeight: 0, gap: true},
        ...props
    });

const jsonOutput = hoistCmp.factory(({value, placeholder}) =>
    pre({
        style: {margin: 0, overflow: 'auto', fontSize: 12, whiteSpace: 'pre-wrap'},
        children: value ? JSON.stringify(value, null, 2) : placeholder
    })
);

// Address fields: an email keyboard with no auto-capitals on touch devices.
const addressInput = (props = {}) =>
    textInput({inputMode: 'email', autoCapitalize: 'none', ...props});
