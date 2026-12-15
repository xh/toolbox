import {button} from '@xh/hoist/cmp/button';
import {timeSeriesChart} from '@xh/hoist/cmp/chart';
import {filler} from '@xh/hoist/cmp/layout';
import {select, switchInput} from '@xh/hoist/cmp/input';
import {creates, hoistCmp} from '@xh/hoist/core';
import {picker} from '@xh/hoist/desktop/cmp/input';
import {panel} from '@xh/hoist/desktop/cmp/panel';
import {toolbar} from '@xh/hoist/desktop/cmp/toolbar';
import {Icon} from '@xh/hoist/icon';
import {wrapper, wrapperOption, wrapperOptionGroup} from '../../../common/Wrapper';
import {TimeSeriesChartPanelModel} from './TimeSeriesChartPanelModel';

export const timeSeriesChartPanel = hoistCmp.factory({
    model: creates(TimeSeriesChartPanelModel),

    render({model}) {
        const {chartModel} = model;
        return wrapper({
            title: 'Time Series Chart',
            icon: Icon.chartArea(),
            description: [
                '`TimeSeriesChartModel` draws values over time from a `Store`, using Highcharts',
                'Stock. Its config names panes, axes, series and annotations, and the model turns',
                'it into Highcharts options.',
                '',
                'This example loads daily prices for the chosen symbols. One series spec with',
                '`splitBy: "symbol"` draws a line per symbol, and a second draws stacked volume in',
                'its own pane.',
                '',
                "Rebase, the navigator, the range buttons and the legend set the user's *state*,",
                'which applies in place. Range, rebase and visibility persist across reloads, and',
                '"Restore defaults" clears them all. The other Playground options change the',
                '*config*, so each builds a new `TimeSeriesChartModel`, which restores the',
                'persisted state. Click a point for a toast.'
            ],
            options: wrapperOptionGroup({
                label: 'Playground',
                info: 'Drives the chart. State applies in place, config builds a new model.',
                icon: Icon.experiment(),
                intent: 'primary',
                children: [
                    wrapperOption({
                        label: 'Rebase',
                        propName: 'TimeSeriesChartModel.rebase',
                        control: select({
                            model: chartModel,
                            bind: 'rebase',
                            width: 150,
                            enableFilter: false,
                            options: [
                                {label: 'Off', value: null},
                                {label: '%', value: 'percent'},
                                {label: 'Index 100', value: 'index100'}
                            ]
                        }),
                        info: 'User state. Applies in place, and persists.'
                    }),
                    wrapperOption({
                        label: 'Navigator',
                        propName: 'TimeSeriesChartModel.showNavigator',
                        control: switchInput({model: chartModel, bind: 'showNavigator'}),
                        info: 'User state. Applies in place, and persists.'
                    }),
                    wrapperOption({
                        label: 'Collapse gaps',
                        propName: 'TimeSeriesChartConfig.collapseGaps',
                        control: switchInput({bind: 'collapseGaps'}),
                        info: 'Close weekend gaps, so trading days sit evenly.'
                    }),
                    wrapperOption({
                        label: 'Rebase from',
                        propName: 'TimeSeriesChartConfig.rebaseFrom',
                        control: select({
                            bind: 'rebaseFrom',
                            width: 150,
                            enableFilter: false,
                            options: [
                                {label: 'Visible start', value: 'visibleStart'},
                                {
                                    label: 'Start of year',
                                    value: `${new Date().getFullYear()}-01-01`
                                }
                            ]
                        }),
                        info: 'The base point of a rebase, when one is on.'
                    }),
                    wrapperOption({
                        label: 'Legend',
                        propName: 'TimeSeriesChartConfig.legend',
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
                children: timeSeriesChart({model: model.chartModel})
            }),
            links: [
                {
                    url: '$TB/client-app/src/desktop/tabs/components/charts/TimeSeriesChartPanel.ts',
                    notes: 'This example.'
                },
                {
                    url: '$TB/client-app/src/desktop/tabs/components/charts/TimeSeriesChartPanelModel.ts',
                    notes: 'Model with the chart config.'
                },
                {url: '$HR/cmp/chart/README.md', notes: 'Chart package docs.'},
                {
                    url: '$HR/cmp/chart/TimeSeriesChartModel.ts',
                    notes: 'Hoist model for declarative time series charts.'
                },
                {
                    url: '$HR/cmp/chart/TimeSeriesChartTypes.ts',
                    notes: 'Types for the series, panes, axes and annotations of the config.'
                }
            ]
        });
    }
});

const tbar = hoistCmp.factory<TimeSeriesChartPanelModel>(({model}) => {
    const {chartModel} = model;
    return toolbar({
        children: [
            picker({
                bind: 'currentSymbols',
                options: model.symbols,
                enableMulti: true,
                enableSelectAll: true,
                displayNoun: 'symbol',
                buttonProps: {icon: Icon.chartLine()},
                placeholder: 'Symbols...',
                width: 200
            }),
            filler(),
            button({
                text: 'Restore defaults',
                icon: Icon.reset(),
                onClick: () => chartModel.restoreDefaults()
            })
        ]
    });
});
