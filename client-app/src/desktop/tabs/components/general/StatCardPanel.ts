import {div, filler, span} from '@xh/hoist/cmp/layout';
import {sparkline} from '@xh/hoist/cmp/sparkline';
import type {StatCardProps} from '@xh/hoist/cmp/statcard';
import {statCard, statCardStrip} from '@xh/hoist/cmp/statcard';
import type {ColorName, Intent} from '@xh/hoist/core';
import {creates, hoistCmp, HoistModel, XH} from '@xh/hoist/core';
import {button} from '@xh/hoist/cmp/button';
import {colorInput, iconPicker, intentInput} from '@xh/hoist/desktop/cmp/input';
import {panel} from '@xh/hoist/desktop/cmp/panel';
import {toolbarSep} from '@xh/hoist/desktop/cmp/toolbar';
import {select, textInput} from '@xh/hoist/cmp/input';
import type {NumberFormatOptions} from '@xh/hoist/format';
import {fmtMillions, fmtNumber, fmtPercent} from '@xh/hoist/format';
import {Icon} from '@xh/hoist/icon';
import {bindable} from '@xh/hoist/mobx';
import {first, last} from 'lodash';
import {
    demoAppBar,
    demoFrame,
    demoPanel,
    demoPlayground,
    demoSection,
    demoToolbar,
    fmtDemoConfig,
    raw
} from '../../../common/Demo';
import {wrapper, wrapperOption, wrapperOptionGroup} from '../../../common/Wrapper';
import './StatCardPanel.scss';

/**
 * The StatCard props the rail drives, as the plain values its inputs produce. Named so the
 * instance and the snippet share one type.
 */
interface PlaygroundCardProps {
    title: string;
    value: string;
    subValue?: string;
    detail?: string;
    infoTooltip?: string;
    intent?: Intent;
    accent?: ColorName;
    size?: StatCardProps['size'];
    titleSide?: StatCardProps['titleSide'];
}

/**
 * A sales summary as an app would build it - each value and change formatted and colored by the
 * caller. Returns is a metric where down is good, so its change inverts the `colorSpec`.
 */
const SALES_CARDS: StatCardProps[] = [
    {
        title: 'Net Revenue',
        value: fmtMillions(2483960, {precision: 2, label: true}),
        subValue: fmtChange(0.042),
        detail: 'vs. last month, 42 locations'
    },
    {
        title: 'Orders',
        value: fmtNumber(18375, {precision: 0}),
        subValue: fmtChange(0.018),
        detail: 'From 9,204 customers'
    },
    {
        title: 'Avg Order Value',
        value: fmtNumber(135, {precision: 0}),
        subValue: fmtChange(0.055),
        detail: 'Up from 128 last month'
    },
    {
        title: 'Returns',
        value: fmtNumber(87412, {precision: 0}),
        subValue: fmtChange(0.093, true),
        detail: 'Highest in Outerwear'
    },
    {
        title: 'On-Time Shipping',
        value: fmtPercent(0.964, {precision: 1}),
        infoTooltip: 'Share of orders shipped within two business days of purchase.',
        detail: '661 late, 12 still pending'
    }
];

/** Trailing returns for a fund, shown in a panel header over a chart of its value. */
const FUND_RETURNS: Array<[string, number]> = [
        ['5Y', 1.4151],
        ['4Y', 1.4498],
        ['3Y', 0.9061],
        ['2Y', 0.4788],
        ['1Y', 0.3301],
        ['YTD', 0.2417]
    ],
    FUND_VALUE = [
        100, 97, 104, 112, 108, 121, 117, 129, 138, 131, 146, 158, 151, 167, 179, 172, 194, 211,
        205, 226, 241
    ];

/** Series for the sparklines in the "With a Sparkline" section. */
const WEEKLY_REVENUE = [
        2110450, 2154200, 2098730, 2187610, 2243980, 2219340, 2301870, 2289500, 2356120, 2398740,
        2384330, 2483960
    ],
    HOURLY_ORDERS = [84, 132, 171, 158, 196, 224, 203, 241, 236, 268],
    DAILY_PNL = [12, 18, -6, 9, -14, -3, 21, 7, -9, 15, 4, -11];

