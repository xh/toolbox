import {div, span} from '@xh/hoist/cmp/layout';
import {heading, text} from '@xh/hoist/cmp/text';
import {hoistCmp} from '@xh/hoist/core';

export const cardWithComponents = hoistCmp.factory({
    displayName: 'CardWithComponents',
    render() {
        return div({
            className: 'tb-text-card',
            children: [
                heading({level: 4, caps: true, muted: true, children: 'Equities'}),
                heading({children: 'AAPL'}),
                text({type: 'caption', children: 'Updated 2 minutes ago'}),
                text({
                    type: 'description',
                    lineClamp: 3,
                    children:
                        'Core holding in the growth book, sized to two percent of NAV. Trimmed after the last earnings print and rebuilt on the pullback. Review at the next rebalance.'
                }),
                div({
                    className: 'tb-text-card__values',
                    children: [
                        text({type: 'label', children: 'Position'}),
                        span('25,000'),
                        text({type: 'label', children: 'Day P&L'}),
                        text({color: 'positive', children: '+184,250'})
                    ]
                }),
                text({type: 'caption', color: 'client', children: 'Client: Northwind'}),
                text({type: 'caption', intent: 'warning', children: 'Price delayed 15 minutes'})
            ]
        });
    }
});
