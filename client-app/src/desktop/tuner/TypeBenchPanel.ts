import {button} from '@xh/hoist/cmp/button';
import {form} from '@xh/hoist/cmp/form';
import {grid} from '@xh/hoist/cmp/grid';
import {select, textInput} from '@xh/hoist/cmp/input';
import {div, filler, hbox, p, span, vbox} from '@xh/hoist/cmp/layout';
import type {ComponentSize} from '@xh/hoist/core';
import {creates, hoistCmp} from '@xh/hoist/core';
import {formField} from '@xh/hoist/desktop/cmp/form';
import {panel} from '@xh/hoist/desktop/cmp/panel';
import {toolbar} from '@xh/hoist/desktop/cmp/toolbar';
import {Icon} from '@xh/hoist/icon';
import {capitalize} from 'lodash';
import {BENCH_MODES, TypeBenchModel} from './TypeBenchModel';
import './TypeTuner.scss';

const SIZES: ComponentSize[] = ['compact', 'standard', 'large'];

/**
 * Dev-only page for judging type sizes: the four grid sizing modes at once, then controls at
 * each size and the shared text roles.
 */
export const typeBenchPanel = hoistCmp.factory({
    displayName: 'TypeBenchPanel',
    model: creates(TypeBenchModel),

    render({model}) {
        return panel({
            className: 'tb-type-bench',
            mask: 'onLoad',
            children: div({
                className: 'tb-type-bench__scroll',
                children: [
                    gridRow({modes: [0, 1]}),
                    gridRow({modes: [2, 3]}),
                    hbox({
                        className: 'tb-type-bench__lower',
                        children: [controlsPanel(), formPanel(), rolesPanel()]
                    })
                ]
            })
        });
    }
});

/** Two grids side by side: the dense pair of sizing modes, or the roomy pair. */
const gridRow = hoistCmp.factory<TypeBenchModel>(({model, modes}) =>
    hbox({
        className: 'tb-type-bench__grids',
        children: modes.map((i: number) => {
            const mode = BENCH_MODES[i],
                gridModel = model.gridModels[i],
                compact = i < 2;
            return panel({
                key: mode,
                flex: 1,
                title: `${capitalize(mode)} Grid`,
                icon: Icon.grid(),
                compactHeader: compact,
                className: 'xh-border-solid',
                tbar: toolbar({
                    compact,
                    children: [
                        button({text: 'Refresh', icon: Icon.refresh()}),
                        button({text: 'Export', icon: Icon.download()}),
                        filler(),
                        span(`${gridModel.store.count} trades`)
                    ]
                }),
                children: grid({model: gridModel})
            });
        })
    })
);

const controlsPanel = hoistCmp.factory(() =>
    panel({
        title: 'Controls by size',
        icon: Icon.options(),
        className: 'xh-border-solid',
        flex: 1.4,
        children: vbox({
            className: 'tb-type-bench__body',
            children: SIZES.map(size =>
                hbox({
                    key: size,
                    className: 'tb-type-bench__row',
                    children: [
                        button({text: `${size} button`, size, outlined: true}),
                        button({text: 'Save', size, intent: 'primary', icon: Icon.check()}),
                        textInput({value: 'Winslow Capital', size, width: 130}),
                        select({
                            value: 'Brooklyn',
                            options: ['Brooklyn', 'Hoboken', 'Stamford'],
                            size,
                            width: 110
                        })
                    ]
                })
            )
        })
    })
);

const formPanel = hoistCmp.factory<TypeBenchModel>(({model}) =>
    panel({
        title: 'Form field',
        icon: Icon.settings(),
        className: 'xh-border-solid',
        width: 240,
        children: form({
            model: model.formModel,
            children: vbox({
                className: 'tb-type-bench__body',
                children: [
                    formField({field: 'company', children: textInput()}),
                    formField({
                        field: 'city',
                        info: 'The city of the trading desk.',
                        children: textInput()
                    })
                ]
            })
        })
    })
);

const rolesPanel = hoistCmp.factory(() =>
    panel({
        title: 'Text roles',
        icon: Icon.eye(),
        className: 'xh-border-solid',
        flex: 1,
        children: vbox({
            className: 'tb-type-bench__body',
            children: [
                role('title', span({className: 'tb-type-bench__heading', children: SAMPLE})),
                role('body', span(SAMPLE)),
                role(
                    'small',
                    span({style: {fontSize: 'var(--xh-font-size-small)'}, children: SAMPLE})
                ),
                role(
                    'muted small',
                    span({className: 'tb-type-bench__small-muted', children: SAMPLE})
                ),
                role('caps', span({className: 'xh-caps', children: 'Market value by fund'})),
                role(
                    'mono',
                    span({className: 'tb-type-bench__mono', children: 'TRD-0041 1,284,560.25'})
                ),
                role(
                    'wrapped body',
                    p(
                        'Net exposure is the long market value less the short market value, in the base currency of the fund. A position with no price on the trade date is left out of the total and listed below.'
                    )
                )
            ]
        })
    })
);

const SAMPLE = 'Net exposure 1,284,560.25 USD';

function role(name: string, content) {
    return div({
        key: name,
        className: 'tb-type-bench__role',
        children: [span({className: 'tb-type-bench__role-name', children: name}), content]
    });
}
