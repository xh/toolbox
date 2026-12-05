import {chip} from '@xh/hoist/cmp/chip';
import {div, filler, hbox, span, vbox} from '@xh/hoist/cmp/layout';
import type {SortableItemContext, SortableListProps} from '@xh/hoist/cmp/sortablelist';
import {sortableList} from '@xh/hoist/cmp/sortablelist';
import type {HoistProps} from '@xh/hoist/core';
import {creates, hoistCmp, HoistModel, XH} from '@xh/hoist/core';
import {numberInput, select, switchInput} from '@xh/hoist/cmp/input';
import {segmentedControl, slider} from '@xh/hoist/desktop/cmp/input';
import {Icon} from '@xh/hoist/icon';
import {bindable, bindableRef} from '@xh/hoist/mobx';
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
    locked?: boolean;
}

/** The Playground list's plain-valued props, shared by the live list and its code snippet. */
interface PlaygroundListProps {
    bind: string;
    maxHeight?: number;
    height?: number;
    variant?: SortableListProps['variant'];
    handle?: SortableListProps['handle'];
    compact?: boolean;
    disabled?: boolean;
    scrollAcceleration?: number;
    removable?: boolean;
    showRemoveOnHover?: boolean;
    emptyText: string;
    addText?: string;
}

const DIMS: Entry[] = [
        {id: 'region', name: 'Region', meta: 'string'},
        {id: 'sector', name: 'Sector', meta: 'string'},
        {id: 'fund', name: 'Fund', meta: 'string'},
        {id: 'trader', name: 'Trader', meta: 'string'},
        {id: 'book', name: 'Book', meta: 'string'},
        {id: 'ccy', name: 'Currency', meta: 'string'}
    ],
    // Dimensions the Playground's picker can add, beyond those it starts with.
    MORE_DIMS: Entry[] = [
        {id: 'strategy', name: 'Strategy', meta: 'string'},
        {id: 'account', name: 'Account', meta: 'string'},
        {id: 'country', name: 'Country', meta: 'string'},
        {id: 'assetClass', name: 'Asset class', meta: 'string'}
    ],
    ALL_DIMS: Entry[] = [...DIMS, ...MORE_DIMS],
    TABS: string[] = ['Positions', 'Orders', 'Risk', 'News', 'Admin'],
    WIDGETS: Entry[] = [
        'Blotter',
        'P&L chart',
        'Exposure',
        'Limits',
        'Watchlist',
        'Alerts',
        'Calendar',
        'News feed',
        'Order book',
        'Fills',
        'Greeks',
        'Scenario',
        'Notes',
        'Heatmap'
    ].map((name, i) => ({id: `w${i}`, name, meta: `widget ${i + 1}`})),
    COLUMNS: Entry[] = [
        {id: 'symbol', name: 'Symbol', meta: 'locked', locked: true},
        {id: 'qty', name: 'Quantity'},
        {id: 'px', name: 'Price'},
        {id: 'mv', name: 'Mkt Value'},
        {id: 'pnl', name: 'P&L', meta: 'locked', locked: true}
    ],
    STEPS: Entry[] = [
        {id: 's1', name: 'Load positions', meta: 'source'},
        {id: 's2', name: 'Filter to open', meta: 'filter'},
        {id: 's3', name: 'Group by desk', meta: 'transform'}
    ],
    // The library's default `scrollAcceleration`, left out of the snippet.
    DEFAULT_SCROLL_ACCELERATION = 15;

