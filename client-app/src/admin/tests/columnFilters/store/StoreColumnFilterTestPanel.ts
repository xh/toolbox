import {grid, gridCountLabel} from '@xh/hoist/cmp/grid';
import {hframe} from '@xh/hoist/cmp/layout';
import {creates, hoistCmp} from '@xh/hoist/core';
import {filterChooser} from '@xh/hoist/desktop/cmp/filter';
import {panel} from '@xh/hoist/desktop/cmp/panel';
import {Icon} from '@xh/hoist/icon';
import {testPanel} from '../../common/TestPanel';
import {filterJsonPanel} from '../FilterJsonPanel';
import {StoreColumnFilterTestModel} from './StoreColumnFilterTestModel';

export const storeColumnFilterTestPanel = hoistCmp.factory({
    displayName: 'StoreColumnFilterTestPanel',
    model: creates(StoreColumnFilterTestModel),

    render({model}) {
        return testPanel({
            title: 'Store Column Filters',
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
                    bbar: [gridCountLabel({includeChildren: true})]
                }),
                filterJsonPanel()
            )
        });
    }
});

const INTRO = [
    'Tests grid column filters bound to a `Store`. Trades in Boston load with a null city, to',
    'test blank values.',
    '',
    'Filter from a column header or from the filter chooser. The two should stay in sync. The',
    'panel at right shows the combined filter.'
];
