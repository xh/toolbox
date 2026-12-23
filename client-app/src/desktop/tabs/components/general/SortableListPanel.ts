import {badge} from '@xh/hoist/cmp/badge';
import {button} from '@xh/hoist/cmp/button';
import {div, filler, hbox, span, vbox} from '@xh/hoist/cmp/layout';
import type {SortableItemContext, SortableListProps} from '@xh/hoist/cmp/sortablelist';
import {sortableList} from '@xh/hoist/cmp/sortablelist';
import type {HoistProps} from '@xh/hoist/core';
import {creates, hoistCmp, HoistModel} from '@xh/hoist/core';
import {numberInput, select, switchInput} from '@xh/hoist/cmp/input';
import {segmentedControl} from '@xh/hoist/desktop/cmp/input';
import {Icon} from '@xh/hoist/icon';
import {barsStaggeredIcon, gripLinesIcon} from '../../../../core/Icons';
import {action, bindable, bindableRef} from '@xh/hoist/mobx';
import {differenceBy, find} from 'lodash';
import {
    demoFrame,
    demoGrid,
    demoPanel,
    demoPlayground,
    demoSection,
    fmtDemoConfig,
    raw
} from '../../../common/Demo';
import {wrapper, wrapperOption, wrapperOptionGroup} from '../../../common/Wrapper';
import './SortableListPanel.scss';

interface Entry {
    id: string;
    name: string;
    meta?: string;
    /** Distinct values of a dimension, shown in a badge. */
    count?: number;
}

/** The Playground list's plain-valued props, shared by the live list and its code snippet. */
interface PlaygroundListProps {
    bind: string;
    maxHeight?: number;
    height?: number;
    outlined?: boolean;
    gap?: number;
    handle?: SortableListProps['handle'];
    compact?: boolean;
    disabled?: boolean;
}

const DIMS: Entry[] = [
        {id: 'region', name: 'Region', count: 6},
        {id: 'sector', name: 'Sector', count: 11},
        {id: 'fund', name: 'Fund', count: 24},
        {id: 'trader', name: 'Trader', count: 48}
    ],
    // Dimensions the Playground's picker can add, beyond those it starts with.
    MORE_DIMS: Entry[] = [
        {id: 'book', name: 'Book', count: 112},
        {id: 'ccy', name: 'Currency', count: 31},
        {id: 'strategy', name: 'Strategy', count: 17},
        {id: 'account', name: 'Account', count: 260},
        {id: 'country', name: 'Country', count: 58},
        {id: 'assetClass', name: 'Asset class', count: 7}
    ],
    ALL_DIMS: Entry[] = [...DIMS, ...MORE_DIMS],
    TABS: string[] = ['Positions', 'Orders', 'Risk', 'News', 'Admin'],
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
        ['Scenario', 'form'],
        ['Notes', 'editor'],
        ['Heatmap', 'chart']
    ].map(([name, meta], i) => ({id: `w${i}`, name, meta})),
    // Above the four starting rows, even with a gap, and below all ten. Compact rows pass it too.
    LIST_HEIGHT = 200,
    STEPS: Entry[] = [
        {id: 's1', name: 'Load positions', meta: 'source'},
        {id: 's2', name: 'Filter to open', meta: 'filter'},
        {id: 's3', name: 'Group by desk', meta: 'transform'}
    ];

