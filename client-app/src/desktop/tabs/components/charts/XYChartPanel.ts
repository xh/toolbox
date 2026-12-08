import {button} from '@xh/hoist/cmp/button';
import {xyChart} from '@xh/hoist/cmp/chart';
import {select, switchInput} from '@xh/hoist/cmp/input';
import {filler} from '@xh/hoist/cmp/layout';
import {creates, hoistCmp} from '@xh/hoist/core';
import {panel} from '@xh/hoist/desktop/cmp/panel';
import {toolbar} from '@xh/hoist/desktop/cmp/toolbar';
import {Icon} from '@xh/hoist/icon';
import {wrapper, wrapperOption, wrapperOptionGroup} from '../../../common/Wrapper';
import {XYChartPanelModel} from './XYChartPanelModel';

export const xyChartPanel = hoistCmp.factory({
    model: creates(XYChartPanelModel),

    render({model}) {
        const {view} = model,
            isDaily = view === 'daily';
        return wrapper({
            title: 'XY Chart',
            icon: Icon.chartLine(),
            description: [
                '`XYChartModel` draws scatter, bubble and line charts of one value against another',
                'from a `Store`. Each row is one point, and rows never merge. The x axis holds',
                'numbers or dates.',
                '',
                "This example plots Toolbox's sample portfolio and its daily prices, with one",
                'series per sector, region or symbol.',
                '',
                'Drag to zoom on both axes. "Sample rows" loads a random half of the rows, in a',
                'new order, and the chart replaces its points. The Playground options change the',
                '*config*, so each builds a new `XYChartModel`. Click a point for a toast.'
            ],
            options: wrapperOptionGroup({
                label: 'Playground',
                info: 'Drives the chart. Each option builds a new model, except the fitted line.',
                icon: Icon.experiment(),
                intent: 'primary',
                children: [
                    wrapperOption({
                        label: 'View',
                        control: select({
                            bind: 'view',
                            width: 150,
                            enableFilter: false,
                            options: [
                                {label: 'Scatter', value: 'riskReturn'},
                                {label: 'Bubble', value: 'bubble'},
                                {label: 'Daily change', value: 'daily'}
                            ]
                        }),
                        info: 'Return against exposure, P&L sized by exposure, or prices by date.'
                    }),
                    wrapperOption({
                        omit: isDaily,
                        label: 'Labels',
                        propName: 'XYSeriesSpec.showLabels',
                        control: switchInput({bind: 'showLabels'}),
                        info: 'Label each point from labelField. Labels that overlap are hidden.'
                    }),
                    wrapperOption({
                        omit: view !== 'riskReturn',
                        label: 'Log x',
                        propName: 'XAxisSpec.type',
                        control: switchInput({bind: 'logX'}),
                        info: "type: 'logarithmic'. Rows at or below zero are skipped, with a warning."
                    }),
                    wrapperOption({
                        omit: view !== 'riskReturn',
                        label: 'Fitted line',
                        control: switchInput({bind: 'showFit'}),
                        info: 'A line series, added and removed in place with addSeries() and removeSeries().'
                    })
                ]
            }),
            children: panel({
                height: '70vh',
                width: '90%',
                mask: 'onLoad',
                tbar: tbar(),
                children: xyChart({model: model.chartModel})
            }),
            links: [
                {
                    url: '$TB/client-app/src/desktop/tabs/components/charts/XYChartPanel.ts',
                    notes: 'This example.'
                },
                {
                    url: '$TB/client-app/src/desktop/tabs/components/charts/XYChartPanelModel.ts',
                    notes: 'Model with the chart configs.'
                },
                {
                    url: '$TB/client-app/src/desktop/tabs/components/charts/XYChartData.ts',
                    notes: 'Aggregates positions and prices into chart rows.'
                },
                {url: '$HR/cmp/chart/README.md', notes: 'Chart package docs.'},
                {
                    url: '$HR/cmp/chart/XYChartModel.ts',
                    notes: 'Hoist model for declarative XY charts.'
                },
                {
                    url: '$HR/cmp/chart/XYChartTypes.ts',
                    notes: 'Types for the series and axes of the config.'
                }
            ]
        });
    }
});

const tbar = hoistCmp.factory<XYChartPanelModel>(({model}) => {
    const {chartModel} = model;
    return toolbar({
        children: [
            filler(),
            button({
                text: 'Sample rows',
                icon: Icon.random(),
                onClick: () => model.sampleRows()
            }),
            button({
                text: 'Reload',
                icon: Icon.refresh(),
                onClick: () => model.refreshAsync()
            }),
            button({
                text: 'Reset zoom',
                icon: Icon.zoomOut(),
                onClick: () => chartModel.resetZoom()
            }),
            button({
                text: 'Restore defaults',
                icon: Icon.reset(),
                onClick: () => chartModel.restoreDefaults()
            })
        ]
    });
});
