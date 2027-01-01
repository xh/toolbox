import {badge} from '@xh/hoist/cmp/badge';
import {form} from '@xh/hoist/cmp/form';
import {div, filler, hbox, hframe, placeholder} from '@xh/hoist/cmp/layout';
import {tabContainer} from '@xh/hoist/cmp/tab';
import {creates, hoistCmp, uses} from '@xh/hoist/core';
import {button} from '@xh/hoist/cmp/button';
import {dashCanvas, dashContainer} from '@xh/hoist/desktop/cmp/dash';
import {filterChooser} from '@xh/hoist/desktop/cmp/filter';
import {groupingChooser} from '@xh/hoist/desktop/cmp/grouping';
import {jsonInput} from '@xh/hoist/desktop/cmp/input';
import {select, switchInput, textInput} from '@xh/hoist/cmp/input';
import {panel} from '@xh/hoist/desktop/cmp/panel';
import {viewManager} from '@xh/hoist/desktop/cmp/viewmanager';
import {Icon} from '@xh/hoist/icon';
import {get, isEqual} from 'lodash';
import {sampleGrid} from '../../../desktop/common/grid/SampleGrid';
import {wrapperAction, wrapperOption, wrapperOptionGroup} from '../../../desktop/common/Wrapper';
import {optionField, testPanel} from '../common/TestPanel';
import {ViewManagerTestModel} from './ViewManagerTestModel';
import './ViewManagerTestPanel.scss';

export const viewManagerTestPanel = hoistCmp.factory({
    displayName: 'ViewManagerTestPanel',
    model: creates(ViewManagerTestModel),

    render({model}) {
        return testPanel({
            title: 'ViewManager',
            icon: Icon.bookmark(),
            intro: INTRO,
            className: 'tb-vm-test',
            options: options(model),
            children: hframe(
                persistablesPanel(),
                panel({
                    modelConfig: {side: 'right', defaultSize: 340},
                    children: [modelValueDisplay(), modelValueDisplay({showPendingValue: true})]
                })
            )
        });
    }
});

const INTRO = [
    'Tests `ViewManagerModel` with each type of component that can persist its state to a view.',
    '',
    'Change a component, then save, revert and switch views. Use the target button on a component',
    'to show only its state at right.'
];

const options = (model: ViewManagerTestModel) => [
    form({
        model: model.configFormModel,
        children: [
            wrapperOptionGroup({
                label: 'Component props',
                children: [
                    wrapperOption({
                        label: 'Save button',
                        propName: 'ViewManagerProps.showSaveButton',
                        control: selectField('showSaveButton', ['always', 'never', 'whenDirty'])
                    }),
                    wrapperOption({
                        label: 'Revert button',
                        propName: 'ViewManagerProps.showRevertButton',
                        control: selectField('showRevertButton', ['always', 'never', 'whenDirty'])
                    }),
                    wrapperOption({
                        label: 'Button side',
                        propName: 'ViewManagerProps.buttonSide',
                        control: selectField('buttonSide', ['left', 'right'])
                    }),
                    wrapperOption({
                        label: 'Custom menu button',
                        propName: 'ViewManagerProps.menuButtonProps',
                        control: optionField('customMenuButtonProps', switchInput())
                    })
                ]
            }),
            wrapperOptionGroup({
                label: 'Model config',
                info: 'Rebuild the model to apply a change.',
                children: [
                    wrapperOption({
                        label: 'Type',
                        propName: 'ViewManagerConfig.type',
                        control: textField('type')
                    }),
                    wrapperOption({
                        label: 'Instance',
                        propName: 'ViewManagerConfig.instance',
                        control: textField('instance')
                    }),
                    wrapperOption({
                        label: 'Type name',
                        propName: 'ViewManagerConfig.typeDisplayName',
                        control: textField('typeDisplayName', true)
                    }),
                    wrapperOption({
                        label: 'Global name',
                        propName: 'ViewManagerConfig.globalDisplayName',
                        control: textField('globalDisplayName', true)
                    }),
                    wrapperOption({
                        label: 'Initial view',
                        propName: 'ViewManagerConfig.initialViewSpec',
                        control: textField('initialViewName', true)
                    }),
                    wrapperOption({
                        label: 'Auto-save',
                        propName: 'ViewManagerConfig.enableAutoSave',
                        control: optionField('enableAutoSave', switchInput())
                    }),
                    wrapperOption({
                        label: 'Default view',
                        propName: 'ViewManagerConfig.enableDefault',
                        control: optionField('enableDefault', switchInput())
                    }),
                    wrapperOption({
                        label: 'Global views',
                        propName: 'ViewManagerConfig.enableGlobal',
                        control: optionField('enableGlobal', switchInput())
                    }),
                    wrapperOption({
                        label: 'Sharing',
                        propName: 'ViewManagerConfig.enableSharing',
                        control: optionField('enableSharing', switchInput())
                    }),
                    wrapperOption({
                        label: 'Manage global views',
                        propName: 'ViewManagerConfig.manageGlobal',
                        control: optionField('manageGlobal', switchInput())
                    })
                ]
            })
        ]
    }),
    wrapperOptionGroup({label: 'Actions', children: rebuildButton({model})})
];

function selectField(field: string, options: string[]) {
    return optionField(field, select({options, enableFilter: false, width: 150}));
}

function textField(field: string, enableClear: boolean = false) {
    return optionField(field, textInput({enableClear, width: 150}));
}

// Reads the form state itself, so an edit re-renders only this button.
const rebuildButton = hoistCmp.factory<ViewManagerTestModel>(({model}) =>
    wrapperAction({
        text: 'Rebuild Model',
        icon: Icon.reset(),
        intent: model.modelConfigDirty ? 'warning' : null,
        disabled: !model.configFormModel.isValid,
        onClick: () => model.rebuildViewManagerModelAsync()
    })
);

