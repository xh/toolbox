import {button} from '@xh/hoist/cmp/button';
import {form, FormModel} from '@xh/hoist/cmp/form';
import {grid, GridModel} from '@xh/hoist/cmp/grid';
import {box, div, hbox, pre, span} from '@xh/hoist/cmp/layout';
import type {HoistProps} from '@xh/hoist/core';
import {creates, hoistCmp, HoistModel, lookup, managed, XH} from '@xh/hoist/core';
import {clipboardButton} from '@xh/hoist/desktop/cmp/clipboard';
import {formField} from '@xh/hoist/desktop/cmp/form';
import {slider} from '@xh/hoist/desktop/cmp/input';
import {select, switchInput, textInput} from '@xh/hoist/cmp/input';
import {numberTextRenderer} from '@xh/hoist/format';
import {Icon} from '@xh/hoist/icon';
import {range, startCase} from 'lodash';
import {paletteIcon} from '../../../../core/Icons';
import {demoFrame, demoGrid, demoPanel, demoSection} from '../../../common/Demo';
import {wrapper, wrapperAction, wrapperOption, wrapperOptionGroup} from '../../../common/Wrapper';
import type {ThemeSeed} from './ThemeTintModel';
import {ThemeTintModel} from './ThemeTintModel';
import './ThemePanel.scss';

export const themePanel = hoistCmp.factory({
    displayName: 'ThemePanel',
    model: creates(() => ThemePanelModel),

    render({model}) {
        const {tintModel} = model,
            adjusted = tintModel.adjustedThemes.length > 0;
        return wrapper({
            title: 'Theme',
            icon: paletteIcon(),
            description: [
                'Hoist builds its light and dark themes from a few seed values. Hue and tint,',
                'plus depth in dark, drive the twelve-step neutral ramp behind every surface,',
                'border and text color. Each intent has one fill, and Hoist derives its other',
                'shades.',
                '',
                'The sliders here change those seeds for the whole app, as you drag. Each theme',
                'keeps its own set. The set is saved in local storage and applied at startup, so',
                'it shows on every page. Reset restores the defaults.'
            ],
            links: [
                {
                    url: '$TB/client-app/src/desktop/tabs/system/theme/ThemePanel.ts',
                    notes: 'This example.'
                },
                {
                    url: '$TB/client-app/src/desktop/tabs/system/theme/ThemeTintModel.ts',
                    notes: 'Stores the seeds per theme and writes them on body.'
                },
                {
                    url: '$HR/docs/theming.md',
                    text: 'Theming docs',
                    notes: 'The color model, the seeds and the app recipes.'
                },
                {
                    url: '$HR/styles/vars.scss',
                    notes: 'Where Hoist declares the ramp and derives the intent shades.'
                }
            ],
            options: [
                wrapperOptionGroup({
                    label: `Seeds - ${tintModel.theme} theme`,
                    intent: 'primary',
                    info: seedsNote({model: tintModel}),
                    children: tintModel.seeds.map(seed =>
                        seedOption({key: seed.name, model: tintModel, seed})
                    )
                }),
                wrapperAction({
                    icon: XH.darkTheme ? Icon.sun() : Icon.moon(),
                    text: XH.darkTheme ? 'Switch to light theme' : 'Switch to dark theme',
                    onClick: () => XH.toggleTheme()
                }),
                wrapperAction({
                    icon: Icon.reset(),
                    text: 'Reset',
                    intent: 'danger',
                    disabled: !adjusted,
                    tooltip: 'Restore the defaults in both themes',
                    onClick: () => tintModel.reset()
                })
            ],
            children: demoPanel({
                children: [
                    demoSection({
                        title: 'Preview',
                        note: 'Real Hoist styles, re-colored by the seeds in the rail.',
                        children: [
                            rampFrame(),
                            demoGrid({columns: 2, children: [surfacesFrame(), intentsFrame()]}),
                            demoGrid({columns: 2, children: [controlsFrame(), gridFrame()]})
                        ]
                    }),
                    demoSection({
                        title: 'CSS',
                        note: 'What an app would write for these settings.',
                        children: cssFrame({model: tintModel})
                    })
                ]
            })
        });
    }
});

