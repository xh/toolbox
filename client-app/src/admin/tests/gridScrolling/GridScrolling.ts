import {form} from '@xh/hoist/cmp/form';
import {grid} from '@xh/hoist/cmp/grid';
import {div, filler, hframe, span} from '@xh/hoist/cmp/layout';
import type {HoistProps} from '@xh/hoist/core';
import {creates, hoistCmp} from '@xh/hoist/core';
import {button} from '@xh/hoist/cmp/button';
import {formField} from '@xh/hoist/desktop/cmp/form';
import {checkbox, numberInput, select} from '@xh/hoist/cmp/input';
import {panel} from '@xh/hoist/desktop/cmp/panel';
import {toolbar, toolbarSeparator} from '@xh/hoist/desktop/cmp/toolbar';
import {AgGridReact} from 'ag-grid-react';
import {upperFirst} from 'lodash';
import {createElement} from 'react';
import {GRID_SIZING, GridScrollingModel} from './GridScrollingModel';
import type {ScrollResult, ScrollTarget} from './GridScrollingModel';

export const gridScrolling = hoistCmp.factory({
    model: creates(GridScrollingModel),

    render({model}) {
        return panel({
            tbar: tbar(),
            // Keyed so both grids remount when Apply rebuilds them - see `gridGeneration`.
            children: hframe(
                panel({
                    flex: 1,
                    children: grid({
                        key: model.gridGeneration,
                        ref: model.hoistGridRef
                    }),
                    bbar: scrollBar({grid: 'hoist'})
                }),
                panel({
                    flex: 1,
                    children: div({
                        ref: model.agGridRef,
                        style: {flex: 1},
                        children: createElement(AgGridReact, {
                            key: model.gridGeneration,
                            rowData: model.rowData,
                            columnDefs: model.agColumnDefs,
                            rowHeight: GRID_SIZING.rowHeight,
                            headerHeight: GRID_SIZING.headerHeight,
                            suppressColumnVirtualisation: !model.isColVirtualizationEnabled,
                            animateRows: false
                        })
                    }),
                    bbar: scrollBar({grid: 'ag'})
                })
            )
        });
    }
});

const fieldDefaults = {
    commitOnChange: true,
    labelSide: 'top',
    requiredIndicator: null
} as const;

const tbar = hoistCmp.factory<GridScrollingModel>(({model}) =>
    toolbar({
        // Items that do not fit move into a menu, so a narrow window can still reach them.
        enableOverflowMenu: true,
        children: [
            form({
                model: model.formModel,
                fieldDefaults,
                children: [
                    formField({
                        field: 'rowCount',
                        children: numberInput({
                            displayWithCommas: true,
                            enableShorthandUnits: true,
                            min: 0,
                            width: 80
                        })
                    }),
                    formField({
                        field: 'colCount',
                        children: numberInput({min: 1, width: 80})
                    }),
                    toolbarSeparator(),
                    // The checkbox carries its own label, beside it on the input line.
                    formField({
                        field: 'isColVirtualizationEnabled',
                        label: null,
                        children: checkbox({label: 'Virtual Cols'})
                    }),
                    toolbarSeparator(),
                    formField({
                        field: 'cellFormatting',
                        children: select({
                            enableFilter: false,
                            hideSelectedOptionCheck: true,
                            options: [
                                {value: 'plain', label: 'Plain'},
                                {value: 'textRenderer', label: 'Text Renderer'},
                                {value: 'renderer', label: 'Renderer'}
                            ]
                        })
                    }),
                    toolbarSeparator(),
                    // Apply sits with the fields it applies.
                    applyButton()
                ]
            }),
            // Scroll Factor takes effect on the next scroll, not on Apply, so it sits apart.
            filler(),
            form({
                model: model.scrollFormModel,
                fieldDefaults,
                children: formField({
                    field: 'scrollFactor',
                    children: numberInput({min: 1, width: 50})
                })
            })
        ]
    })
);

// Reads the form state itself, so an edit re-renders only this button. A toolbar re-render would
// rebuild the overflow menu and close it mid-edit.
const applyButton = hoistCmp.factory<GridScrollingModel>(({model}) => {
    const {formModel} = model;
    return button({
        text: 'Apply',
        outlined: true,
        disabled: !formModel.isValid || !formModel.isDirty,
        onClick: () => model.applyConfigs()
    });
});

interface ScrollTargetProps extends HoistProps<GridScrollingModel> {
    grid: ScrollTarget;
}

// Sits under each grid, so its readout stays beside the grid it measured.
const scrollBar = hoistCmp.factory<ScrollTargetProps>(({model, grid}) =>
    toolbar(
        button({
            text: `Scroll ${upperFirst(grid)}Grid`,
            onClick: () => model.scrollGridAsync(grid),
            disabled: !model.scrollFormModel.isValid
        }),
        span({
            className: 'xh-text-color-muted',
            children: formatResult(model.scrollResults[grid])
        })
    )
);

function formatResult(result: ScrollResult): string {
    if (!result) return null;
    const {totalMs, maxStepMs, steps} = result;
    return `${Math.round(totalMs)}ms / ${steps} steps, worst ${Math.round(maxStepMs)}ms`;
}