export const statCardPanel = hoistCmp.factory({
    displayName: 'StatCardPanel',
    model: creates(() => StatCardPanelModel),

    render({model}) {
        const {cardProps, infoIcon} = model;
        return wrapper({
            title: 'StatCard',
            icon: Icon.chartLine(),
            description: [
                'A `StatCard` calls out a key figure: a caption over a prominent value, with an',
                'optional sub-value, info tooltip and sub-line. A `StatCardStrip` lays several',
                'out in a row of equal-width cards, wrapping them onto new rows when space is short.',
                'In a toolbar or panel header, a card drops its border and sits on the bar.',
                '',
                'The card is presentation-only. The caller formats the value and any change, and',
                'colors them with `fmtNumber` - the card never colors a value based on its sign.',
                'The value is never truncated. Other lines truncate when space is short and show',
                'their full text in a tooltip.'
            ],
            links: [
                {
                    url: '$TB/client-app/src/desktop/tabs/components/general/StatCardPanel.ts',
                    notes: 'This example.'
                },
                {url: '$HR/cmp/statcard/StatCard.ts', notes: 'Hoist components.'},
                {url: '$HR/cmp/statcard/StatCard.scss', notes: 'Styles and CSS variables.'}
            ],
            options: [
                wrapperOptionGroup({
                    label: 'Playground',
                    icon: Icon.experiment(),
                    intent: 'primary',
                    children: [
                        textOption('Title', 'title'),
                        textOption('Value', 'value'),
                        textOption('Sub-value', 'subValue'),
                        textOption('Detail', 'detail'),
                        textOption('Info tooltip', 'infoTooltip'),
                        wrapperOption({
                            label: 'Info icon',
                            propName: 'StatCardProps.infoIcon',
                            control: iconPicker({
                                bind: 'infoIcon',
                                valueField: 'name',
                                width: 120
                            })
                        }),
                        wrapperOption({
                            label: 'Intent',
                            propName: 'StatCardProps.intent',
                            control: intentInput({bind: 'intent', enableClear: true})
                        }),
                        wrapperOption({
                            label: 'Size',
                            propName: 'StatCardProps.size',
                            control: select({
                                bind: 'size',
                                enableFilter: false,
                                enableClear: true,
                                width: 120,
                                options: ['compact', 'standard', 'large']
                            })
                        }),
                        wrapperOption({
                            label: 'Title side',
                            propName: 'StatCardProps.titleSide',
                            control: select({
                                bind: 'titleSide',
                                enableFilter: false,
                                enableClear: true,
                                width: 120,
                                options: ['top', 'left']
                            })
                        }),
                        wrapperOption({
                            label: 'Accent',
                            propName: 'StatCardProps.accent',
                            control: colorInput({bind: 'accent', enableClear: true, width: 160})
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
                            instanceWidth: 280,
                            showValue: false,
                            caption: 'Clear a field to omit that line.',
                            config: fmtDemoConfig<StatCardProps>('statCard', {
                                ...cardProps,
                                infoIcon: infoIcon ? raw(`Icon.${infoIcon}()`) : undefined
                            }),
                            children: statCard({
                                ...cardProps,
                                infoIcon: infoIcon ? Icon.get(infoIcon) : undefined
                            })
                        })
                    }),
                    demoSection({
                        title: 'In a Strip',
                        note: 'Each card takes an equal share of the row.',
                        children: salesStrip()
                    }),
                    demoSection({
                        title: 'Wrapping',
                        note: 'At 560px, cards wrap into an even grid - no value is cut short.',
                        children: div({style: {width: 560}, children: salesStrip()})
                    }),
                    demoSection({
                        title: 'Large',
                        note: "size: 'large' for headline figures.",
                        children: statCardStrip(
                            statCard({
                                title: 'Net Revenue · This Quarter',
                                value: fmtMillions(7418250, {precision: 2, label: true}),
                                subValue: fmtChange(0.061),
                                detail: 'vs. last quarter, 42 locations',
                                size: 'large'
                            }),
                            statCard({
                                title: 'Orders · This Quarter',
                                value: fmtNumber(54920, {precision: 0}),
                                subValue: fmtChange(0.034),
                                detail: 'From 21,870 customers',
                                size: 'large'
                            })
                        )
                    }),
                    demoSection({
                        title: 'Compact',
                        note: "size: 'compact' for dense layouts. titleSide: 'left' saves a line.",
                        children: [
                            statCardStrip({
                                children: SALES_CARDS.map(it => statCard({...it, size: 'compact'}))
                            }),
                            statCardStrip({
                                marginTop: 10,
                                children: SALES_CARDS.slice(0, 4).map(({title, value, subValue}) =>
                                    statCard({
                                        title,
                                        value,
                                        subValue,
                                        size: 'compact',
                                        titleSide: 'left'
                                    })
                                )
                            })
                        ]
                    }),
                    demoSection({
                        title: 'In a Toolbar',
                        note: 'Cards sit on the bar in its colors. A compact bar puts the title on the left.',
                        children: [
                            demoToolbar({children: positionsToolbarItems()}),
                            demoToolbar({compact: true, children: positionsToolbarItems()})
                        ]
                    }),
                    demoSection({
                        title: 'In an App Bar',
                        note: 'Cards take the same layout as in a standard toolbar.',
                        children: demoAppBar({children: positionCards()})
                    }),
                    demoSection({
                        title: 'In a Panel Header',
                        note: '--xh-stat-card-text-align centers each period over its return.',
                        children: [fundPanel(false), fundPanel(true)]
                    }),
                    demoSection({
                        title: 'Sub-value and Units',
                        note: "subValue for a change, fmtNumber's label for a unit.",
                        children: statCardStrip(
                            statCard({
                                title: 'Operating Costs · This Quarter',
                                value: fmtNumber(1.12, {precision: 2, label: 'm EUR'}),
                                subValue: fmtChange(0.031, true),
                                detail: 'vs. last quarter'
                            }),
                            statCard({
                                title: 'Gross Margin · Year to Date',
                                value: fmtNumber(6.87, {precision: 2, label: 'm EUR'}),
                                subValue: fmtChange(0.012),
                                detail: 'vs. same period last year'
                            })
                        )
                    }),
                    demoSection({
                        title: 'With a Sparkline',
                        note: 'A Sparkline as the detail under a figure, or as the subValue beside it.',
                        children: statCardStrip(
                            statCard({
                                title: 'Net Revenue · 12 Weeks',
                                value: fmtMillions(last(WEEKLY_REVENUE), {
                                    precision: 2,
                                    label: true
                                }),
                                subValue: fmtChange(0.042),
                                detail: sparkline({
                                    data: WEEKLY_REVENUE,
                                    type: 'area',
                                    intent: 'primary',
                                    width: '100%',
                                    tooltip: data =>
                                        span(
                                            fmtMillions(first(data), {precision: 2, label: true}),
                                            ' to ',
                                            fmtMillions(last(data), {precision: 2, label: true})
                                        )
                                })
                            }),
                            statCard({
                                title: 'Orders · Today',
                                value: fmtNumber(last(HOURLY_ORDERS), {precision: 0}),
                                subValue: sparkline({
                                    data: HOURLY_ORDERS,
                                    colorBy: 'trend',
                                    markers: ['last']
                                }),
                                detail: 'By hour, since 08:00'
                            }),
                            statCard({
                                title: 'Daily P&L',
                                value: fmtNumber(last(DAILY_PNL), {
                                    precision: 0,
                                    label: 'k',
                                    colorSpec: true
                                }),
                                detail: sparkline({
                                    data: DAILY_PNL,
                                    type: 'bar',
                                    colorBy: 'sign',
                                    baseline: 0,
                                    width: '100%',
                                    height: 32
                                })
                            })
                        )
                    }),
                    demoSection({
                        title: 'Intent',
                        note: 'intent flags a status on the border, as with Card.',
                        children: statCardStrip(
                            statCard({title: 'Overdue Invoices', value: 37, intent: 'warning'}),
                            statCard({
                                title: 'VaR Limit Used',
                                value: fmtPercent(1.08, {precision: 0}),
                                intent: 'danger',
                                detail: 'Limit breached at 14:20'
                            }),
                            statCard({
                                title: 'Settled Today',
                                value: fmtNumber(1204, {precision: 0}),
                                intent: 'success',
                                detail: 'All trades matched'
                            })
                        )
                    }),
                    demoSection({
                        title: 'Accent',
                        note: 'accent marks a category. CSS variables move it to the left.',
                        children: [
                            regionStrip(),
                            div({
                                className: 'tb-stat-card-panel__left-accent',
                                style: {marginTop: 10},
                                children: regionStrip()
                            })
                        ]
                    }),
                    demoSection({
                        title: 'Clickable',
                        note: 'onClick drills into a figure, by mouse or keyboard.',
                        children: statCardStrip(
                            statCard({
                                title: 'Open Orders',
                                value: 412,
                                detail: 'Click for details',
                                onClick: () => XH.toast({message: 'Drill into open orders'})
                            }),
                            statCard({
                                title: 'Pending Approvals',
                                value: 9,
                                intent: 'warning',
                                detail: 'Click for details',
                                onClick: () => XH.toast({message: 'Drill into approvals'})
                            })
                        )
                    }),
                    demoSection({
                        title: 'Mixed Widths',
                        note: 'flex and width on a card weight or fix its share.',
                        children: statCardStrip(
                            statCard({
                                title: 'Portfolio Value',
                                value: fmtMillions(48250000, {precision: 2, label: true}),
                                flex: 2
                            }),
                            statCard({title: 'Positions', value: 312}),
                            statCard({title: 'Status', value: 'Live', flex: 'none', width: 110})
                        )
                    }),
                    demoSection({
                        title: 'Restyled with CSS Variables',
                        note: 'Tinted, borderless cards, set by CSS variables on a container.',
                        children: demoFrame({
                            className: 'tb-stat-card-panel__headline',
                            children: statCardStrip(
                                statCard({
                                    title: 'Warehouse Capacity',
                                    value: '82%',
                                    detail: '4,100 of 5,000 pallets'
                                }),
                                statCard({
                                    title: 'Open Tickets',
                                    value: 37,
                                    subValue: fmtNumber(5, {
                                        precision: 0,
                                        withSignGlyph: true,
                                        colorSpec: {pos: 'xh-neg-val', neg: 'xh-pos-val'}
                                    }),
                                    detail: 'Since Monday'
                                }),
                                statCard({
                                    title: 'Next Restock',
                                    value: '6 days',
                                    detail: 'Arrives 2026-11-12'
                                })
                            )
                        })
                    })
                ]
            })
        });
    }
});

