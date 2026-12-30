import {button, buttonGroup} from '@xh/hoist/cmp/button';
import {tabContainer, TabContainerModel} from '@xh/hoist/cmp/tab';
import {creates, hoistCmp, HoistModel, managed} from '@xh/hoist/core';
import {segmentedControl} from '@xh/hoist/desktop/cmp/input';
import {panel} from '@xh/hoist/desktop/cmp/panel';
import {Icon} from '@xh/hoist/icon';
import {createContainerModelConfig, EXAMPLE_ROUTE} from './SimpleExample';

export const customExample = hoistCmp.factory({
    model: creates(() => CustomExampleModel),

    render({model}) {
        const {detachedTabModel} = model;

        return panel({
            className: 'tb-layout-tabs__child',
            tbar: [
                segmentedControl({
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
                            icon: Icon.angleLeft(),
                            tooltip: 'Previous tab',
                            onClick: () => detachedTabModel.activatePrevTab(true)
                        }),
                        button({
                            icon: Icon.angleRight(),
                            tooltip: 'Next tab',
                            onClick: () => detachedTabModel.activateNextTab(true)
                        })
                    ]
                })
            ],
            children: tabContainer({model: detachedTabModel, switcher: false})
        });
    }
});

class CustomExampleModel extends HoistModel {
    @managed
    detachedTabModel = new TabContainerModel(createContainerModelConfig(`${EXAMPLE_ROUTE}.custom`));
}
