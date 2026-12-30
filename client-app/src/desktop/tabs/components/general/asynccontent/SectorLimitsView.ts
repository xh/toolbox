import {vbox} from '@xh/hoist/cmp/layout';
import {progressBar} from '@xh/hoist/cmp/progressbar';
import type {Intent} from '@xh/hoist/core';
import {hoistCmp, XH} from '@xh/hoist/core';
import {fmtPercent} from '@xh/hoist/format';

/** Reads a service that is sure to be installed, because `asyncContent` installs it first. */
export const sectorLimitsView = hoistCmp.factory({
    displayName: 'SectorLimitsView',
    model: false,
    render() {
        return vbox({
            flex: 1,
            justifyContent: 'center',
            gap: true,
            children: XH.sectorLimitService.limits.map(({sector, exposure, limit}) => {
                const used = exposure / limit,
                    intent: Intent = used > 1 ? 'danger' : used > 0.9 ? 'warning' : 'success';
                return progressBar({
                    key: sector,
                    label: sector,
                    value: exposure,
                    max: limit,
                    intent,
                    valueRenderer: () =>
                        `${fmtPercent(used, {precision: 0, asHtml: true})} of limit`
                });
            })
        });
    }
});
