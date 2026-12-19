import {button, buttonGroup} from '@xh/hoist/cmp/button';
import {tabContainer, TabContainerModel} from '@xh/hoist/cmp/tab';
import {creates, hoistCmp, HoistModel, managed} from '@xh/hoist/core';
import {segmentedControl} from '@xh/hoist/desktop/cmp/input';
import {panel} from '@xh/hoist/desktop/cmp/panel';
import {Icon} from '@xh/hoist/icon';
import {getTestId} from '@xh/hoist/utils/js';
import {createContainerModelConfig, EXAMPLE_ROUTE} from './SimpleExample';

export const customExample = hoistCmp.factory({
    model: creates(() => CustomExampleModel),

    render({model, testId}) {
        const {detachedTabModel} = model;

        return panel({
            className: 'tb-layout-tabs__child',
            testId,
            tbar: [
                segmentedControl({
                    testId: getTestId(testId, 'segmented-control'),
                    model: detachedTabModel,
                    bind: 'activeTabId',
                    intent: 'primary',
                    options: detachedTabModel.tabs.map(t => ({
                        value: t.id,
                        label: t.title as string,
                        icon: t.icon
                    }))
                }),
                '-',
                buttonGroup({
                    outlined: true,
                    children: [
                        button({
                            testId: getTestId(testId, 'prev-btn'),
                            icon: Icon.angleLeft(),
                            tooltip: 'Previous tab',
                            onClick: () => detachedTabModel.activatePrevTab(true)
                        }),
                        button({
                            testId: getTestId(testId, 'next-btn'),
                            icon: Icon.angleRight(),
                            tooltip: 'Next tab',
                            onClick: () => detachedTabModel.activateNextTab(true)
                        })
                    ]
                })
            ],
            children: tabContainer({
                testId: getTestId(testId, 'tabs'),
                model: detachedTabModel,
                switcher: false
            })
        });
    }
});

class CustomExampleModel extends HoistModel {
    @managed
    detachedTabModel = new TabContainerModel(createContainerModelConfig(`${EXAMPLE_ROUTE}.custom`));
}
