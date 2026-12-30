import {button} from '@xh/hoist/cmp/button';
import {asyncContent} from '@xh/hoist/cmp/asynccontent';
import {switchInput} from '@xh/hoist/cmp/input';
import {tabContainer, TabContainerModel} from '@xh/hoist/cmp/tab';
import type {TabConfig} from '@xh/hoist/cmp/tab';
import {creates, hoistCmp, HoistModel, managed, XH} from '@xh/hoist/core';
import {panel} from '@xh/hoist/desktop/cmp/panel';
import {Icon} from '@xh/hoist/icon';
import {bindable} from '@xh/hoist/mobx';
import {wait} from '@xh/hoist/promise';

export const asyncExample = hoistCmp.factory({
    model: creates(() => AsyncExampleModel),

    render({model, animate}) {
        return panel({
            className: 'tb-layout-tabs__child',
            bbar: [
                switchInput({bind: 'slowLoad', label: 'Slow load'}),
                '-',
                switchInput({bind: 'failNextLoad', label: 'Fail next load'}),
                '-',
                button({
                    icon: Icon.reset(),
                    text: 'Reset',
                    onClick: () => model.reset()
                })
            ],
            children: tabContainer({
                model: model.tabContainerModel,
                switcher: {orientation: 'top', animate}
            })
        });
    }
});

class AsyncExampleModel extends HoistModel {
    @bindable accessor slowLoad = true;
    @bindable accessor failNextLoad = false;

    @managed
    tabContainerModel = new TabContainerModel({tabs: this.createTabs()});

    /** Replace the tabs with new ones, whose content has not loaded yet. */
    reset() {
        this.tabContainerModel.setTabs(this.createTabs());
    }

    private createTabs(): TabConfig[] {
        return ['Positions', 'Orders', 'Trades'].map(title => ({
            id: title.toLowerCase(),
            title,
            content: asyncContent({contentFn: () => this.loadPanelAsync()})
        }));
    }

    private async loadPanelAsync() {
        if (this.slowLoad) await wait(1500);
        if (this.failNextLoad) {
            this.failNextLoad = false;
            // A routine exception is not logged on the server - this one exists only to be shown.
            throw XH.exception({message: 'Example failure loading this tab.', isRoutine: true});
        }
        const {loadedPanel} = await import('./async/LoadedPanel');
        return loadedPanel;
    }
}
