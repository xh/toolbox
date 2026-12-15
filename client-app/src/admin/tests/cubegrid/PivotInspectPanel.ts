import {filler, hframe, span, vframe} from '@xh/hoist/cmp/layout';
import {creates, hoistCmp} from '@xh/hoist/core';
import {button} from '@xh/hoist/cmp/button';
import {jsonInput} from '@xh/hoist/desktop/cmp/input';
import {switchInput} from '@xh/hoist/cmp/input';
import {panel} from '@xh/hoist/desktop/cmp/panel';
import {toolbar, toolbarSep} from '@xh/hoist/desktop/cmp/toolbar';
import {Icon} from '@xh/hoist/icon';
import {PivotInspectModel} from './PivotInspectModel';

const JSON_PROPS = {
    readonly: true,
    enableSearch: true,
    lineNumbers: false,
    flex: 1,
    width: '100%'
};

/** Side by side in an hframe, flex grows the input horizontally only - height has to be explicit. */
const SIDE_BY_SIDE_JSON_PROPS = {...JSON_PROPS, height: '100%'};

/**
 * A small enough pivoted View to check by hand, shown as JSON at every stage - raw records in, published
 * rows out, the pivot paths and synthetic Store fields between, and the records a Grid would bind to.
 */
export const PivotInspectPanel = hoistCmp({
    displayName: 'PivotInspectPanel',
    model: creates(PivotInspectModel),

    render({model}) {
        return panel({
            tbar: tbar(),
            children: vframe(
                hframe(
                    panel({
                        title: '1. Query, as the view resolved it',
                        icon: Icon.filter(),
                        width: 360,
                        children: jsonInput({value: model.queryJson, ...SIDE_BY_SIDE_JSON_PROPS})
                    }),
                    panel({
                        title: '2. Raw records loaded into the Cube',
                        icon: Icon.database(),
                        width: 360,
                        children: jsonInput({value: model.rawJson, ...SIDE_BY_SIDE_JSON_PROPS})
                    }),
                    panel({
                        title: '3. result.rows - published row data, verbatim',
                        icon: Icon.json(),
                        flex: 1,
                        children: jsonInput({value: model.rowsJson, ...SIDE_BY_SIDE_JSON_PROPS})
                    })
                ),
                panel({
                    title: '4. result.paths  /  result.cellFields - one Store field per entry',
                    icon: Icon.treeList(),
                    modelConfig: {
                        side: 'bottom',
                        defaultSize: 260,
                        collapsible: true,
                        resizable: true
                    },
                    children: hframe(
                        jsonInput({value: model.pathsJson, ...SIDE_BY_SIDE_JSON_PROPS}),
                        jsonInput({value: model.cellFieldsJson, ...SIDE_BY_SIDE_JSON_PROPS})
                    )
                }),
                panel({
                    title: '5. Store records - the pivoted output as a Grid receives it',
                    icon: Icon.grid(),
                    modelConfig: {
                        side: 'bottom',
                        defaultSize: 280,
                        collapsible: true,
                        resizable: true
                    },
                    children: jsonInput({value: model.storeJson, ...JSON_PROPS})
                })
            ),
            bbar: bbar()
        });
    }
});

const tbar = hoistCmp.factory<PivotInspectModel>(({model}) =>
    toolbar(
        button({
            intent: 'primary',
            icon: Icon.play(),
            text: 'Build',
            onClick: () => model.buildAsync()
        }),
        button({
            icon: Icon.bolt(),
            text: 'Tick (+100)',
            tooltip: 'Add 100 to the first record and let the incremental update flow through',
            onClick: () => model.tickAsync()
        }),
        toolbarSep(),
        'Pivot dims:',
        button({
            text: '1 - region',
            active: model.pivotDepth === 1,
            onClick: () => (model.pivotDepth = 1)
        }),
        button({
            text: '2 - region >> sector',
            tooltip: 'Two pivot dimensions materialize pivot totals at the parent path',
            active: model.pivotDepth === 2,
            onClick: () => (model.pivotDepth = 2)
        }),
        toolbarSep(),
        switchInput({label: 'Sparse', bind: 'sparse'}),
        switchInput({label: 'includeRoot', bind: 'includeRoot'}),
        switchInput({label: 'includeLeaves', bind: 'includeLeaves'}),
        filler(),
        span({children: model.status, style: {fontWeight: 600}})
    )
);

const bbar = hoistCmp.factory<PivotInspectModel>(() =>
    toolbar(
        span({
            children:
                'Values are 10, 20, ... 80 so every aggregate is checkable by hand. On the 1-dim ' +
                'preset: Fund 1 / Strat A reads US 10, EU 20, TOTAL 30, and the totals row reads ' +
                'US 160, EU 200, TOTAL 360.',
            style: {fontStyle: 'italic', opacity: 0.8}
        })
    )
);
