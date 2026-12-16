import {button} from '@xh/hoist/cmp/button';
import {categoryChart} from '@xh/hoist/cmp/chart';
import {select, switchInput} from '@xh/hoist/cmp/input';
import {filler} from '@xh/hoist/cmp/layout';
import {creates, hoistCmp} from '@xh/hoist/core';
import {panel} from '@xh/hoist/desktop/cmp/panel';
import {toolbar} from '@xh/hoist/desktop/cmp/toolbar';
import {Icon} from '@xh/hoist/icon';
import {wrapper, wrapperOption, wrapperOptionGroup} from '../../../common/Wrapper';
import {CategoryChartPanelModel} from './CategoryChartPanelModel';

export const categoryChartPanel = hoistCmp.factory({
    model: creates(CategoryChartPanelModel),

    render({model}) {
        const {hasStacking, view} = model;
        return wrapper({
            title: 'Category Chart',
            icon: Icon.chartBar(),
            description: [
                '`CategoryChartModel` draws values over named categories from a `Store`: columns,',
                'bars, lines, areas, a pie or a waterfall. Its config names fields, series and',
                'axes, and the model turns it into Highcharts options.',
                '',
                "This example charts Toolbox's sample portfolio by sector. Config options build a",
                "new model. The legend and the return line set the user's *state*, which applies",
                'in place and persists. Click a point for a toast.'
            ],
            options: wrapperOptionGroup({
                label: 'Playground',
                info: 'Drives the chart. Config options build a new model, state applies in place.',
                icon: Icon.experiment(),
                intent: 'primary',
                children: [
                    wrapperOption({
                        label: 'View',
                        propName: 'CategoryChartConfig.type',
                        control: select({
                            bind: 'view',
                            width: 150,
                            enableFilter: false,
                            options: [
                                {label: 'Columns', value: 'columns'},
                                {label: 'Bars', value: 'bars'},
                                {label: 'Pie', value: 'pie'},
                                {label: 'Waterfall', value: 'waterfall'}
                            ]
                        })
                    }),
                    wrapperOption({
                        omit: !hasStacking,
                        label: 'Stacking',
                        propName: 'CategoryChartConfig.stacking',
                        control: select({
                            bind: 'stacking',
                            width: 150,
                            enableFilter: false,
                            options: [
                                {label: 'Unstacked', value: 'none'},
                                {label: 'Stacked', value: 'normal'},
                                {label: 'Percent', value: 'percent'}
                            ]
                        })
                    }),
                    wrapperOption({
                        omit: !hasStacking,
                        label: 'Split by fund',
                        propName: 'CategorySeriesSpec.splitBy',
                        control: switchInput({bind: 'splitByFund'}),
                        info: 'One series per fund, from one series spec.'
                    }),
                    wrapperOption({
                        omit: !hasStacking,
                        label: 'Color by sign',
                        propName: 'CategorySeriesSpec.colorBy',
                        control: switchInput({bind: 'colorBySign'}),
                        info: 'Changes the live series in place, with updateSeries().'
                    }),
                    wrapperOption({
                        omit: !hasStacking,
                        label: 'Return line',
                        control: switchInput({
                            value: model.showReturn,
                            onChange: v => model.setShowReturn(v)
                        }),
                        info: 'User state, set with showSeries() and hideSeries(). Persists.'
                    }),
                    wrapperOption({
                        omit: view !== 'pie',
                        label: 'Category colors',
                        propName: 'CategoryChartConfig.categoryColors',
                        control: switchInput({bind: 'useCategoryColors'}),
                        info: 'Shades of one blue, by sector, set with categoryColors.'
                    }),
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
                ]
            }),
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
    const {chartModel, view} = model;
    return toolbar({
        children: [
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
