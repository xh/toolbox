import {hoistCmp} from '@xh/hoist/core';
import {jsonInput} from '@xh/hoist/desktop/cmp/input';
import {panel} from '@xh/hoist/desktop/cmp/panel';
import {Icon} from '@xh/hoist/icon';

/** Side panel for the column filter tests. Shows the `filterJson` of the model in context. */
export const filterJsonPanel = hoistCmp.factory({
    displayName: 'FilterJsonPanel',

    render() {
        return panel({
            title: 'Filter as JSON',
            icon: Icon.json(),
            compactHeader: true,
            modelConfig: {side: 'right', defaultSize: 500},
            children: jsonInput({
                flex: 1,
                width: '100%',
                readonly: true,
                showCopyButton: true,
                bind: 'filterJson'
            })
        });
    }
});
