import {cubeGrid} from '@xh/hoist/cmp/cubegrid';
import {filler, span} from '@xh/hoist/cmp/layout';
import {creates, hoistCmp} from '@xh/hoist/core';
import {button} from '@xh/hoist/cmp/button';
import {colChooserButton} from '@xh/hoist/desktop/cmp/button';
import {filterChooser} from '@xh/hoist/desktop/cmp/filter';
import {numberInput, select, switchInput, textInput} from '@xh/hoist/cmp/input';
import {toolbar} from '@xh/hoist/desktop/cmp/toolbar';
import {Icon} from '@xh/hoist/icon';
import {startCase} from 'lodash';
import {wrapperAction, wrapperOption, wrapperOptionGroup} from '../../../desktop/common/Wrapper';
import {testPanel} from '../common/TestPanel';
import {
    CubeGridTestModel,
    EXPAND_LEVEL_OPTIONS,
    FILTER_OPTIONS,
    SORT_OPTIONS,
    SUMMARY_COLUMN_OPTIONS,
    SUMMARY_ROW_OPTIONS
} from './CubeGridTestModel';

/**
 * A live CubeGrid with its config surface in the options rail. The groups follow the real split:
 * Query options live on the view's Query, Grid on the GridModel, Pivot on `pivotModel`, and Data
 * drives the Cube. Hovering an option shows the config key it sets.
 */
export const cubeGridTestPanel = hoistCmp.factory({
    displayName: 'CubeGridTestPanel',
    model: creates(CubeGridTestModel),

    render({model}) {
        return testPanel({
            title: 'CubeGrid',
            icon: Icon.gridPivot(),
            intro: INTRO,
            options: [
                dataOptions(),
                queryOptions(),
                gridOptions(model),
                pivotOptions(model),
                pivotActions(model)
            ],
            tbar: tbar(),
            bbar: bbar(),
            mask: model.rebuilding,
            children: model.cubeGridModel
                ? cubeGrid({model: model.cubeGridModel, testId: 'cube-grid'})
                : null
        });
    }
});

const INTRO = [
    'Shows a live `CubeGrid` with its main options below.',
    '',
    'Change the query, grid and pivot options, or update the Cube from the toolbar. The grid',
    'should follow each change.',
    '',
    'Hover over an option to see the config key it sets.'
];

const tbar = hoistCmp.factory<CubeGridTestModel>(({model}) =>
    toolbar(
        button({
            icon: Icon.bolt(),
            text: 'Tick Measures',
            tooltip: 'Perturb 2% of measures - no dimension moves, so columns must hold.',
            onClick: () => model.tickAsync()
        }),
        button({
            icon: Icon.add(),
            text: 'Add Pivot Value',
            tooltip: 'Structural - the new value must mint its own cell fields and columns.',
            onClick: () => model.addPivotValueAsync()
        }),
        button({
            icon: Icon.questionCircle(),
            text: 'Blank Pivot Values',
            tooltip: 'Null and blank pivot values form their own labelled path segment.',
            onClick: () => model.blankPivotValuesAsync()
        }),
        button({
            icon: Icon.arrowsLeftRight(),
            text: 'Lengthen Pivot Values',
            tooltip: 'Long innermost values, to see leaf labels fitted and truncated.',
            onClick: () => model.lengthenPivotValuesAsync()
        }),
        '-',
        button({
            icon: Icon.reset(),
            text: 'Reload Data',
            tooltip: 'Reload the leaves as first generated, undoing every update.',
            onClick: () => model.reloadDataAsync()
        })
    )
);

const bbar = hoistCmp.factory<CubeGridTestModel>(({model}) => {
    const {filterChooserModel, cubeGridModel} = model;
    return toolbar(
        filterChooser({
            omit: !filterChooserModel,
            model: filterChooserModel,
            placeholder: 'Filter view...',
            flex: 1,
            enableClear: true
        }),
        filler({omit: !!filterChooserModel}),
        span({className: 'xh-text-color-muted', children: model.status}),
        '-',
        button({
            icon: Icon.filter(),
            text: 'Column Filters',
            tooltip: 'filterModel.openDialog()',
            disabled: !cubeGridModel?.gridModel.filterModel,
            onClick: () => cubeGridModel.gridModel.filterModel.openDialog()
        }),
        colChooserButton({
            omit: !cubeGridModel,
            gridModel: cubeGridModel?.gridModel,
            tooltip: 'Choose columns. Fixed columns only - pivot columns are not chooser-managed.'
        })
    );
});

//------------------------
// Options
//------------------------
const dataOptions = () =>
    wrapperOptionGroup({
        label: 'Data',
        children: wrapperOption({
            label: 'Leaf count',
            info: 'Generated fact rows. A change rebuilds the model.',
            control: enumSelect('leafCount', [500, 5000, 35000])
        })
    });

