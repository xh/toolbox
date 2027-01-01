import {dataView} from '@xh/hoist/cmp/dataview';
import {creates, hoistCmp} from '@xh/hoist/core';
import {slider} from '@xh/hoist/desktop/cmp/input';
import {Icon} from '@xh/hoist/icon';
import {wrapperOption} from '../../../desktop/common/Wrapper';
import {testPanel} from '../common/TestPanel';
import {DataViewTestModel} from './DataViewTestModel';
import './DataViewTestPanel.scss';

export const dataViewTestPanel = hoistCmp.factory({
    displayName: 'DataViewTestPanel',
    model: creates(DataViewTestModel),

    render({model}) {
        const {dataViewModel} = model;
        return testPanel({
            title: 'DataView',
            icon: Icon.list(),
            intro: INTRO,
            className: 'tb-data-view-test',
            options: [
                wrapperOption({
                    label: 'Item height',
                    propName: 'DataViewConfig.itemHeight',
                    stacked: true,
                    control: slider({
                        bind: 'itemHeight',
                        model: dataViewModel,
                        min: 0,
                        max: 100,
                        labelStepSize: 20
                    })
                }),
                wrapperOption({
                    label: 'Group row height',
                    propName: 'DataViewConfig.groupRowHeight',
                    stacked: true,
                    control: slider({
                        bind: 'groupRowHeight',
                        model: dataViewModel,
                        min: 0,
                        max: 100,
                        labelStepSize: 20
                    })
                })
            ],
            children: dataView({model: dataViewModel})
        });
    }
});

const INTRO = [
    'Tests live changes to `itemHeight` and `groupRowHeight` on a grouped `DataView`.',
    '',
    'Drag each slider. The rows should resize as you drag.'
];
