import {form, FormModel} from '@xh/hoist/cmp/form';
import {span} from '@xh/hoist/cmp/layout';
import {creates, hoistCmp, managed} from '@xh/hoist/core';
import {required, validEmail} from '@xh/hoist/data';
import {button} from '@xh/hoist/cmp/button';
import {formField} from '@xh/hoist/desktop/cmp/form';
import type {TextInputProps} from '@xh/hoist/cmp/input';
import {switchInput, textInput} from '@xh/hoist/cmp/input';
import {toolbarSep} from '@xh/hoist/desktop/cmp/toolbar';
import {Icon} from '@xh/hoist/icon';
import {bindable} from '@xh/hoist/mobx';
import {
    demoFrame,
    demoGrid,
    demoPlayground,
    demoRow,
    fmtDemoConfig,
    raw
} from '../../../common/Demo';
import {wrapperOption} from '../../../common/Wrapper';
import {inputEntry} from './InputCatalog';
import {InputDemoModel} from './InputDemoModel';
import {inputDemoPage} from './InputDemoPage';

const ENTRY = inputEntry('TextInput');

export const textInputPanel = hoistCmp.factory({
    displayName: 'TextInputPanel',
    model: creates(() => TextInputPanelModel),

    render({model}) {
        const {ambientProps, formInputProps, rowAmbientProps, ambientSnippetProps, formFieldProps} =
            model;
        return inputDemoPage({
            entry: ENTRY,
            description: [
                'Single-line text entry. Supports left icons, an inline clear button, password',
                'masking, and select-on-focus.',
                '',
                'Fills a parent that stacks it, such as a form or a vbox. In a row, such as a',
                'toolbar or an hbox, it takes its natural width: 160px, or 140px when compact. Set',
                '`width` to size it, or `flex: 1` to fill a row.'
            ],
            links: [
                {
                    url: '$HR/cmp/input/README.md',
                    text: 'Inputs docs',
                    notes: 'Input components guide and shared concepts.'
                },
                {
                    url: '$TB/client-app/src/desktop/tabs/forms/inputs/TextInputPanel.ts',
                    notes: 'This example.'
                },
                {url: '$HR/desktop/cmp/input/TextInput.ts', notes: 'Hoist component.'},
                {
                    url: '$HR/cmp/input/HoistInputModel.ts',
                    notes: 'Base class shared by all Hoist inputs.'
                }
            ],
            playgroundOptions: [
                wrapperOption({
                    label: 'Left icon',
                    propName: 'TextInputProps.leftIcon',
                    control: switchInput({bind: 'pgLeftIcon'})
                }),
                wrapperOption({
                    label: 'Clear button',
                    propName: 'TextInputProps.enableClear',
                    control: switchInput({bind: 'pgEnableClear'})
                }),
                wrapperOption({
                    label: 'Rounded',
                    propName: 'TextInputProps.round',
                    control: switchInput({bind: 'pgRound'})
                }),
                wrapperOption({
                    label: 'Placeholder',
                    propName: 'TextInputProps.placeholder',
                    control: textInput({bind: 'pgPlaceholder', width: 150, commitOnChange: true})
                })
            ],
            playground: demoPlayground({
                config: fmtDemoConfig<TextInputProps>('textInput', {
                    bind: 'value',
                    leftIcon: model.pgLeftIcon ? raw('Icon.mail()') : undefined,
                    enableClear: model.pgEnableClear || undefined,
                    round: model.pgRound || undefined,
                    placeholder: model.pgPlaceholder || undefined,
                    ...ambientSnippetProps,
                    width: '100%'
                }),
                value: model.playground,
                children: textInput({
                    bind: 'playground',
                    ...ambientProps,
                    leftIcon: model.pgLeftIcon ? Icon.mail() : null,
                    enableClear: model.pgEnableClear,
                    round: model.pgRound,
                    placeholder: model.pgPlaceholder,
                    width: '100%'
                })
            }),
            variants: [
                demoRow({
                    label: 'Default',
                    info: 'No props beyond bind',
                    children: textInput({
                        bind: 'plain',
                        ...ambientProps,
                        placeholder: 'Enter text...',
                        width: '100%'
                    })
                }),
                demoRow({
                    label: 'Password',
                    info: 'type: password, selectOnFocus',
                    children: textInput({
                        bind: 'password',
                        ...ambientProps,
                        type: 'password',
                        selectOnFocus: true,
                        width: '100%'
                    })
                }),
                demoRow({
                    label: 'Left element',
                    info: 'leftElement - wider than an icon, the padding tracks its width',
                    children: textInput({
                        bind: 'url',
                        ...ambientProps,
                        inputMode: 'url',
                        autoCapitalize: 'none',
                        leftElement: span({className: 'tbox-demo-affix', children: 'https://'}),
                        width: '100%'
                    })
                }),
                demoRow({
                    label: 'Right element',
                    info: 'rightElement - an action button inside the input',
                    children: textInput({
                        bind: 'search',
                        ...ambientProps,
                        placeholder: 'Search...',
                        rightElement: button({icon: Icon.search(), minimal: true}),
                        width: '100%'
                    })
                }),
                demoRow({
                    label: 'Email keyboard',
                    info: "inputMode: 'email', autoCapitalize: 'none' - an email keyboard with no auto-capitals on touch devices",
                    children: textInput({
                        bind: 'email',
                        ...ambientProps,
                        placeholder: 'user@company.com',
                        inputMode: 'email',
                        autoCapitalize: 'none',
                        width: '100%'
                    })
                }),
                demoRow({
                    label: 'Disabled',
                    info: 'disabled: true',
                    children: textInput({
                        bind: 'email',
                        ...ambientProps,
                        disabled: true,
                        width: '100%'
                    })
                }),
                demoRow({
                    label: 'Invalid',
                    info: 'Bound to a failing FormField rule',
                    children: form({
                        model: model.formModel,
                        children: formField({
                            field: 'invalidEmail',
                            label: null,
                            minimal: true,
                            ...formFieldProps,
                            children: textInput()
                        })
                    })
                })
            ],
            toolbarItems: () => [
                textInput({
                    bind: 'tbarSearch',
                    ...rowAmbientProps,
                    placeholder: 'Search...',
                    leftIcon: Icon.search()
                }),
                toolbarSep(),
                textInput({
                    bind: 'tbarFlex',
                    ...rowAmbientProps,
                    placeholder: 'Flexes to fill remaining space...',
                    flex: 1
                })
            ],
            form: demoGrid({
                columns: 2,
                children: [
                    demoFrame({
                        info: 'FormField, label above, required rule satisfied',
                        children: form({
                            model: model.formModel,
                            children: formField({
                                field: 'email',
                                ...formFieldProps,
                                children: textInput({
                                    ...formInputProps,
                                    leftIcon: Icon.mail(),
                                    enableClear: true,
                                    inputMode: 'email',
                                    autoCapitalize: 'none'
                                })
                            })
                        })
                    }),
                    demoFrame({
                        info: 'Inline label, validation message below the field',
                        children: form({
                            model: model.formModel,
                            children: formField({
                                field: 'inlineEmail',
                                inline: true,
                                ...formFieldProps,
                                children: textInput(formInputProps)
                            })
                        })
                    })
                ]
            })
        });
    }
});

