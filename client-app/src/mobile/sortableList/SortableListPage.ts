import {badge} from '@xh/hoist/cmp/badge';
import {button} from '@xh/hoist/cmp/button';
import {div, filler, hbox, span} from '@xh/hoist/cmp/layout';
import type {SortableListProps} from '@xh/hoist/cmp/sortablelist';
import {sortableList} from '@xh/hoist/cmp/sortablelist';
import {switchInput} from '@xh/hoist/cmp/input';
import type {HoistProps} from '@xh/hoist/core';
import {creates, hoistCmp, HoistModel} from '@xh/hoist/core';
import {Icon} from '@xh/hoist/icon';
import {barsStaggeredIcon} from '../../core/Icons';
import {segmentedControl} from '@xh/hoist/mobile/cmp/input';
import {panel} from '@xh/hoist/mobile/cmp/panel';
import {action, bindable, bindableRef} from '@xh/hoist/mobx';
import {differenceBy} from 'lodash';
import {exampleAction, exampleOption, exampleScreen} from '../cmp/example/ExampleScreen';
import './SortableListPage.scss';

interface Entry {
    id: string;
    name: string;
    meta?: string;
    /** Distinct values of a dimension, shown in a badge. */
    count?: number;
}

const DIMS: Entry[] = [
        {id: 'region', name: 'Region', count: 6},
        {id: 'sector', name: 'Sector', count: 11},
        {id: 'fund', name: 'Fund', count: 24},
        {id: 'trader', name: 'Trader', count: 48}
    ],
    // Dimensions the Add button can add, in order, beyond those the list starts with.
    ALL_DIMS: Entry[] = [
        ...DIMS,
        {id: 'book', name: 'Book', count: 112},
        {id: 'ccy', name: 'Currency', count: 31},
        {id: 'strategy', name: 'Strategy', count: 17},
        {id: 'country', name: 'Country', count: 58}
    ],
    WIDGETS: Entry[] = [
        ['Blotter', 'grid'],
        ['P&L chart', 'chart'],
        ['Exposure', 'chart'],
        ['Limits', 'grid'],
        ['Watchlist', 'grid'],
        ['Alerts', 'feed'],
        ['Calendar', 'calendar'],
        ['News feed', 'feed'],
        ['Order book', 'grid'],
        ['Fills', 'grid'],
        ['Greeks', 'grid'],
        ['Notes', 'editor']
    ].map(([name, meta], i) => ({id: `w${i}`, name, meta})),
    TAGS: string[] = ['Positions', 'Orders', 'Risk', 'News', 'Admin'];

export const sortableListPage = hoistCmp.factory({
    displayName: 'SortableListPage',
    model: creates(() => SortableListPageModel),

    render({model}) {
        return exampleScreen({
            title: 'SortableList',
            icon: barsStaggeredIcon(),
            description: [
                '`SortableList` is a list that users reorder via drag and drop. The app renders each',
                'item, and the list draws the handles, the lifted item and the drop placeholder. It',
                'writes nothing until a reorder completes, then writes `bind` and calls `onChange`',
                'once. It has no controls to add or remove items - in the Bound list, Toolbox',
                'renders those.',
                '',
                'To drag, hold a grip until the item lifts, then drag it. A quick swipe scrolls the',
                'page instead.'
            ],
            options: [
                exampleOption({
                    label: 'Handle',
                    info: "For the Bound list only. With 'item', the whole row is the handle, so a swipe on a row no longer scrolls the page.",
                    control: segmentedControl({
                        model,
                        bind: 'handle',
                        fill: false,
                        options: [
                            {value: 'start', label: 'Start'},
                            {value: 'end', label: 'End'},
                            {value: 'item', label: 'Item'}
                        ]
                    })
                }),
                exampleOption({
                    label: 'Outlined',
                    info: 'Draws an outline around the Bound list, with a divider between rows.',
                    control: switchInput({model, bind: 'outlined'})
                }),
                exampleOption({
                    label: 'Disabled',
                    info: 'Locks every list and the add and remove buttons. The grips stay, but no drag starts.',
                    control: switchInput({model, bind: 'disabled'})
                }),
                exampleAction({
                    text: 'Reset',
                    icon: Icon.reset(),
                    onClick: () => model.reset()
                })
            ],
            links: [
                {
                    url: '$TB/client-app/src/mobile/sortableList/SortableListPage.ts',
                    notes: 'This example.'
                },
                {url: '$HR/cmp/sortablelist/README.md', text: 'SortableList docs'},
                {url: '$HR/cmp/sortablelist/SortableList.ts', notes: 'Hoist component.'},
                {url: '$HR/styles/vars.scss', notes: 'CSS variables, in the Sortable Lists block.'}
            ],
            children: panel({
                scrollable: true,
                className: 'tb-page tb-sortable-list-page',
                children: [boundCard(), scrollingCard(), tagsCard()]
            })
        });
    }
});

