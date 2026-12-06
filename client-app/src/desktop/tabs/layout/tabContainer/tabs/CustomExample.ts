import {span} from '@xh/hoist/cmp/layout';
import {tabContainer, TabContainerModel} from '@xh/hoist/cmp/tab';
import {creates, hoistCmp, HoistModel, managed} from '@xh/hoist/core';
import {button} from '@xh/hoist/cmp/button';
import {select} from '@xh/hoist/cmp/input';
import {buttonGroupInput, segmentedControl} from '@xh/hoist/desktop/cmp/input';
import {panel} from '@xh/hoist/desktop/cmp/panel';
import {Icon} from '@xh/hoist/icon';
import {getTestId} from '@xh/hoist/utils/js';
import {createContainerModelConfig, EXAMPLE_ROUTE} from './SimpleExample';

export const customExample = hoistCmp.factory({
    model: creates(() => CustomExampleModel),

    render({model, testId}) {
        const {detachedTabModel} = model,
            tabOptions = detachedTabModel.tabs.map(t => ({
                value: t.id,
                label: t.title as string,
                icon: t.icon
            }));

        return panel({
            className: 'tb-layout-tabs__child',
            testId,
            tbar: [
                segmentedControl({
                    testId: getTestId(testId, 'segmented-control'),
                    model: detachedTabModel,
                    bind: 'activeTabId',
                    intent: 'primary',
                    options: tabOptions
                }),
                '-',
                buttonGroupInput({
                    testId: getTestId(testId, 'button-group'),
                    model: detachedTabModel,
                    bind: 'activeTabId',
                    outlined: true,
                    intent: 'primary',
                    children: tabOptions.map(o =>
                        button({
                            testId: getTestId(testId, `button-group-${o.value}`),
                            value: o.value,
                            icon: o.icon,
                            text: o.label
                        })
                    )
                }),
                '-',
                select({
                    testId: getTestId(testId, 'select'),
                    model: detachedTabModel,
                    bind: 'activeTabId',
                    options: tabOptions,
                    width: 140
                })
            ],
            children: tabContainer({
                testId: getTestId(testId, 'tabs'),
                model: detachedTabModel,
                switcher: false
            }),
            bbar: [
                Icon.infoCircle(),
                span(
                    'The top toolbar demonstrates three possible approaches to custom switchers via bound HoistInputs.'
                )
            ]
        });
    }
});

class CustomExampleModel extends HoistModel {
    @managed
    detachedTabModel = new TabContainerModel(createContainerModelConfig(`${EXAMPLE_ROUTE}.custom`));
}
