import {button} from '@xh/hoist/cmp/button';
import {form, FormModel} from '@xh/hoist/cmp/form';
import {grid, GridModel} from '@xh/hoist/cmp/grid';
import {switchInput, textArea, textInput} from '@xh/hoist/cmp/input';
import {div, filler, hbox, pre, span, vbox} from '@xh/hoist/cmp/layout';
import type {HeadingProps, TextProps, TextType} from '@xh/hoist/cmp/text';
import {heading, text} from '@xh/hoist/cmp/text';
import type {ColorName, Intent} from '@xh/hoist/core';
import {Colors, creates, hoistCmp, HoistModel, managed} from '@xh/hoist/core';
import {formField} from '@xh/hoist/desktop/cmp/form';
import {colorInput, intentInput, segmentedControl, slider} from '@xh/hoist/desktop/cmp/input';
import {fmtNumber} from '@xh/hoist/format';
import {Icon} from '@xh/hoist/icon';
import {bindable} from '@xh/hoist/mobx';
import {compact, includes} from 'lodash';
import type {HTMLAttributes, ReactNode} from 'react';
import {
    demoFrame,
    demoGrid,
    demoPanel,
    demoPlayground,
    demoSection,
    demoToolbar,
    fmtDemoConfig,
    quoteLiteral,
    raw
} from '../../../common/Demo';
import {wrapper, wrapperOption, wrapperOptionGroup} from '../../../common/Wrapper';
import {cardWithClasses} from './text/CardWithClasses';
import classesSource from './text/CardWithClasses.ts?raw';
import {cardWithComponents} from './text/CardWithComponents';
import componentsSource from './text/CardWithComponents.ts?raw';
import './TextPanel.scss';

const TYPES: TextType[] = ['label', 'description', 'caption', 'code'],
    LEVELS: Array<HeadingProps['level']> = [1, 2, 3, 4, 5, 6],
    BOOK = 'Positions as of the close of business, with P&L by sector and the largest movers.',
    SAMPLE =
        'Positions as of the close of business, with P&L by sector and the largest movers. Marks use the 4pm snapshot, and trades booked after the cutoff roll into the next day. Restated figures carry a footnote.',
    LONG =
        'Net exposure by sector and region, as of the close of business. Includes pending trades and excludes positions held for settlement.',
    TYPE_ROWS: Array<[string, () => ReactNode, string]> = [
        ['label', () => text({type: 'label', children: 'Trader'}), '--xh-text-label-*'],
        [
            'description',
            () => text({type: 'description', children: BOOK}),
            '--xh-text-description-*'
        ],
        [
            'caption',
            () => text({type: 'caption', children: 'Updated 2 minutes ago'}),
            '--xh-text-caption-*'
        ],
        ['code', () => text({type: 'code', children: 'T-40213'}), '--xh-text-code-*'],
        ['none', () => text({children: 'Body text at the base size.'}), '--xh-font-size']
    ],
    VARIANTS: Array<[string, Partial<TextProps>]> = [
        ['default', {}],
        ['muted', {muted: true}],
        ['unmuted', {muted: false}],
        ['warning', {intent: 'warning'}],
        ['teal', {color: 'teal'}],
        ['caps', {caps: true}]
    ],
    TRUNCATIONS: Array<[string, string, TextProps]> = [
        ['No truncation', 'Wraps to fit', {}],
        ['truncate: true', 'One line, with an ellipsis', {truncate: true}],
        ['lineClamp: 2', 'Clamped to two lines', {lineClamp: 2}]
    ];

