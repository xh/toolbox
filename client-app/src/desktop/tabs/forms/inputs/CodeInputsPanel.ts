import {autocompletion, completeFromList} from '@codemirror/autocomplete';
import {form, FormModel} from '@xh/hoist/cmp/form';
import {creates, hoistCmp, managed} from '@xh/hoist/core';
import {isValidJson} from '@xh/hoist/data';
import {formField} from '@xh/hoist/desktop/cmp/form';
import type {JsonInputProps} from '@xh/hoist/desktop/cmp/input';
import {codeInput, jsonInput} from '@xh/hoist/desktop/cmp/input';
import {switchInput} from '@xh/hoist/cmp/input';
import {bindable} from '@xh/hoist/mobx';
import {demoFrame, demoGrid, demoPlayground, demoRow, fmtDemoConfig} from '../../../common/Demo';
import {wrapperOption} from '../../../common/Wrapper';
import {inputEntry} from './InputCatalog';
import {InputDemoModel} from './InputDemoModel';
import {inputDemoPage} from './InputDemoPage';

const ENTRY = inputEntry('JsonInput');

export const codeInputsPanel = hoistCmp.factory({
    displayName: 'CodeInputsPanel',
    model: creates(() => CodeInputsPanelModel),

    render({model}) {
        const {
            ambientProps,
            ambientSnippetProps,
            formFieldProps,
            pgAutoFormat,
            pgSearch,
            pgToolbar,
            pgFullscreen,
            pgWrap
        } = model;
        return inputDemoPage({
            entry: ENTRY,
            title: 'JsonInput & Code',
            description: [
                '`CodeInput` wraps CodeMirror with line numbers, search, a fullscreen mode and',
                'optional formatter and linter hooks. `JsonInput` is the preconfigured JSON',
                'variant with linting and auto-format built in.',
                '',
                'Both bind a string. Size with `height` and `width`.',
                '',
                'Commits on every change by default - turn the ambient switch off to commit on',
                'blur instead.'
            ],
            links: [
                {
                    url: '$HR/cmp/input/README.md',
                    text: 'Inputs docs',
                    notes: 'Input components guide and shared concepts.'
                },
                {
                    url: '$TB/client-app/src/desktop/tabs/forms/inputs/CodeInputsPanel.ts',
                    notes: 'This example.'
                },
                {
                    url: '$HR/desktop/cmp/input/JsonInput.ts',
                    notes: 'Hoist component - preconfigured JSON editor.'
                },
                {
                    url: '$HR/desktop/cmp/input/CodeInput.ts',
                    notes: 'Hoist component - underlying base editor.'
                },
                {
                    url: '$HR/cmp/input/HoistInputModel.ts',
                    notes: 'Base class shared by all Hoist inputs.'
                }
            ],
            playgroundOptions: [
                wrapperOption({
                    label: 'Auto format',
                    propName: 'CodeInputProps.autoFormat',
                    info: 'Formats on blur.',
                    control: switchInput({bind: 'pgAutoFormat'})
                }),
                wrapperOption({
                    label: 'Search',
                    propName: 'CodeInputProps.enableSearch',
                    info: 'Forces the toolbar on.',
                    control: switchInput({bind: 'pgSearch'})
                }),
                wrapperOption({
                    label: 'Toolbar',
                    propName: 'CodeInputProps.showToolbar',
                    control: switchInput({bind: 'pgToolbar'})
                }),
                wrapperOption({
                    label: 'Fullscreen button',
                    propName: 'CodeInputProps.showFullscreenButton',
                    control: switchInput({bind: 'pgFullscreen'})
                }),
                wrapperOption({
                    label: 'Line wrapping',
                    propName: 'CodeInputProps.lineWrapping',
                    control: switchInput({bind: 'pgWrap'})
                })
            ],
            playground: demoPlayground({
                instanceWidth: 420,
                config: fmtDemoConfig<JsonInputProps>('jsonInput', {
                    bind: 'value',
                    autoFormat: pgAutoFormat || undefined,
                    enableSearch: pgSearch || undefined,
                    showToolbar: pgToolbar || undefined,
                    showFullscreenButton: pgFullscreen === false ? false : undefined,
                    lineWrapping: pgWrap || undefined,
                    ...ambientSnippetProps,
                    height: 180,
                    width: '100%'
                }),
                value: model.playground,
                children: jsonInput({
                    bind: 'playground',
                    ...ambientProps,
                    autoFormat: pgAutoFormat,
                    enableSearch: pgSearch,
                    showToolbar: pgToolbar,
                    showFullscreenButton: pgFullscreen,
                    lineWrapping: pgWrap,
                    height: 180,
                    width: '100%'
                })
            }),
            variants: [
                demoRow({
                    label: 'JsonInput',
                    info: 'Default - JSON linting and formatting',
                    children: jsonInput({bind: 'json', ...ambientProps, height: 140, width: '100%'})
                }),
                demoRow({
                    label: 'CodeInput',
                    info: 'Base editor, no language mode',
                    children: codeInput({bind: 'code', ...ambientProps, height: 140, width: '100%'})
                }),
                demoRow({
                    label: 'Read-only',
                    info: "readonly: true, language: 'javascript' - highlighted at the normal fill",
                    children: codeInput({
                        bind: 'readonlyCode',
                        ...ambientProps,
                        readonly: true,
                        language: 'javascript',
                        height: 140,
                        width: '100%'
                    })
                }),
                demoRow({
                    label: 'Line styles',
                    info: 'lineStyles highlighting line 2',
                    children: codeInput({
                        bind: 'styledCode',
                        ...ambientProps,
                        lineStyles: [{lines: [2], className: 'xh-text-color-accent'}],
                        height: 140,
                        width: '100%'
                    })
                }),
                demoRow({
                    label: 'Autocomplete',
                    info: 'extensions: [autocompletion(...)] - Ctrl-Space or type to complete',
                    children: codeInput({
                        bind: 'sql',
                        ...ambientProps,
                        language: 'sql',
                        extensions: [
                            autocompletion({override: [completeFromList(SQL_OPERATIONS)]})
                        ],
                        height: 140,
                        width: '100%'
                    })
                }),
                demoRow({
                    label: 'Disabled',
                    info: 'disabled: true',
                    children: jsonInput({
                        bind: 'disabledJson',
                        ...ambientProps,
                        disabled: true,
                        height: 140,
                        width: '100%'
                    })
                }),
                demoRow({
                    label: 'Invalid',
                    info: 'isValidJson rule with malformed JSON',
                    children: form({
                        model: model.formModel,
                        children: formField({
                            field: 'invalidJson',
                            label: null,
                            minimal: true,
                            ...formFieldProps,
                            children: jsonInput({height: 140, width: '100%'})
                        })
                    })
                })
            ],
            form: demoGrid({
                columns: 2,
                children: [
                    demoFrame({
                        info: 'FormField, label above, isValidJson rule satisfied',
                        children: form({
                            model: model.formModel,
                            children: formField({
                                field: 'config',
                                ...formFieldProps,
                                children: jsonInput({height: 120, width: '100%'})
                            })
                        })
                    }),
                    demoFrame({
                        info: 'Inline label, validation message below the field',
                        children: form({
                            model: model.formModel,
                            children: formField({
                                field: 'overrides',
                                inline: true,
                                ...formFieldProps,
                                children: jsonInput({height: 120, width: '100%'})
                            })
                        })
                    })
                ]
            })
        });
    }
});

