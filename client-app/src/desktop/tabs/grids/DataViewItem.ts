import {div, hframe, vbox} from '@xh/hoist/cmp/layout';
import {sparkline} from '@xh/hoist/cmp/sparkline';
import {hoistCmp} from '@xh/hoist/core';
import {fmtNumber, fmtPercent, fmtPrice} from '@xh/hoist/format';
import './DataViewItem.scss';

export const dataViewItem = hoistCmp.factory({
    model: null,

    render(props) {
        const {name, city, price, change, changePct, history} = props.record.data;

        return hframe({
            className: 'tb-dataview-item',
            children: [
                vbox({
                    className: 'tb-dataview-item__company',
                    children: [
                        div({className: 'tb-dataview-item__name', children: name}),
                        div({className: 'tb-dataview-item__city', children: city})
                    ]
                }),
                sparkline({
                    data: history,
                    type: 'area',
                    colorBy: 'trend',
                    markers: ['last'],
                    width: 120,
                    height: 32
                }),
                vbox({
                    className: 'tb-dataview-item__quote',
                    children: [
                        div({
                            className: 'tb-dataview-item__price',
                            children: fmtPrice(price, {prefix: '$'})
                        }),
                        div({
                            className: 'tb-dataview-item__change',
                            children: [
                                fmtNumber(change, {
                                    precision: 2,
                                    withSignGlyph: true,
                                    colorSpec: true
                                }),
                                ' ',
                                fmtPercent(changePct, {colorSpec: true})
                            ]
                        })
                    ]
                })
            ]
        });
    }
});