const boundCard = hoistCmp.factory<SortableListPageModel>(({model}) => {
    const {disabled} = model;
    return div({
        className: 'tb-card',
        children: [
            div({className: 'tb-card__title', children: 'Bound list'}),
            caption('bind, with remove and add buttons rendered by Toolbox.'),
            sortableList({
                model,
                bind: 'dims',
                handle: model.handle,
                outlined: model.outlined,
                disabled,
                getItemLabel: entryLabel,
                itemRenderer: (it: Entry) =>
                    entryRow({entry: it, onRemove: disabled ? null : () => model.removeDim(it)})
            }),
            button({
                className: 'tb-sortable-list-page__add',
                text: model.nextDim ? `Add ${model.nextDim.name}` : 'All dimensions added',
                icon: Icon.add(),
                minimal: false,
                disabled: disabled || !model.nextDim,
                onClick: () => model.addDim()
            })
        ]
    });
});

const scrollingCard = hoistCmp.factory<SortableListPageModel>(({model}) =>
    div({
        className: 'tb-card',
        children: [
            div({className: 'tb-card__title', children: 'Scrolling'}),
            caption(
                'value and onChange, height: 240, outlined. Swipe to scroll the list. Drag an item to an edge to auto-scroll.'
            ),
            sortableList({
                value: model.widgets,
                outlined: true,
                disabled: model.disabled,
                onChange: widgets => (model.widgets = widgets),
                height: 240,
                getItemLabel: entryLabel,
                itemRenderer: (it: Entry) => entryRow({entry: it})
            })
        ]
    })
);

const tagsCard = hoistCmp.factory<SortableListPageModel>(({model}) =>
    div({
        className: 'tb-card',
        children: [
            div({className: 'tb-card__title', children: 'Tags'}),
            caption(
                "vertical: false, wrap, gap: 8, outlined, handle: 'item'. Hold a tag, then drag it."
            ),
            sortableList({
                className: 'tb-sortable-list-page__tags',
                model,
                bind: 'tags',
                vertical: false,
                wrap: true,
                gap: 8,
                outlined: true,
                handle: 'item',
                disabled: model.disabled,
                itemKey: (it: string) => it,
                getItemLabel: (it: string) => it,
                itemRenderer: (it: string) => it
            })
        ]
    })
);

const entryRow = hoistCmp.factory<HoistProps & {entry: Entry; onRemove?: () => void}>({
    displayName: 'SortableEntryRow',
    model: false,
    render({entry, onRemove}) {
        return hbox({
            className: 'tb-sortable-list-page__row',
            children: [
                span({className: 'tb-sortable-list-page__name', children: entry.name}),
                filler(),
                entry.count != null
                    ? badge(`${entry.count} values`)
                    : span({className: 'tb-sortable-list-page__meta', children: entry.meta}),
                button({
                    omit: !onRemove,
                    icon: Icon.x(),
                    intent: 'danger',
                    minimal: true,
                    onClick: onRemove
                })
            ]
        });
    }
});

const caption = (text: string) =>
    div({className: 'tb-sortable-list-page__caption', children: text});

const entryLabel = (it: Entry) => it.name;

class SortableListPageModel extends HoistModel {
    @bindable accessor handle: SortableListProps['handle'] = 'start';
    @bindable accessor outlined = false;
    @bindable accessor disabled = false;

    @bindableRef accessor dims: Entry[] = DIMS;
    @bindableRef accessor widgets: Entry[] = WIDGETS;
    @bindableRef accessor tags: string[] = TAGS;

    /** The next dimension the Add button adds, or null once all are in the list. */
    get nextDim(): Entry {
        return differenceBy(ALL_DIMS, this.dims, 'id')[0] ?? null;
    }

    @action
    addDim() {
        const {nextDim} = this;
        if (nextDim) this.dims = [...this.dims, nextDim];
    }

    @action
    removeDim(dim: Entry) {
        this.dims = this.dims.filter(it => it !== dim);
    }

    @action
    reset() {
        this.handle = 'start';
        this.outlined = false;
        this.disabled = false;
        this.dims = DIMS;
        this.widgets = WIDGETS;
        this.tags = TAGS;
    }
}
