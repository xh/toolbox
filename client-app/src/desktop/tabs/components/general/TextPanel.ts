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
import {colorInput, intentInput, segmentedControl} from '@xh/hoist/desktop/cmp/input';
import {Icon} from '@xh/hoist/icon';
import {bindable} from '@xh/hoist/mobx';
import {compact, includes, isNumber} from 'lodash';
import type {ReactNode} from 'react';
import {
    demoFrame,
    demoGrid,
    demoPanel,
    demoPlayground,
    demoSection,
    demoToolbar,
    fmtDemoConfig,
    raw
} from '../../../common/Demo';
import {wrapper, wrapperOption, wrapperOptionGroup} from '../../../common/Wrapper';
import {cardWithClasses} from './text/CardWithClasses';
import classesSource from './text/CardWithClasses.ts?raw';
import {cardWithComponents} from './text/CardWithComponents';
import componentsSource from './text/CardWithComponents.ts?raw';
import './TextPanel.scss';

type Muted = 'default' | 'true' | 'false';

interface TagProps {
    className?: string;
    style?: unknown;
    children?: unknown;
}
type Truncate = 'none' | 'one' | 'two';

const TYPES: TextType[] = ['label', 'description', 'caption', 'code'],
    BOOK = 'Positions as of the close of business, with P&L by sector and the largest movers.',
    LONG =
        'Net exposure by sector and region, as of the close of business. Includes pending trades and excludes positions held for settlement.',
    TYPE_ROWS: Array<[string, () => any, string]> = [
        ['heading', () => heading({children: 'Global Equities'}), '--xh-text-heading-*'],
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
    TRUNCATIONS: Array<[string, string, TextProps['truncate']]> = [
        ['No truncation', 'Wraps to fit', null],
        ['truncate: true', 'One line, with an ellipsis', true],
        ['truncate: 2', 'Clamped to two lines', 2]
    ];

export const textPanel = hoistCmp.factory({
    displayName: 'TextPanel',
    model: creates(() => TextPanelModel),

    render({model}) {
        return wrapper({
            title: 'Text',
            icon: Icon.fileText(),
            description: [
                '`text` and `heading` render text of a named type: a label, a description, a',
                'caption, code, or a heading. The app names what the text is, and Hoist sets its',
                'font, size, weight, line height and color from the `--xh-text-{type}-*` vars.',
                '',
                '`intent`, `color`, `muted`, `caps` and `truncate` combine on any type. Hoist',
                'components that show the same text read the same vars - `FormField` labels read',
                'the label type.'
            ],
            links: [
                {
                    url: '$TB/client-app/src/desktop/tabs/components/general/TextPanel.ts',
                    notes: 'This example.'
                },
                {url: '$HR/cmp/text/README.md', text: 'Text docs'},
                {url: '$HR/cmp/text/Text.ts', notes: 'Hoist components.'},
                {url: '$HR/styles/XH.scss', notes: 'The .xh-text--* classes.'},
                {url: '$HR/styles/vars.scss', notes: 'CSS variables, beside --xh-caps-*.'}
            ],
            options: [
                wrapperOptionGroup({
                    label: 'Playground',
                    info: 'Drives the Playground text.',
                    icon: Icon.experiment(),
                    intent: 'primary',
                    children: [
                        wrapperOption({
                            label: 'Heading',
                            info: 'heading() in place of text()',
                            control: switchInput({bind: 'isHeading'})
                        }),
                        wrapperOption({
                            label: 'Type',
                            propName: 'TextProps.type',
                            control: segmentedControl({
                                bind: 'type',
                                fill: false,
                                compact: true,
                                disabled: model.isHeading,
                                options: [{value: null, label: 'none'}, ...TYPES]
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
                                compact: true,
                                options: ['default', 'true', 'false']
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
                            control: segmentedControl({
                                bind: 'truncate',
                                fill: false,
                                compact: true,
                                options: [
                                    {value: 'none', label: 'none'},
                                    {value: 'one', label: 'true'},
                                    {value: 'two', label: '2'}
                                ]
                            })
                        }),
                        wrapperOption({
                            label: 'Text',
                            propName: 'TextProps.children',
                            alignTop: true,
                            control: textArea({
                                bind: 'text',
                                width: 160,
                                height: 90,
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
                            altConfig: model.classSnippet,
                            altConfigLabel: 'With tags and classes',
                            caption: 'The instance column is 340px wide, to show truncation.',
                            config: model.isHeading
                                ? fmtDemoConfig<HeadingProps>('heading', model.snippet)
                                : fmtDemoConfig<TextProps>('text', {
                                      type: model.type ?? undefined,
                                      ...model.snippet
                                  }),
                            children: model.isHeading
                                ? heading(model.props)
                                : text({type: model.type, ...model.props})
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
                        title: 'Truncation',
                        note: 'The same description, 220px wide.',
                        children: demoGrid({
                            children: TRUNCATIONS.map(([label, info, truncate]) =>
                                demoFrame({
                                    key: label,
                                    label,
                                    info,
                                    children: text({
                                        type: 'description',
                                        truncate,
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

/** A book's name, count and day's P&L, in toolbar text. */
function toolbarItems(model: TextPanelModel) {
    const {pnl} = model;
    return [
        text({type: 'label', children: 'Global Equities'}),
        text({type: 'caption', children: '12 positions'}),
        filler(),
        text({type: 'caption', children: 'Day P&L'}),
        text({
            color: pnl >= 0 ? 'positive' : 'negative',
            children: `${pnl >= 0 ? '+' : ''}${pnl.toLocaleString()}`
        }),
        button({icon: Icon.refresh(), minimal: true, onClick: () => (model.pnl = -pnl)})
    ];
}

const fieldForm = hoistCmp.factory<TextPanelModel>({
    displayName: 'TextFieldForm',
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
    displayName: 'TextFieldText',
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

/** A card above the source file that renders it. */
function sourceFrame({label, card, source}: {label: string; card: ReactNode; source: string}) {
    return demoFrame({
        label,
        info: `${source.trim().split('\n').length} lines`,
        children: [card, pre({className: 'tb-text-panel__source xh-text--code', children: source})]
    });
}

class TextPanelModel extends HoistModel {
    @bindable accessor isHeading = false;
    @bindable accessor type: TextType = 'description';
    @bindable accessor intent: Intent = null;
    @bindable accessor color: ColorName = null;
    @bindable accessor muted: Muted = 'default';
    @bindable accessor caps = false;
    @bindable accessor truncate: Truncate = 'two';
    @bindable accessor text = BOOK;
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

    private get mutedValue(): boolean {
        return this.muted === 'default' ? undefined : this.muted === 'true';
    }

    private get truncateValue(): boolean | number {
        return {none: undefined, one: true, two: 2}[this.truncate];
    }

    /** Props for the Playground snippet. Options at their default resolve to undefined. */
    get snippet() {
        const {intent, color, caps, text} = this;
        return {
            intent: intent ?? undefined,
            color: color ?? undefined,
            muted: this.mutedValue,
            caps: caps || undefined,
            truncate: this.truncateValue,
            children: text
        };
    }

    /** The Playground instance as a plain tag with the type and color classes. */
    get classSnippet(): string {
        const {isHeading, type, intent, color, caps, text} = this,
            colorName = color ?? intent,
            mutedByType = !isHeading && includes(['description', 'caption'], type),
            muted = this.mutedValue ?? mutedByType,
            truncate = this.truncateValue,
            tag = isHeading ? 'h3' : 'span',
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
        if (isNumber(truncate) && truncate !== 2) style.push(`'--xh-text-lines': ${truncate}`);

        const classes = compact([
            isHeading ? 'xh-text--heading' : type ? `xh-text--${type}` : null,
            colorClass,
            caps && 'xh-caps',
            truncate === true && 'xh-text--truncate',
            isNumber(truncate) && 'xh-text--clamp'
        ]);
        return fmtDemoConfig<TagProps>(tag, {
            className: classes.length ? classes.join(' ') : undefined,
            style: style.length ? raw(`{${style.join(', ')}}`) : undefined,
            children: text
        });
    }

    /** Props for the Playground instance. */
    get props(): TextProps {
        const {intent, color, caps, text} = this;
        return {
            intent,
            color,
            muted: this.mutedValue,
            caps,
            truncate: this.truncateValue,
            children: text
        };
    }
}
