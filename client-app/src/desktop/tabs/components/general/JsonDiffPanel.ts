import {select} from '@xh/hoist/cmp/input';
import {JsonDiffModel} from '@xh/hoist/cmp/jsondiff';
import type {JsonDiffSource} from '@xh/hoist/cmp/jsondiff';
import {creates, hoistCmp, HoistModel, managed} from '@xh/hoist/core';
import {jsonDiff} from '@xh/hoist/desktop/cmp/jsondiff';
import {panel} from '@xh/hoist/desktop/cmp/panel';
import {Icon} from '@xh/hoist/icon';
import {bindable} from '@xh/hoist/mobx';
import {wrapper, wrapperOption} from '../../../common/Wrapper';

export const jsonDiffPanel = hoistCmp.factory({
    displayName: 'JsonDiffPanel',
    model: creates(() => JsonDiffPanelModel),

    render() {
        return wrapper({
            title: 'JsonDiff',
            icon: Icon.diff(),
            description: [
                'A `JsonDiff` compares two or more JSON values and shows where they differ. Its',
                '**Tree** mode shows a tree grid with a row per property and a column per value.',
                'Its **Text** mode shows the values side by side as formatted JSON, with changed',
                'lines highlighted. Past two values, each one shows its changes from the first.',
                '',
                'The comparison is structural. The order of keys in an object never counts as a',
                'difference. Array elements are matched by value, or by an identifying property',
                'such as `colId` or `id`, so an inserted element does not shift every element',
                'after it.',
                '',
                'The desktop `ViewManager` menu uses it to show the unsaved changes to a view.'
            ],
            links: [
                {
                    url: '$TB/client-app/src/desktop/tabs/components/general/JsonDiffPanel.ts',
                    notes: 'This example.'
                },
                {url: '$HR/cmp/jsondiff/README.md', text: 'JsonDiff docs'},
                {url: '$HR/desktop/cmp/jsondiff/JsonDiff.ts', notes: 'Hoist component.'},
                {url: '$HR/cmp/jsondiff/JsonDiffModel.ts', notes: 'Hoist model.'},
                {url: '$HR/cmp/jsondiff/JsonDiffUtils.ts', notes: 'Comparison functions.'}
            ],
            options: wrapperOption({
                label: 'Values',
                control: select({
                    bind: 'exampleName',
                    options: Object.keys(EXAMPLES),
                    enableFilter: false
                })
            }),
            children: panel({
                title: 'JSON Diff',
                icon: Icon.diff(),
                width: 900,
                height: 560,
                children: jsonDiff()
            })
        });
    }
});

class JsonDiffPanelModel extends HoistModel {
    @bindable accessor exampleName: string = 'Saved view vs. unsaved changes';

    @managed
    jsonDiffModel = new JsonDiffModel();

    constructor() {
        super();
        this.addReaction({
            track: () => this.exampleName,
            run: name => (this.jsonDiffModel.sources = EXAMPLES[name]),
            fireImmediately: true
        });
    }
}

const SAVED_VIEW = {
        grid: {
            columns: [
                {colId: 'company', width: 220},
                {colId: 'city', width: 140},
                {colId: 'trade_volume', width: 110},
                {colId: 'profit_loss', width: 110, hidden: true}
            ],
            sortBy: ['company|asc'],
            groupBy: ['city']
        },
        filter: {field: 'city', op: '=', value: ['Boston', 'Chicago']},
        dateRange: 'ytd'
    },
    EXAMPLES: Record<string, JsonDiffSource[]> = {
        'Saved view vs. unsaved changes': [
            {label: 'Saved', value: SAVED_VIEW},
            {
                label: 'Current',
                value: {
                    grid: {
                        columns: [
                            {colId: 'company', width: 260},
                            {colId: 'trade_volume', width: 110},
                            {colId: 'city', width: 140},
                            {colId: 'profit_loss', width: 110},
                            {colId: 'trade_date', width: 100}
                        ],
                        sortBy: ['profit_loss|desc', 'company|asc'],
                        groupBy: []
                    },
                    filter: {field: 'city', op: '=', value: ['Boston', 'Chicago', 'Denver']},
                    dateRange: 'ytd'
                }
            }
        ],
        'Config across three environments': [
            {
                label: 'Development',
                value: {
                    enabled: true,
                    maxRows: 50000,
                    logData: true,
                    levels: [
                        {username: '*', category: '*', severity: 'INFO'},
                        {username: '*', category: 'Fetch', severity: 'DEBUG'}
                    ]
                }
            },
            {
                label: 'UAT',
                value: {
                    enabled: true,
                    maxRows: 50000,
                    logData: false,
                    levels: [{username: '*', category: '*', severity: 'INFO'}]
                }
            },
            {
                label: 'Production',
                value: {
                    enabled: true,
                    maxRows: 25000,
                    logData: false,
                    levels: [{username: '*', category: '*', severity: 'WARN'}],
                    maxDataLength: 2000
                }
            }
        ],
        'No differences': [
            {label: 'Left', value: {a: 1, b: {c: [1, 2, 3]}}},
            {label: 'Right', value: {b: {c: [1, 2, 3]}, a: 1}}
        ]
    };
