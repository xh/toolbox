import {propertyTable} from '@xh/hoist/cmp/propertytable';
import type {HoistProps} from '@xh/hoist/core';
import {hoistCmp} from '@xh/hoist/core';
import {fmtMillions, fmtTime} from '@xh/hoist/format';

export interface SectorDetailsProps extends HoistProps {
    sector: string;
    positions: number;
    mktVal: number;
    pnl: number;
    asOf: Date;
}

/** Read-only details for one sector, shown in a popover. */
export const sectorDetails = hoistCmp.factory<SectorDetailsProps>({
    displayName: 'SectorDetails',
    model: false,
    render({positions, mktVal, pnl, asOf}) {
        return propertyTable({
            padding: true,
            width: 260,
            valueAlign: 'right',
            entries: [
                {label: 'Positions', value: positions},
                {label: 'Market value', value: fmtMillions(mktVal, {precision: 1, label: true})},
                {
                    label: 'P&L',
                    value: fmtMillions(pnl, {precision: 1, label: true, colorSpec: true})
                },
                {label: 'As of', value: fmtTime(asOf, 'h:mm:ss a')}
            ]
        });
    }
});
