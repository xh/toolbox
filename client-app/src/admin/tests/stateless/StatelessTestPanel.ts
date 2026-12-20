import {refreshButton} from '@xh/hoist/cmp/button';
import {grid} from '@xh/hoist/cmp/grid';
import {creates, hoistCmp} from '@xh/hoist/core';
import {panel} from '@xh/hoist/desktop/cmp/panel';
import {StatelessTestModel} from './StatelessTestModel';

export const StatelessTestPanel = hoistCmp({
    model: creates(StatelessTestModel),

    render() {
        return panel({
            tbar: [refreshButton({text: 'Run checks'})],
            item: grid(),
            mask: 'onLoad'
        });
    }
});
