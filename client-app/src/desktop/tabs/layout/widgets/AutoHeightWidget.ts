import {hoistCmp} from '@xh/hoist/core';
import {div, filler, hbox, span, vbox} from '@xh/hoist/cmp/layout';
import {panel} from '@xh/hoist/desktop/cmp/panel';

const ROWS = ['Open orders', 'Fills today', 'Rejected', 'Pending review'];

/**
 * Fixed-height content for a view with `autoHeight: true`. The view sizes itself to these rows
 * plus its header, rounded up to whole grid rows.
 */
export const autoHeightWidget = hoistCmp.factory({
    render() {
        return panel({
            children: vbox({
                padding: 10,
                children: [
                    div({
                        style: {marginBottom: 8},
                        children: 'This view sets its height from its content.'
                    }),
                    ...ROWS.map((label, i) =>
                        hbox({
                            height: 28,
                            alignItems: 'center',
                            children: [span(label), filler(), span(`${(i + 1) * 7}`)]
                        })
                    )
                ]
            })
        });
    }
});
