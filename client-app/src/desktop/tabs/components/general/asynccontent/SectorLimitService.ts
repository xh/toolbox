import type {InitContext} from '@xh/hoist/core';
import {HoistService, XH} from '@xh/hoist/core';
import {wait} from '@xh/hoist/promise';
import {groupBy, map, orderBy, sumBy, take} from 'lodash';

declare module '@xh/hoist/core' {
    export interface XHApi {
        /** Installed by the AsyncContent example when its view first shows. Undefined until then. */
        sectorLimitService: SectorLimitService;
    }
}

export interface SectorLimit {
    sector: string;
    exposure: number;
    limit: number;
}

/** Example of a service that one view needs, so the app does not install it at startup. */
export class SectorLimitService extends HoistService {
    static instance: SectorLimitService;

    limits: SectorLimit[];

    override async initAsync({span}: InitContext) {
        // Stands in for a slow startup, so that the mask is visible.
        await wait(1500);
        const positions = await XH.portfolioService.getPricedRawPositionsAsync({span}),
            sectors = map(groupBy(positions, 'sector'), (rows, sector) => ({
                sector,
                exposure: sumBy(rows, it => Math.abs(it.mktVal))
            })),
            top = take(orderBy(sectors, 'exposure', 'desc'), 5),
            limit = top[0].exposure * 0.95;
        this.limits = top.map(it => ({...it, limit}));
    }
}
