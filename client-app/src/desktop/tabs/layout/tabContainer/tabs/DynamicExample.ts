import {panel} from '@xh/hoist/desktop/cmp/panel';
import {button} from '@xh/hoist/cmp/button';
import {Icon} from '@xh/hoist/icon';
import {tabContainer, TabContainerModel} from '@xh/hoist/cmp/tab';
import {creates, hoistCmp, HoistModel, managed} from '@xh/hoist/core';
import {placeholder} from '@xh/hoist/cmp/layout';
import {fmtTime} from '@xh/hoist/format';
import {isEmpty} from 'lodash';

export const dynamicExample = hoistCmp.factory({
    model: creates(() => DynamicExampleModel),

    render({model, animate}) {
        return panel({
            className: 'tb-layout-tabs__child',
            bbar: [
                button({
                    icon: Icon.add(),
                    text: 'Add',
                    onClick: () => model.addDynamic()
                }),
                '-',
                button({
                    icon: Icon.x(),
                    text: 'Remove Active',
                    onClick: () => model.removeActive(),
                    disabled: isEmpty(model.dynamicModel.tabs)
                }),
                '-',
                button({
                    icon: Icon.xCircle(),
                    text: 'Clear',
                    onClick: () => model.clearDynamic(),
                    disabled: isEmpty(model.dynamicModel.tabs)
                })
            ],
            children: tabContainer({
                model: model.dynamicModel,
                switcher: {
                    orientation: 'top',
                    enableOverflow: true,
                    animate
                }
            })
        });
    }
});

class DynamicExampleModel extends HoistModel {
    id = 0;

    @managed
    dynamicModel = new TabContainerModel({tabs: []});

    constructor() {
        super();
        this.addDynamic();
    }

    addDynamic() {
        const {dynamicModel} = this,
            icons = [Icon.user(), Icon.home(), Icon.portfolio()],
            id = this.id++,
            icon = icons[id % icons.length],
            message = `Tab ${id}: Brand spanking new at ${fmtTime(new Date(), {
                fmt: 'HH:mm:ss',
                asHtml: true
            })}`;

        dynamicModel.addTab(
            {
                id: id.toString(),
                icon,
                title: `Tab ${id}`,
                tooltip: message,
                showRemoveAction: true,
                content: () => placeholder(icon, message)
            },
            {activateImmediately: true}
        );
    }

    removeActive() {
        const {dynamicModel} = this,
            activeTab = dynamicModel.activeTab;
        if (activeTab) {
            dynamicModel.removeTab(activeTab);
        }
    }

    clearDynamic() {
        this.dynamicModel.setTabs([]);
    }
}
