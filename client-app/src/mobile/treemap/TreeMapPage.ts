import {creates, hoistCmp} from '@xh/hoist/core';
import {select} from '@xh/hoist/cmp/input';
import {segmentedControl} from '@xh/hoist/mobile/cmp/input';
import {panel} from '@xh/hoist/mobile/cmp/panel';
import {splitTreeMap, treeMap} from '@xh/hoist/cmp/treemap';
import {Icon} from '@xh/hoist/icon';
import {exampleOption, exampleScreen} from '../cmp/example/ExampleScreen';
import {TreeMapPageModel} from './TreeMapPageModel';

export const treeMapPage = hoistCmp.factory({
    model: creates(TreeMapPageModel),
    render({model}) {
        return exampleScreen({
            title: 'TreeMap',
            icon: Icon.treeMap(),
            description: [
                '`TreeMap` renders hierarchical data as nested, sized tiles via Highcharts.',
                '`SplitTreeMap` pairs two maps to contrast positive and negative groups.'
            ],
            options: [
                exampleOption({
                    label: 'Type',
                    control: segmentedControl({
                        model,
                        bind: 'type',
                        fill: false,
                        options: [
                            {value: 'treeMap', label: 'Simple'},
                            {value: 'splitTreeMap', label: 'Split'}
                        ]
                    })
                }),
                exampleOption({
                    label: 'Color mode',
                    control: segmentedControl({
                        model,
                        bind: 'colorMode',
                        fill: false,
                        options: [
                            {value: 'linear', label: 'Linear'},
                            {value: 'wash', label: 'Wash'},
                            {value: 'none', label: 'None'}
                        ]
                    })
                }),
                exampleOption({
                    label: 'Tiling',
                    control: select({
                        width: 150,
                        model,
                        bind: 'algorithm',
                        enableFilter: false,
                        hideSelectedOptionCheck: true,
                        options: [
                            {value: 'squarified', label: 'Squarified'},
                            {value: 'sliceAndDice', label: 'Slice & Dice'},
                            {value: 'stripes', label: 'Stripes'},
                            {value: 'strip', label: 'Strip'}
                        ]
                    })
                })
            ],
            links: [
                {url: '$TB/client-app/src/mobile/treemap/TreeMapPage.ts', notes: 'This example.'},
                {
                    url: '$HR/cmp/treemap/TreeMapModel.ts',
                    text: 'TreeMapModel',
                    notes: 'Config for the map; SplitTreeMap composes two.'
                },
                {
                    url: 'https://api.highcharts.com/highcharts/',
                    text: 'Highcharts API',
                    notes: 'Underlying treemap series config.'
                }
            ],
            children: panel({
                mask: 'onLoad',
                children: model.type === 'treeMap' ? treeMap() : splitTreeMap()
            })
        });
    }
});