//------------------
// Controls
//------------------
/** Says whether the seeds are Hoist's defaults, and which themes the user has adjusted. */
const seedsNote = hoistCmp.factory<ThemeTintModel>(({model}) => {
    const {adjustedThemes} = model,
        adjusted = adjustedThemes.length > 0;
    return span({
        className: adjusted ? 'tb-theme__cue tb-theme__cue--active' : 'tb-theme__cue',
        children: adjusted
            ? [Icon.edit(), `Adjusted: ${adjustedThemes.join(' and ')}. Applies to the whole app.`]
            : 'Hoist defaults. Applies to the whole app.'
    });
});

interface SeedOptionProps extends HoistProps<ThemeTintModel> {
    seed: ThemeSeed;
}

/** A rail row for one seed: its value, a slider and a reset to the default. */
const seedOption = hoistCmp.factory<SeedOptionProps>(({model, seed}) => {
    const value = model.getValue(seed),
        adjusted = model.isAdjusted(seed);
    return wrapperOption({
        label: [
            seed.label,
            span({
                className: adjusted
                    ? 'tb-theme__seed-value tb-theme__seed-value--adjusted'
                    : 'tb-theme__seed-value',
                children: ` ${value}`
            })
        ],
        control: hbox({
            className: 'tb-theme__seed-control',
            children: [
                slider({
                    value,
                    min: seed.min,
                    max: seed.max,
                    stepSize: seed.stepSize,
                    labelRenderer: false,
                    // Half a handle at each end, plus 2px for its ring and shadow. The default
                    // padding also makes room for tick labels.
                    width: 152,
                    paddingLeft: 10,
                    paddingRight: 10,
                    domAttrs: {'aria-label': seed.label},
                    onChange: v => model.setValue(seed, v)
                }),
                button({
                    icon: Icon.reset(),
                    tooltip: `Reset to ${seed.defaults[model.theme]}`,
                    disabled: !adjusted,
                    onClick: () => model.resetSeed(seed)
                })
            ]
        }),
        info: seed.info
    });
});

//------------------
// Preview
//------------------
const rampFrame = hoistCmp.factory(() =>
    demoFrame({
        label: 'Neutral ramp',
        info: '--xh-neutral-0 to -11. Surfaces, borders and text read these steps.',
        children: hbox({
            className: 'tb-theme__ramp',
            children: range(12).map(i =>
                div({
                    key: i,
                    className: 'tb-theme__ramp-step',
                    children: [
                        box({
                            className: 'tb-theme__ramp-swatch',
                            style: {background: `var(--xh-neutral-${i})`}
                        }),
                        span(`${i}`)
                    ]
                })
            )
        })
    })
);

const surfacesFrame = hoistCmp.factory(() =>
    demoFrame({
        label: 'Surfaces',
        info: 'Content on --xh-bg, chrome on --xh-bg-alt.',
        children: hbox({
            className: 'tb-theme__surfaces',
            children: [
                ['--xh-bg', 'Content'],
                ['--xh-bg-alt', 'Chrome']
            ].map(([cssVar, label]) =>
                div({
                    key: cssVar,
                    className: 'tb-theme__surface',
                    style: {background: `var(${cssVar})`},
                    children: [
                        span({className: 'tb-theme__surface-label', children: label}),
                        span({className: 'tb-theme__surface-var', children: cssVar}),
                        span({className: 'tb-theme__surface-muted', children: 'Muted text'})
                    ]
                })
            )
        })
    })
);

