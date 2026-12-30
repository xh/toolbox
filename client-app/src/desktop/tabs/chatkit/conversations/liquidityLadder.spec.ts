// The liquidity ladder is the app's own catalog component. These check that the catalog accepts
// its schema, that it refuses what the schema cannot, and that the figures the page's replies
// quote match what the ladder shows at each rate.
import {ChatUiCatalog} from '@xh/hoist-chat-kit/genui';
import {describe, expect, it} from 'vitest';
import {createLadder} from './appComponentsDemo';
import {getLiquidity, liquidityLadderSpec} from './liquidityLadder';

const catalog = new ChatUiCatalog({components: [liquidityLadderSpec]});

describe('Liquidity ladder', () => {
    it('accepts the props the page sends', () => {
        expect(catalog.validate('liquidityLadder', createLadder(0.2))).toEqual([]);
    });

    it('refuses a rate it does not offer, and a symbol listed twice', () => {
        const props = createLadder(0.2);
        expect(catalog.validate('liquidityLadder', {...props, participation: 0.5})).not.toEqual([]);

        const twice = {...props, positions: [...props.positions, props.positions[0]]};
        expect(catalog.validate('liquidityLadder', twice)).toEqual([
            'positions: ALRM is listed more than once'
        ]);
    });

    it.each([
        [0.1, 5, 'ASUR'],
        [0.2, 3, 'ASUR'],
        [0.3, 1, 'ASUR']
    ])(
        'at %s of volume, %s names take longer than five days, %s the slowest',
        (rate, slow, first) => {
            const {rows, horizon} = getLiquidity(createLadder(rate));
            expect(rows.filter(it => it.days > horizon).length).toBe(slow);
            expect(rows[0].symbol).toBe(first);
        }
    );

    it('counts part of each slow name in the share sold by the horizon', () => {
        const {inOneDay, inHorizon} = getLiquidity({
            participation: 0.2,
            horizonDays: 5,
            positions: [
                {symbol: 'A', marketValue: 50, shares: 100, adv: 500},
                {symbol: 'B', marketValue: 50, shares: 1000, adv: 500}
            ]
        });
        // A sells in 1 day. B takes 10 days, so a tenth of it sells each day.
        expect(inOneDay).toBeCloseTo(0.55);
        expect(inHorizon).toBeCloseTo(0.75);
    });

    it('shows the default rate while a rate streams in cut short', () => {
        expect(getLiquidity({...createLadder(0.2), participation: 0}).rate).toBe(0.2);
    });
});
