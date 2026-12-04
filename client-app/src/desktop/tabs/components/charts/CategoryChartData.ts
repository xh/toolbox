import type {CallContextLike, PlainObject} from '@xh/hoist/core';
import {XH} from '@xh/hoist/core';
import type {FieldSpec} from '@xh/hoist/data';
import {groupBy, map, orderBy, partition, sumBy} from 'lodash';

/**
 * Store fields for the category examples. One store holds three kinds of row, and each series
 * reads only the rows that carry a number in its field:
 *  - one row per sector, with its P&L, gross exposure and return.
 *  - one row per sector and fund, with that fund's P&L in the sector.
 *  - one row per step of the P&L attribution waterfall.
 */
export const SECTOR_FIELDS: FieldSpec[] = [
    {name: 'sector', type: 'string', displayName: 'Sector'},
    {name: 'fund', type: 'string', displayName: 'Fund'},
    {name: 'pnl', type: 'number', displayName: 'P&L'},
    {name: 'fundPnl', type: 'number', displayName: 'Fund P&L'},
    {name: 'grossMktVal', type: 'number', displayName: 'Gross Exposure'},
    {name: 'sectorReturn', type: 'number', displayName: 'Return'},
    {name: 'step', type: 'string', displayName: 'Step'},
    {name: 'contribution', type: 'number', displayName: 'P&L'},
    {name: 'isSubtotal', type: 'bool'},
    {name: 'isTotal', type: 'bool'}
];

/**
 * Load Toolbox's sample portfolio and aggregate its positions into rows for a
 * `CategoryChartModel` store. The chart model partitions rows into series but never aggregates
 * them, so the totals are computed here.
 */
export async function loadSectorRowsAsync(ctx: CallContextLike): Promise<PlainObject[]> {
    const positions = await XH.portfolioService.getPricedRawPositionsAsync(ctx),
        sectors = orderBy(
            map(groupBy(positions, 'sector'), (rows, sector) => {
                const pnl = sumBy(rows, 'pnl'),
                    grossMktVal = sumBy(rows, it => Math.abs(it.mktVal));
                return {
                    sector,
                    pnl,
                    grossMktVal,
                    sectorReturn: grossMktVal ? pnl / grossMktVal : null
                };
            }),
            'pnl',
            'desc'
        ),
        fundRows = sectors.flatMap(({sector}) =>
            map(
                groupBy(
                    positions.filter(it => it.sector === sector),
                    'fund'
                ),
                (rows, fund) => ({sector, fund, fundPnl: sumBy(rows, 'pnl')})
            )
        );

    // The attribution: gains, a subtotal of the gains, then losses and the net total.
    const [gains, losses] = partition(sectors, it => it.pnl >= 0),
        waterfall = [
            ...gains.map(it => ({step: it.sector, contribution: it.pnl})),
            {step: 'Gains', isSubtotal: true},
            ...losses.map(it => ({step: it.sector, contribution: it.pnl})),
            {step: 'Net P&L', isTotal: true}
        ];

    return [...sectors, ...fundRows, ...waterfall];
}
