import {div, h3, h4, span} from '@xh/hoist/cmp/layout';
import {Colors, hoistCmp} from '@xh/hoist/core';
import type {CSSProperties} from 'react';

export const cardWithClasses = hoistCmp.factory({
    displayName: 'CardWithClasses',
    render() {
        return div({
            className: 'tb-text-card',
            children: [
                h4({
                    className: 'xh-text--heading xh-caps xh-text-color-muted',
                    children: 'Equities'
                }),
                h3({className: 'xh-text--heading', children: 'AAPL'}),
                span({className: 'xh-text--caption', children: 'Updated 2 minutes ago'}),
                span({
                    className: 'xh-text--description xh-text--clamp',
                    style: {'--xh-text-lines': 3} as CSSProperties,
                    children:
                        'Core holding in the growth book, sized to two percent of NAV. Trimmed after the last earnings print and rebuilt on the pullback. Review at the next rebalance.'
                }),
                div({
                    className: 'tb-text-card__values',
                    children: [
                        span({className: 'xh-text--label', children: 'Position'}),
                        span('25,000'),
                        span({className: 'xh-text--label', children: 'Day P&L'}),
                        span({className: 'xh-positive-text-color', children: '+184,250'})
                    ]
                }),
                span({
                    className: 'xh-text--caption',
                    style: {color: Colors.resolve('client', 'mutedTextColor')},
                    children: 'Client: Northwind'
                }),
                span({
                    className: 'xh-text--caption xh-intent-warning-muted-text-color',
                    children: 'Price delayed 15 minutes'
                })
            ]
        });
    }
});