export const sortableListPanel = hoistCmp.factory({
    displayName: 'SortableListPanel',
    model: creates(() => SortableListPanelModel),

    render({model}) {
        return wrapper({
            title: 'SortableList',
            icon: barsStaggeredIcon(),
            description: [
                '`SortableList` is a list that users reorder via drag and drop or with the',
                'keyboard. The app renders each item, and the list draws the handles, the lifted',
                'item and the drop placeholder. It writes nothing until a reorder completes, then',
                'writes `bind` and calls `onChange` once. It has no controls to add or remove items',
                '- in the Playground, Toolbox renders those.',
                '',
                'Keyboard: Tab to a handle and press Space to lift. Use the arrow keys to move,',
                'then Space to drop or Escape to cancel. Alt with an arrow key moves an item one',
                'place at once.'
            ],
            links: [
                {
                    url: '$TB/client-app/src/desktop/tabs/components/general/SortableListPanel.ts',
                    notes: 'This example.'
                },
                {url: '$HR/cmp/sortablelist/README.md', text: 'SortableList docs'},
                {url: '$HR/cmp/sortablelist/SortableList.ts', notes: 'Hoist component.'},
                {url: '$HR/styles/vars.scss', notes: 'CSS variables, in the Sortable Lists block.'}
            ],
            options: [
                wrapperOptionGroup({
                    label: 'Playground',
                    icon: Icon.experiment(),
                    intent: 'primary',
                    children: [
                        wrapperOption({
                            label: 'Outlined',
                            propName: 'SortableListProps.outlined',
                            info: 'Draws an outline around the list and a divider between rows. With a gap, each row gets its own outline.',
                            control: switchInput({bind: 'outlined'})
                        }),
                        wrapperOption({
                            label: 'Gap',
                            propName: 'SortableListProps.gap',
                            info: 'Space between items - a layout prop.',
                            control: numberInput({
                                bind: 'gap',
                                min: 0,
                                max: 16,
                                width: 70,
                                valueLabel: 'px',
                                commitOnChange: true
                            })
                        }),
                        wrapperOption({
                            label: 'Handle',
                            propName: 'SortableListProps.handle',
                            info: "'custom' draws no handle. Here, each row passes ctx.handleRef to a grip of its own, with a different icon.",
                            control: segmentedControl({
                                bind: 'handle',
                                fill: false,
                                options: ['start', 'end', 'item', 'custom']
                            })
                        }),
                        wrapperOption({
                            label: 'Compact',
                            propName: 'SortableListProps.compact',
                            control: switchInput({bind: 'compact'})
                        }),
                        wrapperOption({
                            label: 'List height',
                            info: 'With none, the list grows to fit its rows. maxHeight caps it at 200px, and height holds it at 200px even when short. With either one, extra rows scroll, and a drag near the edge scrolls the list.',
                            control: segmentedControl({
                                bind: 'sizing',
                                fill: false,
                                options: [
                                    {value: 'none', label: 'none'},
                                    {value: 'max', label: 'maxHeight'},
                                    {value: 'fixed', label: 'height'}
                                ]
                            })
                        }),
                        wrapperOption({
                            label: 'Disabled',
                            propName: 'SortableListProps.disabled',
                            control: switchInput({bind: 'disabled'})
                        })
                    ]
                })
            ],
            children: demoPanel({
                children: [
                    demoSection({
                        title: 'Playground',
                        intent: 'primary',
                        children: demoPlayground({
                            className: 'tb-sortable-list-panel__playground',
                            value: model.dims,
                            caption:
                                'Drag a handle, or Tab to one and use the keyboard. The remove buttons and the picker below are rendered by Toolbox.',
                            config: fmtDemoConfig<SortableListProps>('sortableList', {
                                ...model.playgroundProps,
                                getItemLabel: raw('it => it.name'),
                                itemRenderer: raw(
                                    model.handle === 'custom'
                                        ? '(it, ctx) => entryRow({entry: it, handleRef: ctx.handleRef, onRemove})'
                                        : 'it => entryRow({entry: it, onRemove})'
                                )
                            }),
                            children: vbox({
                                flex: 1,
                                children: [
                                    sortableList({
                                        ...model.playgroundProps,
                                        model,
                                        getItemLabel: entryLabel,
                                        itemRenderer: (it: Entry, ctx: SortableItemContext) =>
                                            entryRow({
                                                entry: it,
                                                handleRef:
                                                    model.handle === 'custom'
                                                        ? ctx.handleRef
                                                        : null,
                                                disabled: model.disabled,
                                                onRemove: model.disabled
                                                    ? null
                                                    : () => model.removeDim(it)
                                            })
                                    }),
                                    dimPicker()
                                ]
                            })
                        })
                    }),
                    demoSection({
                        title: 'Variants',
                        children: demoGrid({
                            columns: 2,
                            children: [
                                demoFrame({
                                    label: 'Horizontal',
                                    info: "vertical: false, wrap, gap: 6, outlined, handle: 'item', itemKey - plain strings, each outlined by the list",
                                    children: div({
                                        className:
                                            'tb-sortable-list-panel__pad tb-sortable-list-panel__tags',
                                        children: sortableList({
                                            model,
                                            bind: 'tabs',
                                            vertical: false,
                                            wrap: true,
                                            gap: 6,
                                            outlined: true,
                                            handle: 'item',
                                            itemKey: (it: string) => it,
                                            getItemLabel: (it: string) => it,
                                            itemRenderer: (it: string) => it
                                        })
                                    })
                                }),
                                demoFrame({
                                    label: 'Scrolling',
                                    info: 'value and onChange, height: 180, outlined - the items scroll inside the list; drag to an edge to auto-scroll',
                                    children: div({
                                        className: 'tb-sortable-list-panel__pad',
                                        children: sortableList({
                                            value: model.widgets,
                                            onChange: widgets => (model.widgets = widgets),
                                            outlined: true,
                                            height: 180,
                                            getItemLabel: entryLabel,
                                            itemRenderer: (it: Entry) => entryRow({entry: it})
                                        })
                                    })
                                }),
                                demoFrame({
                                    label: 'Compact',
                                    info: "outlined, compact, handle: 'end' - 24px rows, with the grip at the end of each row",
                                    children: div({
                                        className: 'tb-sortable-list-panel__pad',
                                        children: sortableList({
                                            model,
                                            bind: 'steps',
                                            outlined: true,
                                            compact: true,
                                            handle: 'end',
                                            getItemLabel: entryLabel,
                                            itemRenderer: (it: Entry) => entryRow({entry: it})
                                        })
                                    })
                                })
                            ]
                        })
                    })
                ]
            })
        });
    }
});

