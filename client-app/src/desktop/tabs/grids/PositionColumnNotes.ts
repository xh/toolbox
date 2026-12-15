import {box, code, div} from '@xh/hoist/cmp/layout';
import {propertyTable} from '@xh/hoist/cmp/propertytable';
import {text} from '@xh/hoist/cmp/text';
import type {HoistProps} from '@xh/hoist/core';
import {hoistCmp} from '@xh/hoist/core';
import {panel} from '@xh/hoist/desktop/cmp/panel';
import {Icon} from '@xh/hoist/icon';
import {toolboxLink} from '../../../core/cmp/ToolboxLink';

/**
 * Collapsible panel listing the aggregator behind each column of {@link createPositionCube}.
 * Shared by the Cube Grid Aggregators and Performance examples.
 */
export const positionColumnNotes = hoistCmp.factory<PositionColumnNotesProps>({
    render({defaultCollapsed = false}) {
        return panel({
            title: 'Columns',
            icon: Icon.info(),
            compactHeader: true,
            modelConfig: {side: 'bottom', defaultSize: 300, collapsible: true, defaultCollapsed},
            children: box({
                overflowY: 'auto',
                padding: 8,
                children: propertyTable({
                    entries: COLUMN_NOTES.map(([label, aggregator, url, notes]) => ({
                        label,
                        value: div(
                            code(toolboxLink({url, text: aggregator})),
                            text({type: 'description', children: notes})
                        )
                    })),
                    columns: 2,
                    fillOrder: 'columns',
                    dividers: true,
                    size: 'compact'
                })
            })
        });
    }
});

interface PositionColumnNotesProps extends HoistProps {
    /** True to start the panel collapsed. */
    defaultCollapsed?: boolean;
}

const AGGREGATORS = '$HR/data/cube/aggregate',
    TB_GRIDS = '$TB/client-app/src/desktop/tabs/grids';

// Column, aggregator and what it shows.
const COLUMN_NOTES = [
    [
        '# Pos',
        'LEAF_COUNT',
        `${AGGREGATORS}/LeafCountAggregator.ts`,
        'Number of positions beneath the row.'
    ],
    [
        'Mkt Val',
        'SUM',
        `${AGGREGATORS}/SumAggregator.ts`,
        'Total market value, skipping nulls. SUM_STRICT shows null if any value is null.'
    ],
    ['P&L', 'SUM', `${AGGREGATORS}/SumAggregator.ts`, 'Total P&L.'],
    [
        'Avg P&L',
        'AVG',
        `${AGGREGATORS}/AverageAggregator.ts`,
        "Mean P&L per position, built from each child's running total and count."
    ],
    [
        'Last Trade',
        'MAX',
        `${AGGREGATORS}/MaxAggregator.ts`,
        'Time of the latest order beneath the row.'
    ],
    [
        'Return',
        "WeightedAverageAggregator('mktVal', {absolute: true})",
        `${AGGREGATORS}/WeightedAverageAggregator.ts`,
        'P&L over the size of market value, so short positions add weight.'
    ],
    [
        'Top Long',
        "MaxByAggregator('mktVal')",
        `${AGGREGATORS}/MaxByAggregator.ts`,
        'Symbol of the position with the greatest market value.'
    ],
    [
        'Top Short',
        "MinByAggregator('mktVal')",
        `${AGGREGATORS}/MinByAggregator.ts`,
        'Symbol of the position with the least market value.'
    ],
    [
        'Fund NAV',
        "KeyedUniqueAggregator({keyFields: ['fund'], acrossKeys: 'SUM'})",
        `${AGGREGATORS}/KeyedUniqueAggregator.ts`,
        'Each fund counts once. A row above a fund sums the funds it holds.'
    ],
    [
        'Fund Manager',
        "KeyedUniqueAggregator({keyFields: ['fund'], useNonStructuralKey: true})",
        `${AGGREGATORS}/KeyedUniqueAggregator.ts`,
        'Shows on any row whose positions are all in one fund.'
    ],
    [
        'YTD RoR',
        'EXTERNAL',
        `${AGGREGATORS}/ExternalAggregator.ts`,
        'Reported for the firm, each fund, trader and sleeve. Null on other groups.'
    ],
    [
        'Hit Rate',
        'HitRateAggregator',
        `${TB_GRIDS}/PositionCube.ts`,
        'Custom - share of positions with a positive P&L.'
    ]
];