const SEEDS = {
    playground: null,
    plain: null,
    password: 'somethingSuperS3cret!',
    url: 'xh.io',
    search: null,
    email: 'support@xh.io',
    tbarSearch: null,
    tbarFlex: null
};

class TextInputPanelModel extends InputDemoModel {
    // Playground props
    @bindable accessor pgLeftIcon = true;
    @bindable accessor pgEnableClear = true;
    @bindable accessor pgRound = false;
    @bindable accessor pgPlaceholder = 'Enter text...';

    // Inputs
    @bindable accessor playground: string = SEEDS.playground;
    @bindable accessor plain: string = SEEDS.plain;
    @bindable accessor password: string = SEEDS.password;
    @bindable accessor url: string = SEEDS.url;
    @bindable accessor search: string = SEEDS.search;
    @bindable accessor email: string = SEEDS.email;
    @bindable accessor tbarSearch: string = SEEDS.tbarSearch;
    @bindable accessor tbarFlex: string = SEEDS.tbarFlex;

    @managed
    override formModel = new FormModel({
        fields: [
            {
                name: 'email',
                displayName: 'Email',
                initialValue: 'support@xh.io',
                rules: [required, validEmail]
            },
            {
                name: 'inlineEmail',
                displayName: 'Email',
                initialValue: 'not-an-email',
                rules: [required, validEmail]
            },
            {name: 'invalidEmail', initialValue: 'not-an-email', rules: [required, validEmail]}
        ]
    });

    get inputSeeds() {
        return SEEDS;
    }

    constructor() {
        super({supportsSize: true});
        // Show the failing rules on load - FormField displays messages only after validation runs.
        this.formModel.validateAsync();
    }
}
