import {grid, gridCountLabel} from '@xh/hoist/cmp/grid';
import {filler, hframe} from '@xh/hoist/cmp/layout';
import {creates, hoistCmp} from '@xh/hoist/core';
import {filterChooser} from '@xh/hoist/desktop/cmp/filter';
import {groupingChooser} from '@xh/hoist/desktop/cmp/grouping';
import {panel} from '@xh/hoist/desktop/cmp/panel';
import {Icon} from '@xh/hoist/icon';
import {testPanel} from '../../common/TestPanel';
import {filterJsonPanel} from '../FilterJsonPanel';
import {ViewColumnFilterTestModel} from './ViewColumnFilterTestModel';

export const viewColumnFilterTestPanel = hoistCmp.factory({
    displayName: 'ViewColumnFilterTestPanel',
    model: creates(ViewColumnFilterTestModel),

    render({model}) {
        return testPanel({
            title: 'View Column Filters',
            icon: Icon.filter(),
            intro: INTRO,
            tbar: [filterChooser({flex: 1, enableClear: true})],
            mask: [
                model.loadObserver,
                model.filterChooserModel.filterTask,
                model.gridModel.filterTask
            ],
            children: hframe(
                panel({
                    children: grid(),
                    bbar: [groupingChooser(), filler(), gridCountLabel({includeChildren: true})]
                }),
                filterJsonPanel()
            )
        });
    }
});

const INTRO = [
    'Tests grid column filters bound to a Cube `View`. The filter applies to the Cube records,',
    'not to the grid rows.',
    '',
    'Filter from a column header or from the filter chooser. The two should stay in sync. The',
    'panel at right shows the combined filter.'
];