/** A position summary as stat cards on a bar, with a clickable drill-down. */
function positionCards() {
    return [
        statCard({title: 'Positions', value: 312}),
        statCard({
            title: 'Gross Exposure',
            value: fmtMillions(48250000, {precision: 2, label: true})
        }),
        statCard({
            title: 'Net Exposure',
            value: fmtMillions(12400000, {precision: 2, label: true})
        }),
        statCard({
            title: 'Day P&L',
            value: fmtNumber(184.2, {precision: 1, label: 'k', colorSpec: true})
        }),
        toolbarSep(),
        statCard({
            title: 'Breaks',
            value: 3,
            infoTooltip: 'Trades not yet matched with the custodian. Click to review.',
            onClick: () => XH.toast({message: 'Drill into breaks'})
        })
    ];
}

function positionsToolbarItems() {
    return [...positionCards(), filler(), button({icon: Icon.refresh(), text: 'Refresh'})];
}

/** A panel with trailing returns in its header, centered over their values. */
function fundPanel(compactHeader: boolean) {
    return demoFrame({
        label: compactHeader ? 'Compact Header' : 'Standard Header',
        info: compactHeader ? 'compactHeader: true' : 'A compact card, its title over the value',
        children: panel({
            className: 'tb-stat-card-panel__centered',
            title: 'Global Equity Growth Fund',
            icon: Icon.chartLine(),
            compactHeader,
            headerItems: FUND_RETURNS.map(([title, v]) =>
                statCard({title, value: fmtPercent(v, {precision: 2})})
            ),
            height: 140,
            children: sparkline({
                data: FUND_VALUE,
                type: 'area',
                intent: 'primary',
                width: '100%',
                height: '100%'
            })
        })
    });
}