export const textPanel = hoistCmp.factory({
    displayName: 'TextPanel',
    model: creates(() => TextPanelModel),

    render({model}) {
        return wrapper({
            title: 'Text',
            icon: Icon.fileText(),
            description: [
                '`text` renders text of a named type: a label, a description, a caption, or code.',
                'The app names what the text is, and Hoist sets its font, size, weight, line height',
                'and color from the `--xh-text-{type}-*` vars.',
                '',
                '`heading` renders an h1-h6, and its `level` sets both the tag and the look. Plain',
                'h-tags read the same `--xh-heading-*` vars, so `h2()` and `heading({level: 2})`',
                'match. A `heading` has no outer margin.',
                '',
                '`intent`, `color`, `muted`, `caps`, `truncate` and `lineClamp` work on both.',
                'Hoist components that show the same text read the same vars - `FormField` labels',
                'read the label type.'
            ],
            links: [
                {
                    url: '$TB/client-app/src/desktop/tabs/components/general/TextPanel.ts',
                    notes: 'This example.'
                },
                {url: '$HR/cmp/text/README.md', text: 'Text docs'},
                {url: '$HR/cmp/text/Text.ts', notes: 'Hoist components.'},
                {url: '$HR/styles/XH.scss', notes: 'The .xh-text--* classes.'},
                {url: '$HR/styles/vars.scss', notes: 'The --xh-text-* and --xh-heading-* vars.'}
            ],
            options: [
                wrapperOptionGroup({
                    label: 'Playground',
                    info: 'Drives the Playground text.',
                    icon: Icon.experiment(),
                    intent: 'primary',
                    children: [
                        wrapperOption({
                            label: 'Component',
                            control: segmentedControl({
                                bind: 'component',
                                fill: false,
                                size: 'compact',
                                options: [
                                    {value: 'text', label: 'text()'},
                                    {value: 'heading', label: 'heading()'}
                                ]
                            })
                        }),
                        wrapperOption({
                            label: 'Type',
                            propName: 'TextProps.type',
                            omit: model.isHeading,
                            control: segmentedControl({
                                bind: 'type',
                                fill: false,
                                size: 'compact',
                                options: [{value: null, label: 'none'}, ...TYPES]
                            })
                        }),
                        wrapperOption({
                            label: 'Level',
                            propName: 'HeadingProps.level',
                            omit: !model.isHeading,
                            control: slider({
                                bind: 'level',
                                min: 1,
                                max: 6,
                                stepSize: 1,
                                labelStepSize: 1,
                                width: 150
                            })
                        }),
                        wrapperOption({
                            label: 'Intent',
                            propName: 'TextProps.intent',
                            control: intentInput({bind: 'intent', enableClear: true})
                        }),
                        wrapperOption({
                            label: 'Color',
                            propName: 'TextProps.color',
                            info: 'A color name or any CSS color. Wins over intent.',
                            control: colorInput({bind: 'color', enableClear: true})
                        }),
                        wrapperOption({
                            label: 'Muted',
                            propName: 'TextProps.muted',
                            info: 'Descriptions and captions are muted by default.',
                            control: segmentedControl({
                                bind: 'muted',
                                fill: false,
                                size: 'compact',
                                options: [
                                    {value: null, label: 'default'},
                                    {value: true, label: 'true'},
                                    {value: false, label: 'false'}
                                ]
                            })
                        }),
                        wrapperOption({
                            label: 'Caps',
                            propName: 'TextProps.caps',
                            control: switchInput({bind: 'caps'})
                        }),
                        wrapperOption({
                            label: 'Truncate',
                            propName: 'TextProps.truncate',
                            control: switchInput({bind: 'truncate'})
                        }),
                        wrapperOption({
                            label: 'Line clamp',
                            propName: 'TextProps.lineClamp',
                            control: segmentedControl({
                                bind: 'lineClamp',
                                fill: false,
                                size: 'compact',
                                options: [
                                    {value: null, label: 'none'},
                                    {value: 2, label: '2'},
                                    {value: 3, label: '3'}
                                ]
                            })
                        }),
                        wrapperOption({
                            label: 'Text',
                            propName: 'TextProps.children',
                            stacked: true,
                            control: textArea({
                                bind: 'sample',
                                width: '100%',
                                height: 116,
                                commitOnChange: true
                            })
                        })
                    ]
                })
            ],
            children: demoPanel({
                children: [
                    demoSection({
                        title: 'Playground',
                        intent: 'primary',
                        children: demoPlayground({
                            showValue: false,
                            altConfig: {label: 'With tags and classes', code: model.classSnippet},
                            caption: 'The instance column is 340px wide, to show truncation.',
                            config: model.isHeading
                                ? fmtDemoConfig<HeadingProps>('heading', {
                                      level: model.level === 3 ? undefined : model.level,
                                      ...model.snippet
                                  })
                                : fmtDemoConfig<TextProps>('text', {
                                      type: model.type ?? undefined,
                                      ...model.snippet
                                  }),
                            children: model.isHeading
                                ? heading({level: model.level, ...model.snippet})
                                : text({type: model.type, ...model.snippet})
                        })
                    }),
                    div({
                        className: 'tb-text-panel__row',
                        children: [
                            demoSection({
                                title: 'Types',
                                note: 'Each type, with the vars it reads.',
                                children: demoFrame({
                                    children: div({
                                        className: 'tb-text-panel__types',
                                        children: TYPE_ROWS.flatMap(([name, render, vars]) => [
                                            text({
                                                key: `${name}-name`,
                                                type: 'code',
                                                children: name
                                            }),
                                            div({key: `${name}-sample`, children: render()}),
                                            text({
                                                key: `${name}-vars`,
                                                type: 'caption',
                                                children: vars
                                            })
                                        ])
                                    })
                                })
                            }),
                            demoSection({
                                title: 'Colors and Contrast',
                                note: 'A muted type stays muted in its color.',
                                children: demoFrame({
                                    info: "unmuted is muted: false, warning is intent: 'warning', teal is color: 'teal'",
                                    children: div({
                                        className: 'tb-text-panel__matrix',
                                        children: [
                                            span(),
                                            ...VARIANTS.map(([label]) =>
                                                text({
                                                    key: label,
                                                    type: 'code',
                                                    muted: true,
                                                    children: label
                                                })
                                            ),
                                            ...TYPES.flatMap(type => [
                                                text({key: type, type: 'code', children: type}),
                                                ...VARIANTS.map(([label, props]) =>
                                                    text({
                                                        key: `${type}-${label}`,
                                                        type,
                                                        ...props,
                                                        children:
                                                            type === 'code' ? 'T-40213' : 'Settled'
                                                    })
                                                )
                                            ])
                                        ]
                                    })
                                })
                            })
                        ]
                    }),
                    demoSection({
                        title: 'Headings',
                        note: 'Each level, with the vars it reads.',
                        children: demoFrame({
                            info: 'All levels share --xh-heading-font-family, -text-color, -line-height and -margin.',
                            children: div({
                                className: 'tb-text-panel__types',
                                children: LEVELS.flatMap(level => [
                                    text({
                                        key: `${level}-name`,
                                        type: 'code',
                                        children: `h${level}`
                                    }),
                                    div({
                                        key: `${level}-sample`,
                                        children: heading({level, children: 'Global Equities'})
                                    }),
                                    text({
                                        key: `${level}-vars`,
                                        type: 'caption',
                                        children: `--xh-heading-${level}-*`
                                    })
                                ])
                            })
                        })
                    }),
                    demoSection({
                        title: 'Truncation',
                        note: 'The same description, 220px wide.',
                        children: demoGrid({
                            children: TRUNCATIONS.map(([label, info, props]) =>
                                demoFrame({
                                    key: label,
                                    label,
                                    info,
                                    children: text({
                                        type: 'description',
                                        ...props,
                                        width: 220,
                                        children: LONG
                                    })
                                })
                            )
                        })
                    }),
                    div({
                        className: 'tb-text-panel__row',
                        children: [
                            demoSection({
                                title: 'In a Toolbar',
                                note: "A day's P&L in the semantic colors. Refresh to flip its sign.",
                                children: [
                                    demoToolbar({compact: true, children: toolbarItems(model)}),
                                    demoToolbar({children: toolbarItems(model)})
                                ]
                            }),
                            demoSection({
                                title: 'In a Form',
                                note: 'Labels and messages read the label and description types.',
                                children: [fieldForm(), fieldText()]
                            })
                        ]
                    }),
                    demoSection({
                        title: 'In a Grid',
                        note: 'Type classes as a cellClass, and a caption in a renderer.',
                        children: demoFrame({
                            label: 'Trades',
                            info: "cellClass: 'xh-text--code', 'xh-intent-warning-text-color'",
                            children: div({
                                className: 'tb-text-panel__grid',
                                children: grid({model: model.gridModel})
                            })
                        })
                    }),
                    demoSection({
                        title: 'Components or Classes',
                        note: 'One card, written both ways. Each frame shows the file that renders it.',
                        children: demoGrid({
                            columns: 2,
                            children: [
                                sourceFrame({
                                    label: 'Components',
                                    card: cardWithComponents(),
                                    source: componentsSource
                                }),
                                sourceFrame({
                                    label: 'Tags and classes',
                                    card: cardWithClasses(),
                                    source: classesSource
                                })
                            ]
                        })
                    })
                ]
            })
        });
    }
});

