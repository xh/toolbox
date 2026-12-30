import type {AgGridModel} from '@xh/hoist/cmp/ag-grid';
import type {GridModel} from '@xh/hoist/cmp/grid';
import {TreeStyle} from '@xh/hoist/cmp/grid';
import type {HoistProps, SizingMode} from '@xh/hoist/core';
import {hoistCmp, HoistModel, useLocalModel} from '@xh/hoist/core';
import {select, switchInput, textInput} from '@xh/hoist/cmp/input';
import {tooltip} from '@xh/hoist/cmp/tooltip';
import {slider} from '@xh/hoist/desktop/cmp/input';
import {Icon} from '@xh/hoist/icon';
import {bindable} from '@xh/hoist/mobx';
import {startCase} from 'lodash';
import type {ReactElement} from 'react';
import {wrapperAction, wrapperOption} from '../../Wrapper';
import './GridDisplayOptions.scss';

/**
 * Standard grid display-option rows (sizing mode + styling switches) for a Wrapper `options`
 * section, bound directly to the supplied `AgGridModel`. Shared by the grid examples.
 *
 * These styling options are declared on both `GridConfig` and `AgGridModelConfig` (a `GridModel`
 * passes them through to the `AgGridModel` it owns). `configClass` controls which interface the
 * hover disclosure points a developer at: callers driving a higher-level `GridModel` should pass
 * `'GridConfig'` (the config they actually construct), so we don't send them to the underlying
 * `AgGridModel` they never touch directly; the standalone AG Grid example leaves the default.
 *
 * Note: the app-wide Dark Mode toggle is intentionally NOT included here - theme is controlled
 * globally via the app options menu rather than duplicated onto every grid example.
 */
export function agGridDisplayOptions(
    model: AgGridModel,
    configClass: string = 'AgGridModelConfig'
): ReactElement[] {
    return [
        wrapperOption({
            label: 'Sizing Mode',
            propName: `${configClass}.sizingMode`,
            control: sizingModeSlider(model)
        }),
        wrapperOption({
            label: 'Hide Headers',
            propName: `${configClass}.hideHeaders`,
            control: switchInput({model, bind: 'hideHeaders'})
        }),
        wrapperOption({
            label: 'Striped',
            propName: `${configClass}.stripeRows`,
            control: switchInput({model, bind: 'stripeRows'})
        }),
        wrapperOption({
            label: 'Row Borders',
            propName: `${configClass}.rowBorders`,
            control: switchInput({model, bind: 'rowBorders'})
        }),
        wrapperOption({
            label: 'Cell Borders',
            propName: `${configClass}.cellBorders`,
            control: switchInput({model, bind: 'cellBorders'})
        }),
        wrapperOption({
            label: 'Hover',
            propName: `${configClass}.showHover`,
            control: switchInput({model, bind: 'showHover'})
        }),
        wrapperOption({
            label: 'Cell Focus',
            propName: `${configClass}.showCellFocus`,
            control: switchInput({model, bind: 'showCellFocus'})
        })
    ];
}

/** Sizing modes in order, from the smallest to the largest. */
const SIZING_MODES: SizingMode[] = ['tiny', 'compact', 'standard', 'large'];

/**
 * A slider with one stop for each sizing mode, bound to the `sizingMode` of the supplied model.
 * It labels each stop with the initial of its mode, so it fits beside its option label. A tooltip
 * names the current mode.
 * A slider holds a number, so its value is the position of the mode.
 */
export function sizingModeSlider(model: {sizingMode: SizingMode}): ReactElement {
    const {sizingMode} = model;
    return tooltip({
        className: 'tbox-sizing-mode-slider',
        content: startCase(sizingMode),
        position: 'top',
        children: slider({
            value: SIZING_MODES.indexOf(sizingMode),
            onChange: idx => (model.sizingMode = SIZING_MODES[idx]),
            min: 0,
            max: SIZING_MODES.length - 1,
            stepSize: 1,
            labelStepSize: 1,
            labelRenderer: idx => SIZING_MODES[idx][0].toUpperCase(),
            showTrackFill: false,
            // Half a handle on each side, plus 2px for its ring and shadow, in place of the
            // default 20px, so the last stop sits near flush with the switches below.
            paddingLeft: 10,
            paddingRight: 10,
            width: 150
        })
    });
}

/**
 * Full `GridModel` display-option rows for a Wrapper `options` section: the standard styling options
 * plus GridModel-level Tree Style (tree grids only) and empty text. Bound directly to the supplied
 * `GridModel`, with the hover disclosure pointing at `GridConfig` (the config a developer sets up).
 */
export function gridDisplayOptions(model: GridModel): ReactElement[] {
    return [
        ...agGridDisplayOptions(model.agGridModel, 'GridConfig'),
        ...(model.treeMode
            ? [
                  wrapperOption({
                      label: 'Tree Style',
                      propName: 'GridConfig.treeStyle',
                      control: select({
                          model,
                          bind: 'treeStyle',
                          width: 180,
                          enableFilter: false,
                          options: [
                              {value: TreeStyle.NONE, label: 'None'},
                              {value: TreeStyle.HIGHLIGHTS, label: 'Highlight Groups'},
                              {value: TreeStyle.COLORS, label: 'Color Groups'},
                              {value: TreeStyle.BORDERS, label: 'Group Borders'},
                              {
                                  value: TreeStyle.HIGHLIGHTS_AND_BORDERS,
                                  label: 'Highlights + Borders'
                              },
                              {value: TreeStyle.COLORS_AND_BORDERS, label: 'Colors + Borders'}
                          ]
                      })
                  })
              ]
            : []),
        wrapperOption({
            label: 'Empty Text',
            propName: 'GridConfig.emptyText',
            control: textInput({model, bind: 'emptyText', width: 140})
        })
    ];
}

/** Per-button local state tracking whether the tree is currently fully expanded. */
class ExpandCollapseModel extends HoistModel {
    @bindable accessor expanded = false;
}

/**
 * A toggle action that expands or collapses all rows of a tree `GridModel`. Tracks its own
 * expand/collapse state so a single button can flip between the two.
 */
interface ExpandCollapseButtonProps extends HoistProps {
    gridModel: GridModel;
}

export const expandCollapseButton = hoistCmp.factory<ExpandCollapseButtonProps>({
    displayName: 'ExpandCollapseButton',
    render({gridModel}) {
        const model = useLocalModel(ExpandCollapseModel);
        return wrapperAction({
            text: model.expanded ? 'Collapse all' : 'Expand all',
            icon: model.expanded ? Icon.collapse() : Icon.expand(),
            onClick: () => {
                if (model.expanded) {
                    gridModel.collapseAll();
                } else {
                    gridModel.expandAll();
                }
                model.expanded = !model.expanded;
            }
        });
    }
});
