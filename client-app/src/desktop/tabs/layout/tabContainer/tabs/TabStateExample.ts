import {badge} from '@xh/hoist/cmp/badge';
import {hbox, label} from '@xh/hoist/cmp/layout';
import {tabContainer, TabContainerModel} from '@xh/hoist/cmp/tab';
import {creates, hoistCmp, HoistModel, managed} from '@xh/hoist/core';
import {switchInput, textInput} from '@xh/hoist/cmp/input';
import {panel} from '@xh/hoist/desktop/cmp/panel';
import {bindable} from '@xh/hoist/mobx';
import {getTestId} from '@xh/hoist/utils/js';
import {find} from 'lodash';
import {createContainerModelConfig, EXAMPLE_ROUTE} from './SimpleExample';

export const tabStateExample = hoistCmp.factory({
    model: creates(() => TabStateExampleModel),

    render({model, animate, testId}) {
        const {tabs} = model.stateTabModel,
            peopleTab = find(tabs, {id: 'people'}),
            placesTab = find(tabs, {id: 'places'});

        return panel({
            className: 'tb-layout-tabs__child',
            testId,
            bbar: [
                switchInput({
                    testId: getTestId(testId, 'people-disabled'),
                    model: peopleTab,
                    bind: 'disabled',
                    label: 'People disabled',
                    labelSide: 'left'
                }),
                switchInput({
                    testId: getTestId(testId, 'people-excluded'),
                    model: peopleTab,
                    bind: 'excludeFromSwitcher',
                    label: 'excluded',
                    labelSide: 'left'
                }),
                '-',
                label('Places title'),
                textInput({
                    testId: getTestId(testId, 'places-title'),
                    model: placesTab,
                    bind: 'title',
                    flex: 1
                }),
                '-',
                switchInput({
                    testId: getTestId(testId, 'things-badge'),
                    bind: 'showBadge',
                    label: 'Things badge',
                    labelSide: 'left'
                })
            ],
            children: tabContainer({
                testId: getTestId(testId, 'tabs'),
                model: model.stateTabModel,
                switcher: {animate}
            })
        });
    }
});

class TabStateExampleModel extends HoistModel {
    @bindable accessor showBadge = true;

    @managed
    stateTabModel = new TabContainerModel(createContainerModelConfig(`${EXAMPLE_ROUTE}.state`));

    constructor() {
        super();

        this.addReaction({
            track: () => this.showBadge,
            run: () => this.setBadge(),
            fireImmediately: true
        });
    }

    setBadge() {
        const thingsTab = this.stateTabModel.findTab('things');
        thingsTab.title = this.showBadge
            ? hbox(
                  'Things ',
                  badge({
                      children: 'New',
                      intent: 'primary',
                      compact: true,
                      style: {
                          position: 'relative',
                          top: -6,
                          marginLeft: 2
                      }
                  })
              )
            : 'Things';
    }
}
