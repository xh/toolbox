import {form} from '@xh/hoist/cmp/form';
import {box, div, filler, hspacer, img, p, placeholder} from '@xh/hoist/cmp/layout';
import {hoistCmp, uses, XH} from '@xh/hoist/core';
import {button} from '@xh/hoist/cmp/button';
import {formField} from '@xh/hoist/desktop/cmp/form';
import {select} from '@xh/hoist/desktop/cmp/input';
import {textArea, textInput} from '@xh/hoist/cmp/input';
import {panel} from '@xh/hoist/desktop/cmp/panel';
import {toolbar} from '@xh/hoist/desktop/cmp/toolbar';
import {Icon} from '@xh/hoist/icon/Icon';
import {isEmpty} from 'lodash';
import './DetailsPanel.scss';
import {DetailsPanelModel} from './DetailsPanelModel';

export const detailsPanel = hoistCmp.factory({
    model: uses(DetailsPanelModel),
    className: 'tb-contact-details-panel',

    render({model, className}) {
        const {currentRecord} = model,
            title = currentRecord?.data.name ?? null,
            icon = currentRecord ? Icon.detail() : null;

        return panel({
            modelConfig: {
                modalSupport: true,
                collapsible: false,
                resizable: false
            },
            width: 400,
            minWidth: 400,
            title,
            icon,
            className,
            children: currentRecord
                ? contactProfile()
                : placeholder(Icon.userCircle(), 'Select a contact to view their details.'),
            bbar: bbar()
        });
    }
});

const contactProfile = hoistCmp.factory({
    render() {
        return div({
            className: 'tb-contact-details-panel__inner',
            children: [
                picture(),
                form({
                    fieldDefaults: {
                        inline: true,
                        labelWidth: 100
                    },
                    children: [
                        textField({field: 'name'}),
                        textField({field: 'email', inputMode: 'email'}),
                        textField({field: 'location'}),
                        textField({field: 'workPhone', inputMode: 'tel'}),
                        textField({field: 'cellPhone', inputMode: 'tel'}),
                        tagsField(),
                        bioField()
                    ]
                })
            ]
        });
    }
});

const bbar = hoistCmp.factory<DetailsPanelModel>(({model}) => {
    const {currentRecord, isEditing} = model;
    if (!currentRecord) return null;

    return toolbar(
        favoriteButton({omit: isEditing}),
        filler(),
        button({
            text: 'Cancel',
            omit: !isEditing,
            onClick: () => model.cancelEdit()
        }),
        hspacer(5),
        editButton({omit: !XH.getUser().isHoistAdmin})
    );
});

const picture = hoistCmp.factory<DetailsPanelModel>(({model}) =>
    img({src: model.currentRecord.data.profilePicture})
);

//--------------
// FormFields
//--------------
// Email and phone fields pick their touch keyboard, and type with no auto-capitals.
const textField = hoistCmp.factory(({field, inputMode}) =>
    formField({
        field,
        readonlyRenderer: val => val ?? '-',
        children: textInput(inputMode ? {inputMode, autoCapitalize: 'none'} : {})
    })
);

const bioField = hoistCmp.factory(() =>
    formField({
        field: 'bio',
        label: null,
        children: textArea({minHeight: 250}),
        readonlyRenderer: val => {
            return val ? div(val.split('\n').map(v => p(v))) : '-';
        }
    })
);

const tagsField = hoistCmp.factory<DetailsPanelModel>(({model}) =>
    formField({
        field: 'tags',
        children: select({
            enableCreate: true,
            enableMulti: true,
            options: model.directoryPanelModel.tagList
        }),
        readonlyRenderer: tags => {
            return isEmpty(tags)
                ? 'None (yet)'
                : box({
                      flexWrap: 'wrap',
                      children: tags.map(tag => div({className: 'tb-contact-tag', children: tag}))
                  });
        }
    })
);

//------------
// Buttons
//------------
const favoriteButton = hoistCmp.factory<DetailsPanelModel>(({model}) => {
    const {isFavorite} = model.currentRecord.data;
    return button({
        text: isFavorite ? 'Remove Favorite' : 'Add Favorite',
        icon: Icon.favorite({
            className: isFavorite ? 'xh-orange' : null,
            prefix: isFavorite ? 'fas' : 'far'
        }),
        width: 150,
        minimal: false,
        onClick: () => model.toggleFavorite()
    });
});

const editButton = hoistCmp.factory<DetailsPanelModel>(({model}) => {
    const {isEditing} = model;
    return button({
        text: isEditing ? 'Save Changes' : 'Edit Contact',
        icon: isEditing ? Icon.check() : Icon.edit(),
        intent: isEditing ? 'success' : 'primary',
        minimal: !isEditing,
        outlined: !isEditing,
        onClick: () => model.toggleEditAsync()
    });
});