function toolbarItems(model: TextPanelModel) {
    const {pnl} = model;
    return [
        text({type: 'label', children: 'Global Equities'}),
        text({type: 'caption', children: '12 positions'}),
        filler(),
        text({type: 'caption', children: 'Day P&L'}),
        text({
            color: pnl >= 0 ? 'positive' : 'negative',
            children: fmtNumber(pnl, {precision: 0, withPlusSign: true})
        }),
        button({icon: Icon.refresh(), minimal: true, onClick: () => (model.pnl = -pnl)})
    ];
}

const fieldForm = hoistCmp.factory<TextPanelModel>({
    displayName: 'FieldForm',
    render({model}) {
        return demoFrame({
            label: 'FormField',
            info: 'label and info',
            children: form({
                model: model.formModel,
                children: formField({
                    field: 'trader',
                    info: 'The trader who owns the book.',
                    children: textInput()
                })
            })
        });
    }
});

const fieldText = hoistCmp.factory({
    displayName: 'FieldText',
    render() {
        return demoFrame({
            label: 'text',
            info: "type: 'label' and type: 'description'",
            children: vbox({
                className: 'tb-text-panel__field',
                children: [
                    text({type: 'label', children: 'Trader'}),
                    text({type: 'description', children: 'The trader who owns the book.'})
                ]
            })
        });
    }
});