const entryRow = hoistCmp.factory<
    HoistProps & {
        entry: Entry;
        /** Renders the row's own grip as its handle, for `handle: 'custom'`. */
        handleRef?: SortableItemContext['handleRef'];
        disabled?: boolean;
        onRemove?: () => void;
    }
>({
    displayName: 'SortableEntryRow',
    model: false,
    render({entry, handleRef, disabled, onRemove}) {
        return hbox({
            className: 'tb-sortable-list-panel__row',
            children: [
                span({
                    omit: !handleRef,
                    ref: handleRef,
                    // The list adds the label but not a tab stop. A custom handle sets its own.
                    tabIndex: disabled ? -1 : 0,
                    className: 'tb-sortable-list-panel__grip',
                    children: gripLinesIcon({intent: 'primary'})
                }),
                span({className: 'tb-sortable-list-panel__name', children: entry.name}),
                filler(),
                entry.count != null
                    ? badge(`${entry.count} values`)
                    : span({className: 'tb-sortable-list-panel__meta', children: entry.meta}),
                button({
                    omit: !onRemove,
                    icon: Icon.x(),
                    intent: 'danger',
                    tooltip: `Remove ${entry.name}`,
                    onClick: onRemove
                })
            ]
        });
    }
});

// Toolbox's control for adding items, below the list. Leaves out the dimensions already chosen.
const dimPicker = hoistCmp.factory<SortableListPanelModel>({
    displayName: 'SortableDimPicker',
    render({model}) {
        const options = differenceBy(ALL_DIMS, model.dims, 'id').map(d => ({
            value: d.id,
            label: d.name
        }));
        return select({
            // A new key on each add clears the typed text.
            key: options.length,
            className: 'tb-sortable-list-panel__dim-picker',
            options,
            placeholder: options.length ? 'Add dimension...' : 'All dimensions added',
            disabled: model.disabled || !options.length,
            leftIcon: Icon.add(),
            width: null,
            enableFilter: true,
            hideDropdownIndicator: true,
            hideSelectedOptionCheck: true,
            onChange: id => model.addDim(find(ALL_DIMS, {id}))
        });
    }
});

const entryLabel = (it: Entry) => it.name;

class SortableListPanelModel extends HoistModel {
    @bindable accessor outlined = false;
    @bindable accessor gap = 0;
    @bindable accessor handle: SortableListProps['handle'] = 'start';
    @bindable accessor compact = false;
    @bindable accessor disabled = false;
    @bindable accessor sizing: 'none' | 'max' | 'fixed' = 'none';

    @bindableRef accessor dims: Entry[] = DIMS;
    @bindableRef accessor tabs: string[] = TABS;
    @bindableRef accessor widgets: Entry[] = WIDGETS;
    @bindableRef accessor steps: Entry[] = STEPS;

    /** The Playground list's plain-valued props. Props at their defaults are undefined, so the snippet leaves them out. */
    get playgroundProps(): PlaygroundListProps {
        const {outlined, gap, handle, compact, disabled, sizing} = this;
        return {
            bind: 'dims',
            maxHeight: sizing === 'max' ? LIST_HEIGHT : undefined,
            height: sizing === 'fixed' ? LIST_HEIGHT : undefined,
            outlined: outlined || undefined,
            gap: gap || undefined,
            handle: handle !== 'start' ? handle : undefined,
            compact: compact || undefined,
            disabled: disabled || undefined
        };
    }

    @action
    addDim(dim: Entry) {
        if (dim) this.dims = [...this.dims, dim];
    }

    @action
    removeDim(dim: Entry) {
        this.dims = this.dims.filter(it => it !== dim);
    }
}
