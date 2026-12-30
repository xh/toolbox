import {chatUiFrame, chatUiSkeleton} from '@xh/hoist-chat-kit/desktop/cmp/genui';
import type {ChatUiComponentSpec} from '@xh/hoist-chat-kit/genui';
import {div, span} from '@xh/hoist/cmp/layout';
import type {HoistProps} from '@xh/hoist/core';
import {hoistCmp} from '@xh/hoist/core';
import {button} from '@xh/hoist/cmp/button';
import {buttonGroupInput} from '@xh/hoist/desktop/cmp/input';
import {fmtNumber, fmtPercent} from '@xh/hoist/format';
import {Icon} from '@xh/hoist/icon';
import {countBy, sortBy, sumBy} from 'lodash';
import './LiquidityLadder.scss';

/**
 * A catalog component of the app's own: how many days each position takes to sell, if the desk
 * trades a share of its average daily volume. The model writes the positions. The user switches
 * the participation rate on the card, and the ladder sorts and colors itself again.
 *
 * It shows the parts of a `ChatUiComponentSpec` an app writes: a tight schema, a `validate` for
 * what the schema cannot say, a `render` that copes with partial props, a `stateProps` entry for
 * the value the user changes, and a `result` that tells the model what the user sees.
 */
export interface LiquidityLadderProps {
    title?: string;
    /** Share of each name's average daily volume the desk trades, as a fraction. */
    participation?: number;
    /** Days the book should be able to exit within. */
    horizonDays?: number;
    positions: LiquidityPosition[];
}

export interface LiquidityPosition {
    symbol: string;
    marketValue: number;
    shares: number;
    /** Average daily volume, in shares. */
    adv: number;
}

export const PARTICIPATION_RATES = [0.1, 0.2, 0.3];

export const liquidityLadderSpec: ChatUiComponentSpec<LiquidityLadderProps> = {
    name: 'liquidityLadder',
    // Snake case, like the kit's own tools.
    toolName: 'show_liquidity_ladder',
    description:
        'How many days each position takes to sell at a share of its average daily volume, ' +
        'against a liquidity horizon. Use it when the user asks how liquid the book is, or how ' +
        'fast it could be cut. The user can change the participation rate on the card.',
    props: {
        type: 'object',
        required: ['positions'],
        additionalProperties: false,
        properties: {
            title: {type: 'string', maxLength: 80},
            participation: {
                type: 'number',
                enum: PARTICIPATION_RATES,
                description: 'Share of average daily volume to trade, as a fraction. Default 0.2.'
            },
            horizonDays: {
                type: 'integer',
                minimum: 1,
                maximum: 30,
                description: 'Days the book should be able to exit within. Default 5.'
            },
            positions: {
                type: 'array',
                minItems: 1,
                maxItems: 40,
                items: {
                    type: 'object',
                    required: ['symbol', 'marketValue', 'shares', 'adv'],
                    additionalProperties: false,
                    properties: {
                        symbol: {type: 'string', pattern: '^[A-Z.]{1,8}$', maxLength: 8},
                        marketValue: {type: 'number', minimum: 0, description: 'In dollars.'},
                        shares: {type: 'number', minimum: 0, description: 'Shares held.'},
                        adv: {
                            type: 'number',
                            minimum: 1,
                            description: 'Average daily volume, in shares.'
                        }
                    }
                }
            }
        }
    },
    validate: ({positions}) => {
        const counts = countBy(positions, 'symbol');
        return Object.keys(counts)
            .filter(it => counts[it] > 1)
            .map(it => `positions: ${it} is listed more than once`);
    },
    // The user's pick lives in the catalog for as long as the card shows.
    stateProps: ['participation'],
    render: (props, {isPartial, setProp}) =>
        liquidityLadderView({
            ...props,
            // The last position may still be streaming, with values missing.
            positions: isPartial ? (props.positions ?? []).slice(0, -1) : props.positions,
            isPartial,
            onParticipationChange: value => setProp('participation', value)
        }),
    result: props => {
        const {rows, rate, horizon} = getLiquidity(props),
            slow = rows.filter(it => it.days > horizon).length;
        return `Showed ${rows.length} positions at ${fmtPct(rate)} of volume. ${slow} take longer than ${horizon} days to sell.`;
    },
    example: {
        participation: 0.2,
        horizonDays: 5,
        positions: [{symbol: 'ALRM', marketValue: 10440000, shares: 180000, adv: 420000}]
    }
};

