import {hframe, vframe} from '@xh/hoist/cmp/layout';
import {text} from '@xh/hoist/cmp/text';
import {creates, hoistCmp} from '@xh/hoist/core';
import {jsonInput, segmentedControl} from '@xh/hoist/desktop/cmp/input';
import {switchInput} from '@xh/hoist/cmp/input';
import {panel} from '@xh/hoist/desktop/cmp/panel';
import {Icon} from '@xh/hoist/icon';
import {wrapperAction, wrapperOption, wrapperOptionGroup} from '../../../desktop/common/Wrapper';
import {runButton, testPanel} from '../common/TestPanel';
import {PivotInspectTestModel} from './PivotInspectTestModel';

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
export const pivotInspectTestPanel = hoistCmp.factory({
    displayName: 'PivotInspectTestPanel',
    model: creates(PivotInspectTestModel),

    render({model}) {
        return testPanel({
            title: 'Pivot Inspect',
            icon: Icon.eye(),
            intro: INTRO,
            options: options(model),
            children: vframe(
                hframe(
                    panel({
                        title: '1. Query, resolved',
                        icon: Icon.filter(),
                        compactHeader: true,
                        flex: 1,
                        children: jsonInput({value: model.queryJson, ...SIDE_BY_SIDE_JSON_PROPS})
                    }),
                    panel({
                        title: '2. Raw Cube records',
                        icon: Icon.database(),
                        compactHeader: true,
                        flex: 1,
                        children: jsonInput({value: model.rawJson, ...SIDE_BY_SIDE_JSON_PROPS})
                    }),
                    panel({
                        title: '3. result.rows, verbatim',
                        icon: Icon.json(),
                        compactHeader: true,
                        flex: 1,
                        children: jsonInput({value: model.rowsJson, ...SIDE_BY_SIDE_JSON_PROPS})
                    })
                ),
                panel({
                    title: '4. result.paths  /  result.cellFields - one Store field per entry',
                    icon: Icon.treeList(),
                    compactHeader: true,
                    modelConfig: {side: 'bottom', defaultSize: 220},
                    children: hframe(
                        jsonInput({value: model.pathsJson, ...SIDE_BY_SIDE_JSON_PROPS}),
                        jsonInput({value: model.cellFieldsJson, ...SIDE_BY_SIDE_JSON_PROPS})
                    )
                }),
                panel({
                    title: '5. Store records - the pivoted output as a Grid receives it',
                    icon: Icon.grid(),
                    compactHeader: true,
                    modelConfig: {side: 'bottom', defaultSize: 220},
                    children: jsonInput({value: model.storeJson, ...JSON_PROPS})
                })
            )
        });
    }
});

const INTRO = [
    'Shows a small pivoted `View` as JSON at each stage, from raw records to grid records. The',
    'values are 10, 20, ... 80, so you can check every aggregate by hand.',
    '',
    'With one pivot dimension, the rows should read:',
    '',
    '- **Fund 1 / Strat A**: US 10, EU 20, TOTAL 30',
    '- **Totals row**: US 160, EU 200, TOTAL 360',
    '',
    'Two dimensions also produce pivot totals at the parent path.'
];

const options = (model: PivotInspectTestModel) => [
    wrapperOption({
        label: 'Pivot by',
        control: segmentedControl({
            bind: 'pivotDepth',
            options: [
                {value: 1, label: 'region'},
                {value: 2, label: 'region >> sector'}
            ]
        })
    }),
    wrapperOption({label: 'Sparse data', control: switchInput({bind: 'sparse'})}),
    wrapperOption({
        label: 'Include root',
        propName: 'QueryConfig.includeRoot',
        control: switchInput({bind: 'includeRoot'})
    }),
    wrapperOption({
        label: 'Include leaves',
        propName: 'QueryConfig.includeLeaves',
        control: switchInput({bind: 'includeLeaves'})
    }),
    wrapperOptionGroup({
        label: 'Actions',
        children: [
            runButton({text: 'Build', width: '100%', onClick: () => model.buildAsync()}),
            wrapperAction({
                icon: Icon.bolt(),
                text: 'Tick (+100)',
                tooltip:
                    'Add 100 to the first record. Every aggregate above it should move by 100 in ' +
                    'an incremental update.',
                onClick: () => model.tickAsync()
            }),
            text({omit: !model.status, type: 'description', children: model.status})
        ]
    })
];