const queryOptions = () =>
    wrapperOptionGroup({
        label: 'Query',
        children: [
            wrapperOption({
                label: 'Group by',
                propName: 'query.dimensions',
                stacked: true,
                control: multiSelect('groupBy', CubeGridTestModel.GROUP_DIMS)
            }),
            wrapperOption({
                label: 'Pivot by',
                propName: 'query.pivot.dimensions',
                stacked: true,
                control: multiSelect('pivotBy', CubeGridTestModel.PIVOT_DIMS)
            }),
            wrapperOption({
                label: 'Measures',
                propName: 'query.pivot.measures',
                stacked: true,
                control: multiSelect('measures', CubeGridTestModel.MEASURES)
            }),
            wrapperOption({
                label: 'Root row',
                propName: 'query.includeRoot',
                info: 'Shown as the grid summary row.',
                control: switchInput({bind: 'includeRoot'})
            }),
            wrapperOption({
                label: 'Leaf rows',
                propName: 'query.includeLeaves',
                control: switchInput({bind: 'includeLeaves'})
            }),
            wrapperOption({
                label: 'Omit redundant nodes',
                propName: 'query.omitRedundantNodes',
                info: 'No effect on this data, where every group has many children.',
                control: switchInput({bind: 'omitRedundantNodes'})
            }),
            wrapperOption({
                label: 'Exclude empty values',
                propName: 'query.pivot.excludeEmptyPivotValues',
                info: 'Add some with Blank Pivot Values.',
                control: switchInput({bind: 'excludeEmptyPivotValues'})
            }),
            wrapperOption({
                label: 'Max pivot paths',
                propName: 'query.pivot.maxPivotPaths',
                control: numberInput({
                    bind: 'maxPivotPaths',
                    width: 80,
                    placeholder: 'none',
                    min: 1
                })
            })
        ]
    });

const gridOptions = (model: CubeGridTestModel) =>
    wrapperOptionGroup({
        label: 'Grid',
        children: [
            wrapperOption({
                label: 'Summary row',
                propName: 'gridConfig.showSummary',
                info: 'Shows the root row, so it needs Root row above.',
                control: enumSelect('showSummary', SUMMARY_ROW_OPTIONS, !model.includeRoot)
            }),
            wrapperOption({
                label: 'Column filters',
                propName: 'gridConfig.filterModel',
                info: 'A change rebuilds the model.',
                control: enumSelect('columnFilters', FILTER_OPTIONS)
            })
        ]
    });

const pivotOptions = (model: CubeGridTestModel) =>
    wrapperOptionGroup({
        label: 'Pivot',
        children: [
            wrapperOption({
                label: 'Summary column',
                propName: 'dimensionDefaults.showSummary',
                control: enumSelect('showPivotSummaries', SUMMARY_COLUMN_OPTIONS)
            }),
            wrapperOption({
                label: 'Collapsible',
                propName: 'dimensionDefaults.collapsible',
                control: switchInput({bind: 'pivotGroupsCollapsible'})
            }),
            wrapperOption({
                label: 'Collapsed label',
                propName: 'dimensionDefaults.showCollapsedLabel',
                info: 'Does not apply with measures outermost.',
                control: switchInput({
                    bind: 'pivotShowCollapsedLabel',
                    disabled: !model.pivotGroupsCollapsible || model.pivotMeasuresOutermost
                })
            }),
            wrapperOption({
                label: 'Empty label',
                propName: 'dimensionDefaults.emptyLabel',
                control: textInput({bind: 'emptyLabel', width: SELECT_WIDTH})
            }),
            ...[0, 1].map(level =>
                wrapperOption({
                    label: `Sort ${startCase(model.pivotBy[level] ?? `level ${level}`)}`,
                    propName: `dimensions[${level}].sortBy`,
                    control: enumSelect(`sortLevel${level}`, SORT_OPTIONS, !model.pivotBy[level])
                })
            ),
            wrapperOption({
                label: 'Measures outermost',
                propName: 'measuresOutermost',
                info: 'Puts measures above the pivot groups, not below.',
                control: switchInput({bind: 'pivotMeasuresOutermost'})
            }),
            wrapperOption({
                label: 'Linked sizing',
                propName: 'linkedSizing',
                info: 'Off sizes each pivot column on its own.',
                control: switchInput({bind: 'linkedPivotSizing'})
            }),
            wrapperOption({
                label: 'Header fit max width',
                propName: 'linkedSizing.headerFitMaxWidth',
                info: '0 or blank sizes for data alone.',
                control: numberInput({
                    bind: 'headerFitMaxWidth',
                    width: 80,
                    min: 0,
                    disabled: !model.linkedPivotSizing
                })
            }),
            wrapperOption({
                label: 'Expand level',
                propName: 'expandLevel',
                control: enumSelect('pivotExpandLevel', EXPAND_LEVEL_OPTIONS)
            })
        ]
    });

const pivotActions = ({cubeGridModel}: CubeGridTestModel) =>
    wrapperOptionGroup({
        label: 'Actions',
        children: [
            wrapperAction({
                icon: Icon.expand(),
                text: 'Expand All Pivot Groups',
                onClick: () => cubeGridModel?.pivotModel.expandAll()
            }),
            wrapperAction({
                icon: Icon.collapse(),
                text: 'Collapse All Pivot Groups',
                onClick: () => cubeGridModel?.pivotModel.collapseAll()
            })
        ]
    });

const SELECT_WIDTH = 150;

function multiSelect(bind: string, options: string[]) {
    return select({bind, options, enableMulti: true, enableClear: false, width: '100%'});
}

function enumSelect(bind: string, options: any[], disabled = false) {
    return select({
        bind,
        options,
        enableFilter: false,
        enableClear: false,
        width: SELECT_WIDTH,
        disabled
    });
}