export interface LiquidityRow extends LiquidityPosition {
    /** Days to sell the whole position at the rate. */
    days: number;
    /** Share of the book. */
    weight: number;
}

/**
 * The ladder for a set of props, slowest position first. Each position sells in parallel, at the
 * rate of its own volume, so the share of the book sold by day N counts part of each slow name.
 * A rate cut short while it streams, such as the 0 of 0.2, shows the default until it completes.
 */
export function getLiquidity({positions, participation, horizonDays}: LiquidityLadderProps) {
    const rate = PARTICIPATION_RATES.includes(participation) ? participation : 0.2,
        horizon = horizonDays ?? 5,
        nav = sumBy(positions, 'marketValue'),
        rows: LiquidityRow[] = sortBy(
            positions.map(it => ({
                ...it,
                days: it.shares / (it.adv * rate),
                weight: it.marketValue / nav
            })),
            it => -it.days
        ),
        soldBy = (day: number) => sumBy(rows, it => it.weight * Math.min(1, day / it.days));
    return {rows, rate, horizon, inOneDay: soldBy(1), inHorizon: soldBy(horizon)};
}

//------------------
// Implementation
//------------------
interface LiquidityLadderViewProps extends HoistProps, LiquidityLadderProps {
    isPartial: boolean;
    onParticipationChange: (value: number) => void;
}

const liquidityLadderView = hoistCmp.factory<LiquidityLadderViewProps>({
    displayName: 'LiquidityLadder',
    model: false,
    className: 'tb-liquidity',

    render({className, title, isPartial, onParticipationChange, ...props}) {
        if (!props.positions?.length) return chatUiSkeleton(180);

        const {rows, rate, horizon, inOneDay, inHorizon} = getLiquidity(props),
            slow = rows.filter(it => it.days > horizon),
            // The horizon sits at the middle of the track. Slower names run off its end.
            scale = horizon * 2;

        return chatUiFrame({
            className,
            title: title ?? 'Liquidity ladder',
            icon: Icon.clock(),
            meta: `${rows.length} positions`,
            children: [
                div({
                    className: 'tb-liquidity__summary',
                    children: [
                        span(
                            `${fmtPct(inOneDay)} of the book sells in a day, and `,
                            `${fmtPct(inHorizon)} within ${horizon} days. `,
                            slow.length
                                ? `${slow.length} ${slow.length === 1 ? 'name takes' : 'names take'} longer.`
                                : 'Every name clears in time.'
                        ),
                        buttonGroupInput({
                            value: rate,
                            disabled: isPartial,
                            outlined: true,
                            onChange: onParticipationChange,
                            children: PARTICIPATION_RATES.map(it =>
                                button({text: `${fmtPct(it)} of ADV`, value: it})
                            )
                        })
                    ]
                }),
                div({
                    className: 'tb-liquidity__rows',
                    children: [
                        div({
                            className: 'tb-liquidity__row tb-liquidity__row--header',
                            children: [
                                span('Symbol'),
                                span(`Days to sell - ${horizon}-day horizon marked`),
                                span('Days'),
                                span('Weight')
                            ]
                        }),
                        ...rows.map(row =>
                            div({
                                key: row.symbol,
                                className: 'tb-liquidity__row',
                                children: [
                                    span({className: 'tb-liquidity__symbol', children: row.symbol}),
                                    ladderBar(row, horizon, scale),
                                    span(fmtNumber(row.days, {precision: 1, asHtml: false})),
                                    span(fmtPct(row.weight))
                                ]
                            })
                        )
                    ]
                })
            ]
        });
    }
});

function ladderBar(row: LiquidityRow, horizon: number, scale: number) {
    const bucket = row.days <= 1 ? 'day' : row.days <= horizon ? 'horizon' : 'over';
    return div({
        className: 'tb-liquidity__track',
        children: [
            div({
                className: `tb-liquidity__bar tb-liquidity__bar--${bucket}`,
                style: {width: `${Math.min(1, row.days / scale) * 100}%`}
            }),
            div({className: 'tb-liquidity__horizon', style: {left: '50%'}})
        ]
    });
}

function fmtPct(value: number): string {
    return fmtPercent(value, {precision: 0, asHtml: false}) as string;
}