const modelValueDisplay = hoistCmp.factory<ViewManagerTestModel>({
    render({model, showPendingValue}) {
        let title = showPendingValue ? 'Pending' : 'Value';
        if (model.focusedPersistable) title += ` [${model.focusedPersistable}]`;

        return panel({
            title,
            icon: model.focusedPersistable ? Icon.target() : null,
            compactHeader: true,
            headerItems: [
                badge({
                    intent: 'danger',
                    children: 'Dirty',
                    omit: !showPendingValue || !model.viewManagerModel?.isValueDirty
                }),
                badge({
                    intent: 'success',
                    children: 'Clean',
                    omit: !showPendingValue || model.viewManagerModel?.isValueDirty
                })
            ],
            flex: 1,
            children: jsonInput({
                flex: 1,
                width: '100%',
                readonly: true,
                lineNumbers: false,
                value: showPendingValue ? model.pendingValue : model.value,
                enableSearch: true
            })
        });
    }
});

const persistablesPanel = hoistCmp.factory<ViewManagerTestModel>({
    render({model}) {
        if (!model.viewManagerModel) return placeholder('ViewManager not yet created');

        const {showSaveButton, showRevertButton, customMenuButtonProps, buttonSide} =
                model.configFormModel.values,
            menuButtonProps = customMenuButtonProps
                ? ({
                      icon: Icon.star(),
                      intent: 'success'
                  } as const)
                : undefined;
        return panel({
            className: 'tb-vm-test__output',
            tbar: [
                filler({omit: buttonSide == 'right'}),
                viewManager({
                    showSaveButton,
                    showRevertButton,
                    menuButtonProps,
                    buttonSide
                })
            ],
            children: div({
                style: {overflowY: 'auto'},
                children: [
                    persistedComp({
                        title: 'Model Property via markPersist()',
                        icon: Icon.boxFull(),
                        persistPath: 'stringValue',
                        children: textInput({
                            bind: 'stringValue',
                            commitOnChange: true,
                            model: model.persistedPropertyModel,
                            width: '100%'
                        })
                    }),
                    persistedComp({
                        title: 'Grouping Chooser',
                        icon: Icon.treeList(),
                        persistPath: 'groupingChooser',
                        children: groupingChooser()
                    }),
                    persistedComp({
                        title: 'Filter Chooser (favorites persisted to sessionStorage)',
                        icon: Icon.filter(),
                        persistPath: 'filterChooser',
                        children: filterChooser()
                    }),
                    persistedComp({
                        title: 'Tab Container',
                        icon: Icon.folder(),
                        persistPath: 'tabContainer',
                        children: tabContainer()
                    }),
                    persistedComp({
                        title: 'Panel Sizing',
                        icon: Icon.arrowsLeftRight(),
                        persistPath: 'panel',
                        children: hbox({
                            className: 'xh-border',
                            height: 60,
                            children: [
                                panel({
                                    children: placeholder('Primary Panel')
                                }),
                                panel({
                                    children: placeholder('Secondary Panel'),
                                    model: model.panelModel
                                })
                            ]
                        })
                    }),
                    persistedComp({
                        title: 'Panel Sizing (defaultSize as percentage)',
                        icon: Icon.arrowsLeftRight(),
                        persistPath: 'panelPct',
                        children: hbox({
                            className: 'xh-border',
                            height: 60,
                            children: [
                                panel({
                                    children: placeholder('Primary Panel')
                                }),
                                panel({
                                    children: placeholder('Secondary Panel'),
                                    model: model.panelPctModel
                                })
                            ]
                        })
                    }),
                    persistedComp({
                        title: 'Grid',
                        icon: Icon.gridPanel(),
                        persistPath: 'grid',
                        minHeight: 250,
                        children: sampleGrid({omitGridTools: true})
                    }),
                    persistedComp({
                        title: 'Dash Canvas',
                        icon: Icon.layout(),
                        persistPath: 'dashCanvas',
                        minHeight: 250,
                        children: dashCanvas()
                    }),
                    persistedComp({
                        title: 'Dash Container',
                        icon: Icon.layout(),
                        persistPath: 'dashContainer',
                        minHeight: 500,
                        children: dashContainer()
                    })
                ]
            })
        });
    }
});

const persistedComp = hoistCmp.factory({
    model: uses(ViewManagerTestModel),
    render({title, icon, persistPath, children, model, minHeight}) {
        if (!persistPath) return null;
        const {viewManagerModel} = model,
            {value} = viewManagerModel.view,
            pendingValue = viewManagerModel.getValue(),
            compVal = get(value, persistPath),
            compPendingVal = get(pendingValue, persistPath),
            atDefault = !compPendingVal,
            dirty = !isEqual(compVal, compPendingVal),
            focused = persistPath === model.focusedPersistable;

        return panel({
            title,
            icon,
            minHeight,
            compactHeader: true,
            headerItems: [
                badge({
                    intent: 'primary',
                    children: 'Default State',
                    omit: !atDefault
                }),
                badge({
                    intent: 'warning',
                    children: 'Custom State',
                    omit: atDefault
                }),
                badge({
                    intent: 'danger',
                    children: 'Dirty',
                    omit: !dirty
                }),
                badge({
                    intent: 'success',
                    children: 'Clean',
                    omit: dirty
                }),
                button({
                    icon: Icon.target(),
                    intent: focused ? 'danger' : null,
                    minimal: !focused,
                    onClick: () => (model.focusedPersistable = focused ? null : persistPath)
                })
            ],
            className: 'tb-vm-test__comp',
            children
        });
    }
});
