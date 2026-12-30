import {statCard} from '@xh/hoist/cmp/statcard';
import type {HoistProps} from '@xh/hoist/core';
import {hoistCmp} from '@xh/hoist/core';
import {fmtMillions} from '@xh/hoist/format';

export interface SectorCardViewProps extends HoistProps {
    sector: string;
    pnl: number;
}

/** A view that takes props from its host. */
export const sectorCardView = hoistCmp.factory<SectorCardViewProps>({
    displayName: 'SectorCardView',
    model: false,
    render({sector, pnl}) {
        return statCard({
            flex: 1,
            title: sector,
            value: fmtMillions(pnl, {precision: 1, label: true, colorSpec: true}),
            detail: 'P&L'
        });
    }
});
