import {button} from '@xh/hoist/cmp/button';
import {div, filler, hbox, span, vbox} from '@xh/hoist/cmp/layout';
import type {SortableItemContext, SortableListProps} from '@xh/hoist/cmp/sortablelist';
import {sortableList} from '@xh/hoist/cmp/sortablelist';
import type {HoistProps} from '@xh/hoist/core';
import {creates, hoistCmp, HoistModel} from '@xh/hoist/core';
import {numberInput, select, switchInput} from '@xh/hoist/cmp/input';
import {segmentedControl, slider} from '@xh/hoist/desktop/cmp/input';
import {Icon} from '@xh/hoist/icon';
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
} from '../../common/Demo';
import {wrapper, wrapperOption, wrapperOptionGroup} from '../../common/Wrapper';
import './SortableListPanel.scss';

interface Entry {
    id: string;
    name: string;
    meta?: string;
}

/** The Playground list's plain-valued props, shared by the live list and its code snippet. */
interface PlaygroundListProps {
    bind: string;
    maxHeight?: number;
    height?: number;
    dividers?: boolean;
    gap?: number;
    handle?: SortableListProps['handle'];
    compact?: boolean;
    disabled?: boolean;
    dragRotation?: number;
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
            icon: Icon.gripVertical(),
            description: [
                'A `SortableList` is a container users reorder by dragging or with the keyboard.',
                'You render each item; the list draws the handles, the lifted item, the drop',
                'placeholder and the screen reader announcements. It writes nothing until a',
                'reorder completes, then writes `bind` and calls `onChange` once. Controls to',
                'add or remove items are your own, as in the Playground.',
                '',
                'Keyboard: Tab to a handle, Space to lift, arrow keys to move, Space to drop,',
                'Escape to cancel. Alt with an arrow key moves an item one place at once.'
            ],
            links: [
                {
                    url: '$TB/client-app/src/desktop/tabs/layout/SortableListPanel.ts',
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
                            label: 'Dividers',
                            propName: 'SortableListProps.dividers',
                            info: 'One border around the list, and a line between items.',
                            control: switchInput({bind: 'dividers'})
                        }),
                        wrapperOption({
                            label: 'Gap',
                            propName: 'SortableListProps.gap',
                            info: 'Pixels between items - a layout prop. A divider sits in the center of the gap.',
                            alignTop: true,
                            control: vbox({
                                width: 160,
                                children: [
                                    slider({
                                        bind: 'gap',
                                        min: 0,
                                        max: 16,
                                        stepSize: 1,
                                        labelRenderer: false
                                    }),
                                    numberInput({bind: 'gap', width: 80, min: 0, max: 16})
                                ]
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
                            label: 'Disabled',
                            propName: 'SortableListProps.disabled',
                            control: switchInput({bind: 'disabled'})
                        }),
                        wrapperOption({
                            label: 'Drag rotation',
                            propName: 'SortableListProps.dragRotation',
                            info: 'Degrees to tilt the item lifted by a pointer drag.',
                            alignTop: true,
                            control: vbox({
                                width: 160,
                                children: [
                                    slider({
                                        bind: 'dragRotation',
                                        min: 0,
                                        max: 5,
                                        stepSize: 1,
                                        labelRenderer: false
                                    }),
                                    numberInput({bind: 'dragRotation', width: 80, min: 0, max: 5})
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
                                "Drag a grip, or Tab to one and use the keyboard. The remove buttons and the picker below are the app's own.",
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
                                    info: "vertical: false, wrap, gap: 6, handle: 'item', itemKey - plain strings, drawn as tags",
                                    children: div({
                                        className:
                                            'tb-sortable-list-panel__pad tb-sortable-list-panel__tags',
                                        children: sortableList({
                                            model,
                                            bind: 'tabs',
                                            vertical: false,
                                            wrap: true,
                                            gap: 6,
                                            handle: 'item',
                                            itemKey: (it: string) => it,
                                            getItemLabel: (it: string) => it,
                                            itemRenderer: (it: string) =>
                                                span({
                                                    className: 'tb-sortable-list-panel__tag',
                                                    children: it
                                                })
                                        })
                                    })
                                }),
                                demoFrame({
                                    label: 'Scrolling',
                                    info: 'value and onChange, height: 180, dividers - the items scroll inside the list; drag to an edge to auto-scroll',
                                    children: div({
                                        className: 'tb-sortable-list-panel__pad',
                                        children: sortableList({
                                            value: model.widgets,
                                            onChange: widgets => (model.widgets = widgets),
                                            dividers: true,
                                            height: 180,
                                            getItemLabel: entryLabel,
                                            itemRenderer: (it: Entry) => entryRow({entry: it})
                                        })
                                    })
                                }),
                                demoFrame({
                                    label: 'Tilted drag',
                                    info: "dragRotation: 2, dividers, compact, handle: 'end' - the lifted item tilts while dragged by pointer",
                                    children: div({
                                        className: 'tb-sortable-list-panel__pad',
                                        children: sortableList({
                                            model,
                                            bind: 'steps',
                                            dividers: true,
                                            compact: true,
                                            handle: 'end',
                                            dragRotation: 2,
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
        handleRef?: SortableItemContext['handleRef'];
        onRemove?: () => void;
    }
>({
    displayName: 'SortableEntryRow',
    model: false,
    render({entry, handleRef, onRemove}) {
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
                span({className: 'tb-sortable-list-panel__meta', children: entry.meta}),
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

// The app's own control for adding items, below the list. Leaves out the dimensions already chosen.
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
    @bindable accessor dividers = true;
    @bindable accessor gap = 0;
    @bindable accessor handle: SortableListProps['handle'] = 'start';
    @bindable accessor compact = false;
    @bindable accessor disabled = false;
    @bindable accessor dragRotation = 0;
    @bindable accessor sizing: 'max' | 'fixed' = 'max';

    @bindableRef accessor dims: Entry[] = DIMS;
    @bindableRef accessor tabs: string[] = TABS;
    @bindableRef accessor widgets: Entry[] = WIDGETS;
    @bindableRef accessor steps: Entry[] = STEPS;

    /** The Playground list's plain-valued props. Props at their defaults are undefined, so the snippet leaves them out. */
    get playgroundProps(): PlaygroundListProps {
        const {dividers, gap, handle, compact, disabled, dragRotation, sizing} = this;
        return {
            bind: 'dims',
            ...(sizing === 'max' ? {maxHeight: 180} : {height: 180}),
            dividers: dividers || undefined,
            gap: gap || undefined,
            handle: handle !== 'start' ? handle : undefined,
            compact: compact || undefined,
            disabled: disabled || undefined,
            dragRotation: dragRotation || undefined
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