export const sortableListPanel = hoistCmp.factory({
    displayName: 'SortableListPanel',
    model: creates(() => SortableListPanelModel),

    render({model}) {
        return wrapper({
            title: 'SortableList',
            icon: Icon.gripVertical(),
            description: [
                'A `SortableList` lets users reorder items by dragging or with the keyboard. You',
                'render each item; the list draws the handles, the lifted item, the drop',
                'placeholder and the screen reader announcements. It writes nothing until a',
                'reorder completes, then writes `bind` and calls `onReorder` once.',
                '',
                'Keyboard: Tab to a handle, Space to lift, arrow keys to move, Space to drop,',
                'Escape to cancel. Alt with an arrow key moves an item one place at once.'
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
                    info: 'Drives the Playground list.',
                    icon: Icon.experiment(),
                    intent: 'primary',
                    children: [
                        wrapperOption({
                            label: 'Sizing',
                            info: 'maxHeight fits the items, then scrolls. A fixed height keeps its size.',
                            control: segmentedControl({
                                bind: 'sizing',
                                fill: false,
                                options: [
                                    {value: 'max', label: 'maxHeight'},
                                    {value: 'fixed', label: 'height'}
                                ]
                            })
                        }),
                        wrapperOption({
                            label: 'Variant',
                            propName: 'SortableListProps.variant',
                            control: segmentedControl({
                                bind: 'variant',
                                fill: false,
                                options: ['plain', 'divided', 'spaced']
                            })
                        }),
                        wrapperOption({
                            label: 'Handle',
                            propName: 'SortableListProps.handle',
                            info: "'custom' draws no handle - each row passes ctx.handleRef to its own grip.",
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
                            label: 'Removable',
                            propName: 'SortableListProps.removable',
                            control: switchInput({bind: 'removable'})
                        }),
                        wrapperOption({
                            label: 'Remove on hover',
                            propName: 'SortableListProps.showRemoveOnHover',
                            control: switchInput({
                                bind: 'showRemoveOnHover',
                                disabled: !model.removable
                            })
                        }),
                        wrapperOption({
                            label: 'Add row',
                            info: 'A built-in button (getNewItem), or a picker of your own (addRenderer).',
                            control: segmentedControl({
                                bind: 'addMode',
                                fill: false,
                                options: [
                                    {value: 'none', label: 'none'},
                                    {value: 'button', label: 'getNewItem'},
                                    {value: 'picker', label: 'addRenderer'}
                                ]
                            })
                        }),
                        wrapperOption({
                            label: 'Disabled',
                            propName: 'SortableListProps.disabled',
                            control: switchInput({bind: 'disabled'})
                        }),
                        wrapperOption({
                            label: 'Scroll acceleration',
                            propName: 'SortableListProps.scrollAcceleration',
                            info: 'Auto-scroll speed while dragging near an edge. Add items to make the list scroll.',
                            alignTop: true,
                            control: vbox({
                                width: 160,
                                children: [
                                    slider({
                                        bind: 'scrollAcceleration',
                                        min: 5,
                                        max: 40,
                                        stepSize: 5,
                                        labelRenderer: false
                                    }),
                                    numberInput({
                                        bind: 'scrollAcceleration',
                                        width: 80,
                                        min: 5,
                                        max: 40
                                    })
                                ]
                            })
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
                                'Drag a grip, or Tab to one and use the keyboard. Delete or Backspace on a grip removes its item.',
                            config: fmtDemoConfig<SortableListProps>('sortableList', {
                                ...model.playgroundProps,
                                getItemLabel: raw('it => it.name'),
                                itemRenderer: raw(
                                    model.handle === 'custom'
                                        ? '(it, ctx) => entryRow({entry: it, handleRef: ctx.handleRef})'
                                        : 'it => entryRow({entry: it})'
                                ),
                                getNewItem:
                                    model.addMode === 'button'
                                        ? raw('() => model.newDim()')
                                        : undefined,
                                addRenderer:
                                    model.addMode === 'picker'
                                        ? raw(
                                              '({add, value, disabled}) => dimPicker({add, chosen: value, disabled})'
                                          )
                                        : undefined
                            }),
                            children: sortableList({
                                ...model.playgroundProps,
                                model,
                                flex: 1,
                                getItemLabel: entryLabel,
                                itemRenderer: (it: Entry, ctx: SortableItemContext) =>
                                    entryRow({
                                        entry: it,
                                        handleRef: model.handle === 'custom' ? ctx.handleRef : null
                                    }),
                                getNewItem:
                                    model.addMode === 'button' ? () => model.newDim() : null,
                                addRenderer:
                                    model.addMode === 'picker'
                                        ? ({add, value, disabled}) =>
                                              dimPicker({add, chosen: value, disabled})
                                        : null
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
                                    info: "orientation: 'horizontal', wrap, handle: 'item', itemKey - plain strings, drawn as chips",
                                    children: div({
                                        className:
                                            'tb-sortable-list-panel__pad tb-sortable-list-panel__chips',
                                        children: sortableList({
                                            model,
                                            bind: 'tabs',
                                            orientation: 'horizontal',
                                            wrap: true,
                                            handle: 'item',
                                            itemKey: (it: string) => it,
                                            getItemLabel: (it: string) => it,
                                            itemRenderer: (it: string) =>
                                                chip({outlined: true, size: 'large', children: it})
                                        })
                                    })
                                }),
                                demoFrame({
                                    label: 'Scrolling',
                                    info: "value and onReorder, height: 180, variant: 'divided' - the items scroll inside the list; drag to an edge to auto-scroll",
                                    children: div({
                                        className: 'tb-sortable-list-panel__pad',
                                        children: sortableList({
                                            value: model.widgets,
                                            onReorder: e => (model.widgets = e.items),
                                            variant: 'divided',
                                            height: 180,
                                            getItemLabel: entryLabel,
                                            itemRenderer: (it: Entry) => entryRow({entry: it})
                                        })
                                    })
                                }),
                                demoFrame({
                                    label: 'Locked items',
                                    info: "variant: 'spaced', removable, isItemMovable, isItemRemovable - a locked item can't be dragged or removed, but others still move past it",
                                    children: div({
                                        className: 'tb-sortable-list-panel__pad',
                                        children: sortableList({
                                            model,
                                            bind: 'columns',
                                            variant: 'spaced',
                                            removable: true,
                                            isItemMovable: (it: Entry) => !it.locked,
                                            isItemRemovable: (it: Entry) => !it.locked,
                                            getItemLabel: entryLabel,
                                            itemRenderer: (it: Entry) => entryRow({entry: it})
                                        })
                                    })
                                }),
                                stepsEditor()
                            ]
                        })
                    })
                ]
            })
        });
    }
});