function salesStrip() {
    return statCardStrip({children: SALES_CARDS.map(it => statCard(it))});
}

function regionStrip() {
    return statCardStrip(
        statCard({
            title: 'North America',
            value: '$1.24m',
            detail: '18 stores',
            accent: 'blue'
        }),
        statCard({
            title: 'Europe',
            value: '$836.5k',
            detail: '15 stores',
            accent: 'orange'
        }),
        statCard({
            title: 'Asia Pacific',
            value: '$407.4k',
            detail: '9 stores',
            accent: 'purple'
        })
    );
}

function textOption(label: string, bind: keyof PlaygroundCardProps) {
    return wrapperOption({
        label,
        propName: `StatCardProps.${bind}`,
        control: textInput({bind, width: 160, commitOnChange: true})
    });
}

/** A change with an up/down glyph, colored by sign - or the reverse where a rise is bad. */
function fmtChange(v: number, riseIsBad: boolean = false) {
    const colorSpec: NumberFormatOptions['colorSpec'] = riseIsBad
        ? {pos: 'xh-neg-val', neg: 'xh-pos-val'}
        : true;
    return fmtPercent(v, {precision: 1, withSignGlyph: true, colorSpec});
}

class StatCardPanelModel extends HoistModel {
    @bindable accessor title = 'Net Revenue';
    @bindable accessor value = '€2.48m';
    @bindable accessor subValue = '+4.2%';
    @bindable accessor detail = 'vs. last month';
    @bindable accessor infoTooltip = 'Net of returns and discounts.';
    /** `Icon` name for `infoIcon`, held apart from `cardProps` as the card and snippet render it differently. */
    @bindable accessor infoIcon: string = null;
    @bindable accessor intent: Intent = null;
    @bindable accessor accent: ColorName = null;
    @bindable accessor size: StatCardProps['size'] = null;
    @bindable accessor titleSide: StatCardProps['titleSide'] = null;

    /**
     * Props for the Playground card. Emptied fields resolve to undefined, so the snippet omits
     * them and the card omits their lines. The snippet reads this same getter, so the code shown
     * cannot drift from the instance beside it.
     */
    get cardProps(): PlaygroundCardProps {
        const {title, value, subValue, detail, infoTooltip, intent, accent, size, titleSide} = this;
        return {
            title,
            value,
            subValue: subValue || undefined,
            detail: detail || undefined,
            infoTooltip: infoTooltip || undefined,
            intent: intent || undefined,
            accent: accent || undefined,
            size: size || undefined,
            titleSide: titleSide || undefined
        };
    }
}