const intentsFrame = hoistCmp.factory(() =>
    demoFrame({
        label: 'Intents',
        info: 'Each fill, its derived shades and its text color.',
        children: div({
            className: 'tb-theme__intents',
            children: INTENTS.map(intent =>
                hbox({
                    key: intent,
                    className: 'tb-theme__intent',
                    children: [
                        div({
                            className: 'tb-theme__intent-fill',
                            style: {background: `var(--xh-intent-${intent})`},
                            children: startCase(intent)
                        }),
                        hbox({
                            className: 'tb-theme__intent-shades',
                            children: SHADES.map(shade =>
                                box({
                                    key: shade,
                                    title: `--xh-intent-${intent}-${shade}`,
                                    style: {background: `var(--xh-intent-${intent}-${shade})`}
                                })
                            )
                        }),
                        span({
                            className: 'tb-theme__intent-text',
                            style: {color: `var(--xh-intent-${intent}-text-color)`},
                            children: 'Text color'
                        })
                    ]
                })
            )
        })
    })
);

const controlsFrame = hoistCmp.factory<ThemePanelModel>(({model}) =>
    demoFrame({
        label: 'Controls',
        info: 'Buttons and a form.',
        children: div({
            className: 'tb-theme__controls',
            children: [
                hbox({
                    className: 'tb-theme__buttons',
                    children: [
                        button({text: 'Default', minimal: false}),
                        ...INTENTS.map(intent =>
                            button({
                                key: intent,
                                text: startCase(intent),
                                intent,
                                minimal: false
                            })
                        )
                    ]
                }),
                hbox({
                    className: 'tb-theme__buttons',
                    children: [
                        button({icon: Icon.gear(), text: 'Minimal'}),
                        button({
                            icon: Icon.check(),
                            text: 'Outlined',
                            intent: 'primary',
                            outlined: true
                        })
                    ]
                }),
                form({
                    model: model.formModel,
                    fieldDefaults: {inline: true, labelWidth: 60},
                    children: [
                        formField({field: 'symbol', children: textInput()}),
                        formField({
                            field: 'side',
                            children: select({options: ['Buy', 'Sell']})
                        }),
                        formField({field: 'live', label: 'Live', children: switchInput()})
                    ]
                })
            ]
        })
    })
);

const gridFrame = hoistCmp.factory<ThemePanelModel>(({model}) =>
    demoFrame({
        label: 'Grid',
        info: 'One row selected. Hover a row to see the hover color.',
        children: box({
            className: 'tb-theme__grid',
            children: grid({model: model.gridModel})
        })
    })
);

const cssFrame = hoistCmp.factory<ThemeTintModel>(({model}) =>
    div({
        className: 'tb-theme__css',
        children: [
            pre({className: 'tb-theme__css-code', children: model.css}),
            clipboardButton({
                className: 'tb-theme__css-copy',
                getCopyText: () => model.css,
                successMessage: 'CSS copied.',
                minimal: false
            })
        ]
    })
);

const INTENTS = ['primary', 'success', 'warning', 'danger'] as const;
const SHADES = ['darkest', 'darker', 'lighter', 'lightest', 'trans1'];

class ThemePanelModel extends HoistModel {
    @lookup(ThemeTintModel) tintModel: ThemeTintModel;

    @managed formModel = new FormModel({
        fields: [
            {name: 'symbol', initialValue: 'ACME'},
            {name: 'side', initialValue: 'Buy'},
            {name: 'live', initialValue: true}
        ]
    });

    @managed gridModel = new GridModel({
        store: {idSpec: 'region'},
        selModel: 'single',
        columns: [
            {field: 'region', flex: 1},
            {
                field: {name: 'pnl', type: 'number'},
                headerName: 'P&L',
                width: 110,
                align: 'right',
                textRenderer: numberTextRenderer({precision: 0, colorSpec: true})
            }
        ]
    });

    constructor() {
        super();
        this.gridModel.loadData([
            {region: 'Americas', pnl: 1_284_000},
            {region: 'EMEA', pnl: -312_500},
            {region: 'APAC', pnl: 905_200},
            {region: 'LATAM', pnl: -48_300}
        ]);
        this.gridModel.selModel.select('EMEA');
    }
}