const entryRow = hoistCmp.factory<
    HoistProps & {entry: Entry; handleRef?: SortableItemContext['handleRef']}
>({
    displayName: 'SortableEntryRow',
    model: false,
    render({entry, handleRef}) {
        return hbox({
            className: 'tb-sortable-list-panel__row',
            children: [
                span({
                    omit: !handleRef,
                    ref: handleRef,
                    className: 'tb-sortable-list-panel__grip',
                    children: Icon.gripVertical()
                }),
                span({className: 'tb-sortable-list-panel__name', children: entry.name}),
                filler(),
                span({className: 'tb-sortable-list-panel__meta', children: entry.meta})
            ]
        });
    }
});

// Leaves out the dimensions already in the list. Focus stays here, ready for the next pick.
const dimPicker = hoistCmp.factory<
    HoistProps & {add: (e: Entry) => void; chosen: Entry[]; disabled: boolean}
>({
    displayName: 'SortableDimPicker',
    model: false,
    render({add, chosen, disabled}) {
        const options = differenceBy(ALL_DIMS, chosen, 'id').map(d => ({
            value: d.id,
            label: d.name
        }));
        return select({
            // A new key on each add clears the typed text. The list refocuses it after the add.
            key: options.length,
            className: 'tb-sortable-list-panel__dim-picker',
            options,
            placeholder: options.length ? 'Add dimension...' : 'All dimensions added',
            disabled: disabled || !options.length,
            leftIcon: Icon.add(),
            flex: 1,
            enableFilter: true,
            hideDropdownIndicator: true,
            hideSelectedOptionCheck: true,
            onChange: id => add(find(ALL_DIMS, {id}))
        });
    }
});

const stepsEditor = hoistCmp.factory<SortableListPanelModel>({
    displayName: 'SortableStepsEditor',
    render({model}) {
        return demoFrame({
            label: 'Detail rows',
            info: "detailRenderer, variant: 'divided', compact, handle at end - click a row or its chevron",
            children: div({
                className: 'tb-sortable-list-panel__pad',
                children: sortableList({
                    model,
                    bind: 'steps',
                    variant: 'divided',
                    compact: true,
                    handle: 'end',
                    getItemLabel: entryLabel,
                    itemRenderer: (it: Entry) => entryRow({entry: it}),
                    detailRenderer: (it: Entry) =>
                        div({
                            className: 'tb-sortable-list-panel__detail',
                            children: `Settings for "${it.name}" - this slot spans the list's width.`
                        })
                })
            })
        });
    }
});

const entryLabel = (it: Entry) => it.name;

class SortableListPanelModel extends HoistModel {
    @bindable accessor variant: SortableListProps['variant'] = 'divided';
    @bindable accessor handle: SortableListProps['handle'] = 'start';
    @bindable accessor compact = false;
    @bindable accessor disabled = false;
    @bindable accessor scrollAcceleration = DEFAULT_SCROLL_ACCELERATION;
    @bindable accessor sizing: 'max' | 'fixed' = 'max';
    @bindable accessor removable = true;
    @bindable accessor addMode: 'none' | 'button' | 'picker' = 'picker';
    @bindable accessor showRemoveOnHover = false;

    @bindableRef accessor dims: Entry[] = DIMS;
    @bindableRef accessor tabs: string[] = TABS;
    @bindableRef accessor widgets: Entry[] = WIDGETS;
    @bindableRef accessor columns: Entry[] = COLUMNS;
    @bindableRef accessor steps: Entry[] = STEPS;

    /**
     * The Playground list's plain-valued props. Props at their defaults are undefined, so the
     * snippet leaves them out. A cleared scroll acceleration falls back to the default.
     */
    get playgroundProps(): PlaygroundListProps {
        const {variant, handle, compact, disabled, scrollAcceleration, removable} = this,
            {showRemoveOnHover, addMode, sizing} = this;
        return {
            bind: 'dims',
            ...(sizing === 'max' ? {maxHeight: 230} : {height: 230}),
            variant: variant !== 'plain' ? variant : undefined,
            handle: handle !== 'start' ? handle : undefined,
            compact: compact || undefined,
            disabled: disabled || undefined,
            scrollAcceleration:
                scrollAcceleration != null && scrollAcceleration !== DEFAULT_SCROLL_ACCELERATION
                    ? scrollAcceleration
                    : undefined,
            removable: removable || undefined,
            showRemoveOnHover: (removable && showRemoveOnHover) || undefined,
            emptyText: 'No dimensions',
            addText: addMode === 'button' ? 'Add dimension...' : undefined
        };
    }

    /** The data for a new item - the list adds it through `bind`. */
    newDim(): Entry {
        return {id: XH.genId(), name: `New dimension ${++this.newDimCount}`, meta: 'string'};
    }

    //------------------------
    // Implementation
    //------------------------
    private newDimCount = 0;
}