const TOOLBOX_JSON = JSON.stringify(
    {
        name: 'Toolbox',
        version: 4,
        features: ['grids', 'charts', 'forms'],
        config: {theme: 'dark', locale: 'en-US'}
    },
    null,
    2
);
const SQL_OPERATIONS = ['SELECT', 'FROM', 'WHERE', 'GROUP BY', 'ORDER BY', 'LIMIT', 'JOIN'];
const SAMPLE_SQL = 'SELECT name, version\nFROM apps\n';
const SAMPLE_CODE = "const model = new FormModel({\n    fields: [{name: 'email'}]\n});";

const SEEDS = {
    playground: TOOLBOX_JSON,
    json: TOOLBOX_JSON,
    code: SAMPLE_CODE,
    readonlyCode: SAMPLE_CODE,
    styledCode: SAMPLE_CODE,
    sql: SAMPLE_SQL,
    disabledJson: TOOLBOX_JSON
};

class CodeInputsPanelModel extends InputDemoModel {
    // Playground props
    @bindable accessor pgAutoFormat = true;
    @bindable accessor pgSearch = true;
    @bindable accessor pgToolbar = false;
    @bindable accessor pgFullscreen = true;
    @bindable accessor pgWrap = false;

    // Inputs
    @bindable accessor playground: string = SEEDS.playground;
    @bindable accessor json: string = SEEDS.json;
    @bindable accessor code: string = SEEDS.code;
    @bindable accessor readonlyCode: string = SEEDS.readonlyCode;
    @bindable accessor styledCode: string = SEEDS.styledCode;
    @bindable accessor sql: string = SEEDS.sql;
    @bindable accessor disabledJson: string = SEEDS.disabledJson;

    @managed
    override formModel = new FormModel({
        fields: [
            {
                name: 'config',
                displayName: 'Config',
                initialValue: TOOLBOX_JSON,
                rules: [isValidJson]
            },
            {
                name: 'overrides',
                displayName: 'Overrides',
                initialValue: '{oops}',
                rules: [isValidJson]
            },
            {name: 'invalidJson', initialValue: '{"name": "Toolbox",}', rules: [isValidJson]}
        ]
    });

    get inputSeeds() {
        return SEEDS;
    }

    constructor() {
        super({commitOnChangeDefault: true});
        // Show the failing rules on load - FormField displays messages only after validation runs.
        this.formModel.validateAsync();
    }
}
