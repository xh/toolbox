import {grid} from '@xh/hoist/cmp/grid';
import {filler, hframe} from '@xh/hoist/cmp/layout';
import {storeCountLabel, storeFilterField} from '@xh/hoist/cmp/store';
import {creates, hoistCmp} from '@xh/hoist/core';
import {button} from '@xh/hoist/cmp/button';
import {colChooserButton, exportButton} from '@xh/hoist/desktop/cmp/button';
import {select} from '@xh/hoist/cmp/input';
import {buttonGroupInput, picker} from '@xh/hoist/desktop/cmp/input';
import {panel} from '@xh/hoist/desktop/cmp/panel';
import {toolbar, toolbarSep} from '@xh/hoist/desktop/cmp/toolbar';
import {Icon} from '@xh/hoist/icon';
import {tileView} from './cmp/TileView';
import {detailsPanel} from './details/DetailsPanel';
import './DirectoryPanel.scss';
import {DirectoryPanelModel} from './DirectoryPanelModel';

export const directoryPanel = hoistCmp.factory({
    model: creates(DirectoryPanelModel),

    render({model}) {
        return panel({
            className: 'tb-directory-panel',
            mask: 'onLoad',
            children: hframe(
                panel({
                    tbar: tbar(),
                    children: model.displayMode === 'grid' ? grid() : tileView(),
                    bbar: bbar()
                }),
                detailsPanel({
                    className: 'xh-border-left'
                })
            )
        });
    }
});

const tbar = hoistCmp.factory<DirectoryPanelModel>(({model}) => {
    const {locationList, tagList} = model;

    return toolbar({
        className: 'tb-directory-panel__tbar',
        children: [
            storeFilterField({
                leftIcon: Icon.search()
            }),
            select({
                bind: 'locationFilter',
                placeholder: 'Location',
                leftIcon: Icon.location(),
                enableClear: true,
                options: locationList
            }),
            picker({
                bind: 'tagFilters',
                placeholder: 'Tags...',
                buttonProps: {icon: Icon.tag()},
                enableMulti: true,
                enableClear: true,
                enableSelectAll: true,
                displayNoun: 'tag',
                options: tagList,
                // A fixed width, as the summary text changes with the selection.
                width: 180
            }),
            filler(),
            buttonGroupInput({
                bind: 'displayMode',
                outlined: true,
                intent: 'primary',
                children: [
                    button({
                        text: 'Details',
                        icon: Icon.list(),
                        value: 'grid',
                        width: 80
                    }),
                    button({
                        text: 'Faces',
                        value: 'tiles',
                        icon: Icon.userCircle(),
                        width: 80
                    })
                ]
            })
        ]
    });
});

const bbar = hoistCmp.factory<DirectoryPanelModel>(({model}) => {
    const {displayMode, gridModel} = model,
        {store} = gridModel;

    return toolbar(
        filler(),
        storeCountLabel({store, unit: 'contact'}),
        toolbarSep(),
        colChooserButton({
            disabled: displayMode !== 'grid'
        }),
        exportButton()
    );
});
