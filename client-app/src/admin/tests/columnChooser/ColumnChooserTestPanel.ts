import {grid} from '@xh/hoist/cmp/grid';
import {switchInput} from '@xh/hoist/cmp/input';
import {vframe} from '@xh/hoist/cmp/layout';
import {creates, hoistCmp} from '@xh/hoist/core';
import {colChooserButton} from '@xh/hoist/desktop/cmp/button';
import {jsonInput, segmentedControl} from '@xh/hoist/desktop/cmp/input';
import {panel} from '@xh/hoist/desktop/cmp/panel';
import {Icon} from '@xh/hoist/icon';
import {wrapperAction, wrapperOption, wrapperOptionGroup} from '../../../desktop/common/Wrapper';
import {testPanel} from '../common/TestPanel';
import {addColumnDialog} from './AddColumnDialog';
import {ColumnChooserTestModel} from './ColumnChooserTestModel';

export const columnChooserTestPanel = hoistCmp.factory({
    displayName: 'ColumnChooserTestPanel',
    model: creates(ColumnChooserTestModel),

    render({model}) {
        return testPanel({
            title: 'Column Chooser',
            icon: Icon.gridPanel(),
            intro: INTRO,
            options: options(model),
            children: [
                vframe(
                    // With `mode: 'docked'`, Grid renders the chooser to the right of the grid.
                    panel({flex: 1, children: grid({model: model.gridModel})}),
                    panel({
                        title: 'Column State',
                        icon: Icon.json(),
                        compactHeader: true,
                        modelConfig: {side: 'bottom', defaultSize: 250},
                        children: jsonInput({
                            value: model.columnStateJson,
                            readonly: true,
                            language: 'json',
                            flex: 1
                        })
                    })
                ),
                addColumnDialog({model: model.addColumnModel})
            ]
        });
    }
});

const INTRO = [
    'Tests the grid column chooser in its modal and docked modes, on small to very wide grids.',
    '',
    'Show, hide, reorder and pin columns in the chooser or in the grid. The two should stay in',
    'sync. The panel below shows the resulting `columnState`.'
];

const options = (model: ColumnChooserTestModel) => [
    wrapperOption({
        label: 'Columns',
        control: segmentedControl({
            bind: 'size',
            options: [
                {value: 'small', label: 'Small'},
                {value: 'medium', label: 'Medium'},
                {value: 'large', label: 'Large'}
            ]
        })
    }),
    wrapperOption({
        label: 'Chooser',
        propName: 'ColChooserConfig.mode',
        control: segmentedControl({
            bind: 'chooserMode',
            options: [
                {value: 'modal', label: 'Modal'},
                {value: 'docked', label: 'Docked'}
            ]
        })
    }),
    wrapperOption({
        label: 'Lock column groups',
        propName: 'GridConfig.lockColumnGroups',
        control: switchInput({bind: 'lockColumnGroups'})
    }),
    wrapperOption({
        label: 'Column pinning',
        propName: 'GridConfig.enableColumnPinning',
        control: switchInput({bind: 'enableColumnPinning'})
    }),
    wrapperOptionGroup({
        label: 'Actions',
        children: [
            colChooserButton({
                gridModel: model.gridModel,
                text: 'Choose Columns',
                minimal: false,
                width: '100%'
            }),
            wrapperAction({
                text: 'Add Column',
                icon: Icon.add(),
                onClick: () => model.addColumnModel.open()
            })
        ]
    })
];