function sourceFrame({label, card, source}: {label: string; card: ReactNode; source: string}) {
    return demoFrame({
        label,
        info: `${source.trim().split('\n').length} lines`,
        children: [card, pre({className: 'tb-text-panel__source xh-text--code', children: source})]
    });
}

class TextPanelModel extends HoistModel {
    @bindable accessor component: 'text' | 'heading' = 'text';
    @bindable accessor type: TextType = 'description';
    @bindable accessor level: HeadingProps['level'] = 3;
    @bindable accessor intent: Intent = null;
    @bindable accessor color: ColorName = null;
    @bindable accessor muted: boolean = null;
    @bindable accessor caps = false;
    @bindable accessor truncate = false;
    @bindable accessor lineClamp: number = 2;
    @bindable accessor sample = SAMPLE;
    @bindable accessor pnl = 184250;

    @managed formModel = new FormModel({
        fields: [{name: 'trader', initialValue: 'Jo Park'}]
    });

    @managed gridModel = new GridModel({
        store: {idSpec: 'trade'},
        columns: [
            {field: 'trade', width: 100, cellClass: 'xh-text--code'},
            {
                field: 'counterparty',
                width: 180,
                renderer: (v, {record}) =>
                    hbox({
                        gap: 8,
                        alignItems: 'baseline',
                        children: [span(v), text({type: 'caption', children: record.data.desk})]
                    })
            },
            {
                field: 'status',
                width: 100,
                cellClass: v => (v === 'Pending' ? 'xh-intent-warning-text-color' : null)
            },
            {field: {name: 'qty', type: 'number'}, headerName: 'Qty', width: 90, align: 'right'}
        ]
    });

    constructor() {
        super();
        this.gridModel.loadData([
            {
                trade: 'T-40213',
                counterparty: 'Northwind',
                desk: 'Equities',
                status: 'Settled',
                qty: 25000
            },
            {
                trade: 'T-40214',
                counterparty: 'Contoso',
                desk: 'Rates',
                status: 'Pending',
                qty: -3195
            },
            {trade: 'T-40217', counterparty: 'Fabrikam', desk: 'FX', status: 'Settled', qty: 12500},
            {trade: 'T-40218', counterparty: 'Litware', desk: 'Credit', status: 'Pending', qty: 880}
        ]);
    }

    get isHeading(): boolean {
        return this.component === 'heading';
    }

    /** Props for the Playground snippet. Options at their default resolve to undefined. */
    get snippet() {
        const {intent, color, muted, caps, truncate, lineClamp, sample} = this;
        return {
            intent: intent ?? undefined,
            color: color ?? undefined,
            muted: muted ?? undefined,
            caps: caps || undefined,
            truncate: truncate || undefined,
            lineClamp: lineClamp ?? undefined,
            children: sample
        };
    }

    /** The Playground instance as a plain tag with the type and color classes. */
    get classSnippet(): string {
        const {isHeading, level, type, intent, color, caps, truncate, lineClamp, sample} = this,
            colorName = color ?? intent,
            mutedByType = !isHeading && includes(['description', 'caption'], type),
            muted = this.muted ?? mutedByType,
            tag = isHeading ? `h${level}` : 'span',
            style: string[] = [];

        let colorClass: string = null;
        if (colorName) {
            const group = Colors.list({names: [colorName]})[0]?.group,
                member = muted ? 'muted-text-color' : 'text-color';
            if (group === 'intent') {
                colorClass = `xh-intent-${colorName}-${member}`;
            } else if (group === 'semantic' || group === 'palette') {
                colorClass = `xh-${colorName}-${member}`;
            } else {
                style.push(
                    `color: '${Colors.resolve(colorName, muted ? 'mutedTextColor' : 'textColor')}'`
                );
            }
        } else if (muted !== mutedByType) {
            colorClass = muted ? 'xh-text-color-muted' : 'xh-text-color';
        }

        const classes = compact([
            isHeading ? 'xh-heading' : type ? `xh-text--${type}` : null,
            colorClass,
            caps && 'xh-caps',
            truncate && !lineClamp && 'xh-text--truncate',
            lineClamp && 'xh-text--clamp'
        ]);
        if (lineClamp) style.push(`'--xh-text-lines': ${lineClamp}`);
        if (!classes.length && !style.length) return `${tag}(${quoteLiteral(sample)})`;
        return fmtDemoConfig<HTMLAttributes<HTMLElement>>(tag, {
            className: classes.length ? classes.join(' ') : undefined,
            style: style.length ? raw(`{${style.join(', ')}}`) : undefined,
            children: sample
        });
    }
}
