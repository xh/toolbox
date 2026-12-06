import {grid, gridCountLabel} from '@xh/hoist/cmp/grid';
import {filler, hbox, vframe} from '@xh/hoist/cmp/layout';
import {storeFilterField} from '@xh/hoist/cmp/store';
import type {BoxProps, HoistProps} from '@xh/hoist/core';
import {hoistCmp, uses} from '@xh/hoist/core';
import {colAutosizeButton, expandCycleButton} from '@xh/hoist/cmp/button';
import {colChooserButton, exportButton} from '@xh/hoist/desktop/cmp/button';
import {groupingChooser} from '@xh/hoist/desktop/cmp/grouping';
import {panel} from '@xh/hoist/desktop/cmp/panel';
import {Icon} from '@xh/hoist/icon';
import {getTestId} from '@xh/hoist/utils/js';
import './SampleGrid.scss';
import {SampleGridModel} from './SampleGridModel';

export interface SampleGridProps extends HoistProps<SampleGridModel>, BoxProps {
    /**
     * True to drop grid-example-specific toolbars/controls - for use when embedding the grid
     * within other examples were such controls would be distracting.
     */
    omitGridTools?: boolean;

    /**
     * True to omit the load mask. Set to true if containing example will handle masking/load
     * indication.
     */
    omitMask?: boolean;

    /**
     * Set on the grid, which registers its `GridModel` for `XH.getModelByTestId()`. The toolbar
     * controls and selection bar derive their own ids from it, e.g. `${testId}-filter-field`.
     */
    testId?: string;
}

export const [SampleGrid, sampleGrid] = hoistCmp.withFactory<SampleGridProps>({
    model: uses(SampleGridModel, {createDefault: true}),
    className: 'tb-sample-grid',

    render({model, omitMask, omitGridTools, testId, ...props}) {
        const {selectedRecords} = model.gridModel,
            selCount = selectedRecords.length;

        let selText;
        switch (selCount) {
            case 0:
                selText = 'No selection';
                break;
            case 1:
                selText = `Selected ${selectedRecords[0].data.company}`;
                break;

            default:
                selText = `Selected ${selCount} companies`;
        }

        if (omitGridTools) {
            return panel({
                ref: model.panelRef,
                mask: omitMask ? null : 'onLoad',
                ...props,
                children: grid({testId})
            });
        }

        return panel({
            ref: model.panelRef,
            mask: omitMask ? null : 'onLoad',
            ...props,
            children: vframe(
                grid({testId}),
                hbox({
                    children: [Icon.info(), selText],
                    className: 'tb-sample-grid__selbar',
                    testId: getTestId(testId, 'selection-bar')
                })
            ),
            tbar: [
                groupingChooser({
                    icon: Icon.stack(),
                    emptyText: 'Ungrouped',
                    minWidth: 200,
                    testId: getTestId(testId, 'grouping-chooser')
                }),
                expandCycleButton({testId: getTestId(testId, 'expand-btn')}),
                filler(),
                gridCountLabel({unit: 'companies', testId: getTestId(testId, 'count-label')}),
                '-',
                storeFilterField({testId: getTestId(testId, 'filter-field')}),
                '-',
                colAutosizeButton({testId: getTestId(testId, 'autosize-btn')}),
                colChooserButton({testId: getTestId(testId, 'col-chooser-btn')}),
                exportButton({testId: getTestId(testId, 'export-btn')})
            ]
        });
    }
});
