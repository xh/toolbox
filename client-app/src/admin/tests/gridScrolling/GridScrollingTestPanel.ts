import {form} from '@xh/hoist/cmp/form';
import {grid} from '@xh/hoist/cmp/grid';
import {div, fragment, hframe} from '@xh/hoist/cmp/layout';
import {text} from '@xh/hoist/cmp/text';
import type {HoistProps} from '@xh/hoist/core';
import {creates, hoistCmp} from '@xh/hoist/core';
import {numberInput, select, switchInput} from '@xh/hoist/cmp/input';
import {panel} from '@xh/hoist/desktop/cmp/panel';
import {Icon} from '@xh/hoist/icon';
import {AgGridReact} from 'ag-grid-react';
import {createElement} from 'react';
import {wrapperAction, wrapperOption, wrapperOptionGroup} from '../../../desktop/common/Wrapper';
import {optionField, runButton, testPanel} from '../common/TestPanel';
import {GRID_SIZING, GridScrollingTestModel} from './GridScrollingTestModel';
import type {ScrollResult, ScrollTarget} from './GridScrollingTestModel';

export const gridScrollingTestPanel = hoistCmp.factory({
    displayName: 'GridScrollingTestPanel',
    model: creates(GridScrollingTestModel),

    render({model}) {
        return testPanel({
            title: 'Grid Scrolling',
            icon: Icon.arrowsUpDown(),
            intro: INTRO,
            options: options(model),
            // Keyed so both grids remount when Apply rebuilds them - see `gridGeneration`.
            children: hframe(
                panel({
                    title: 'Hoist Grid',
                    icon: Icon.grid(),
                    compactHeader: true,
                    className: 'xh-border-right',
                    flex: 1,
                    children: grid({
                        key: model.gridGeneration,
                        ref: model.hoistGridRef
                    })
                }),
                panel({
                    title: 'ag-Grid',
                    icon: Icon.grid(),
                    compactHeader: true,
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
                    })
                })
            )
        });
    }
});

const INTRO = [
    'Compares scrolling in a Hoist `Grid` and a bare `AgGridReact` on the same data, to isolate',
    'the cost of the Hoist integration layer.',
    '',
    'Set the data shape and press Apply, then scroll each grid to time it.'
];

const options = (model: GridScrollingTestModel) => [
    form({
        model: model.formModel,
        children: wrapperOptionGroup({
            label: 'Grids',
            children: [
                wrapperOption({
                    label: 'Row count',
                    control: optionField(
                        'rowCount',
                        numberInput({
                            displayWithCommas: true,
                            enableShorthandUnits: true,
                            min: 0,
                            width: 90
                        })
                    )
                }),
                wrapperOption({
                    label: 'Column count',
                    control: optionField('colCount', numberInput({min: 1, width: 90}))
                }),
                wrapperOption({
                    label: 'Virtual columns',
                    propName: 'GridConfig.useVirtualColumns',
                    control: optionField('isColVirtualizationEnabled', switchInput())
                }),
                wrapperOption({
                    label: 'Cell formatting',
                    control: optionField(
                        'cellFormatting',
                        select({
                            enableFilter: false,
                            hideSelectedOptionCheck: true,
                            width: 130,
                            options: [
                                {value: 'plain', label: 'Plain'},
                                {value: 'textRenderer', label: 'Text Renderer'},
                                {value: 'renderer', label: 'Renderer'}
                            ]
                        })
                    )
                }),
                // Apply sits with the fields it applies.
                applyButton({model})
            ]
        })
    }),
    // Scroll factor takes effect on the next scroll, not on Apply, so it sits apart.
    form({
        model: model.scrollFormModel,
        children: wrapperOptionGroup({
            label: 'Scrolling',
            children: wrapperOption({
                label: 'Scroll factor',
                info: 'Number of viewports to scroll.',
                control: optionField('scrollFactor', numberInput({min: 1, width: 60}))
            })
        })
    }),
    wrapperOptionGroup({
        label: 'Actions',
        children: [
            scrollAction({model, grid: 'hoist', text: 'Scroll Hoist Grid'}),
            scrollAction({model, grid: 'ag', text: 'Scroll ag-Grid'})
        ]
    })
];

// Reads the form state itself, so an edit re-renders only this button.
const applyButton = hoistCmp.factory<GridScrollingTestModel>(({model}) => {
    const {formModel} = model;
    return wrapperAction({
        text: 'Apply',
        intent: 'primary',
        disabled: !formModel.isValid || !formModel.isDirty,
        onClick: () => model.applyConfigs()
    });
});

interface ScrollActionProps extends HoistProps<GridScrollingTestModel> {
    grid: ScrollTarget;
    text: string;
}

// Runs a measured scroll of one grid, and shows its timings below the button.
const scrollAction = hoistCmp.factory<ScrollActionProps>(({model, grid, text: buttonText}) => {
    const result = model.scrollResults[grid];
    return fragment(
        runButton({
            text: buttonText,
            width: '100%',
            onClick: () => model.scrollGridAsync(grid),
            disabled: !model.scrollFormModel.isValid
        }),
        text({omit: !result, type: 'description', children: formatResult(result)})
    );
});

function formatResult(result: ScrollResult): string {
    if (!result) return null;
    const {totalMs, maxStepMs, steps} = result;
    return `${Math.round(totalMs)}ms / ${steps} steps, worst ${Math.round(maxStepMs)}ms`;
}
