import {button} from '@xh/hoist/cmp/button';
import {categoryChart} from '@xh/hoist/cmp/chart';
import {select, switchInput} from '@xh/hoist/cmp/input';
import {filler} from '@xh/hoist/cmp/layout';
import {creates, hoistCmp} from '@xh/hoist/core';
import {segmentedControl} from '@xh/hoist/desktop/cmp/input';
import {panel} from '@xh/hoist/desktop/cmp/panel';
import {toolbar, toolbarSep} from '@xh/hoist/desktop/cmp/toolbar';
import {Icon} from '@xh/hoist/icon';
import {wrapper, wrapperOption} from '../../../common/Wrapper';
import {CategoryChartPanelModel} from './CategoryChartPanelModel';

export const categoryChartPanel = hoistCmp.factory({
    model: creates(CategoryChartPanelModel),

    render({model}) {
        return wrapper({
            title: 'Category Chart',
            icon: Icon.chartBar(),
            description: [
                '`CategoryChartModel` draws values over named categories from a `Store`: columns,',
                'bars, lines, areas, a pie or a waterfall. Its config is a short block that names',
                'fields, series and axes, and the model turns it into Highcharts options.',
                '',
                "This example aggregates Toolbox's sample portfolio by sector. The column and bar",
                'views split P&L by fund with `splitBy: "fund"`, stack it, and draw each',
                "sector's return as a line on a second axis. The pie shows gross exposure, and the",
                'waterfall attributes P&L to sectors, with a subtotal of the gains and a net total.',
                '',
                'The view, stacking, split and legend controls change the *config*. Config keys',
                'other than series are fixed once the model is built, so each change builds a new',
                '`CategoryChartModel`. The color control changes one series in place with',
                '`updateSeries()`. The legend items and the "Return line" switch change the',
                "user's *state*, which applies in place and persists across reloads.",
                'Click a point for a toast. The Copy and PNG buttons, and the extra context menu',
                'item, use the public `copyToClipboardAsync()` and `localExportAsync()`.'
            ],
            options: [
                wrapperOption({
                    label: 'Legend',
                    propName: 'CategoryChartConfig.legend',
                    control: select({
                        bind: 'legendPosition',
                        width: 150,
                        enableFilter: false,
                        options: ['top', 'bottom', 'left', 'right']
                    })
                })
            ],
            children: panel({
                height: '70vh',
                width: '90%',
                mask: 'onLoad',
                tbar: tbar(),
                children: categoryChart({model: model.chartModel})
            }),
            links: [
                {
                    url: '$TB/client-app/src/desktop/tabs/components/charts/CategoryChartPanel.ts',
                    notes: 'This example.'
                },
                {
                    url: '$TB/client-app/src/desktop/tabs/components/charts/CategoryChartPanelModel.ts',
                    notes: 'Model with the chart configs.'
                },
                {
                    url: '$TB/client-app/src/desktop/tabs/components/charts/CategoryChartData.ts',
                    notes: 'Aggregates portfolio positions into chart rows.'
                },
                {url: '$HR/cmp/chart/README.md', notes: 'Chart package docs.'},
                {
                    url: '$HR/cmp/chart/CategoryChartModel.ts',
                    notes: 'Hoist model for declarative category charts.'
                },
                {
                    url: '$HR/cmp/chart/CategoryChartTypes.ts',
                    notes: 'Types for the series and chart types of the config.'
                }
            ]
        });
    }
});

const tbar = hoistCmp.factory<CategoryChartPanelModel>(({model}) => {
    const {chartModel, hasStacking, view} = model;
    return toolbar({
        enableOverflowMenu: true,
        children: [
            segmentedControl({
                bind: 'view',
                size: 'compact',
                options: [
                    {label: 'Columns', value: 'columns'},
                    {label: 'Bars', value: 'bars'},
                    {label: 'Pie', value: 'pie'},
                    {label: 'Waterfall', value: 'waterfall'}
                ]
            }),
            toolbarSep(),
            segmentedControl({
                bind: 'stacking',
                size: 'compact',
                disabled: !hasStacking,
                options: [
                    {label: 'Unstacked', value: 'none'},
                    {label: 'Stacked', value: 'normal'},
                    {label: 'Percent', value: 'percent'}
                ]
            }),
            switchInput({bind: 'splitByFund', label: 'Split by fund', disabled: !hasStacking}),
            switchInput({bind: 'colorBySign', label: 'Color by sign', disabled: !hasStacking}),
            switchInput({
                value: model.showReturn,
                onChange: v => model.setShowReturn(v),
                label: 'Return line',
                disabled: !hasStacking
            }),
            filler(),
            button({
                icon: Icon.copy(),
                tooltip: 'Copy chart to the clipboard',
                onClick: () => chartModel.copyToClipboardAsync()
            }),
            button({
                icon: Icon.fileImage(),
                tooltip: 'Download PNG',
                onClick: () => chartModel.localExportAsync(`sector-${view}`, 'png')
            }),
            button({
                text: 'Restore defaults',
                icon: Icon.reset(),
                onClick: () => chartModel.restoreDefaults()
            })
        ]
    });
});
