import {badge} from '@xh/hoist/cmp/badge';
import {button} from '@xh/hoist/cmp/button';
import type {ChipProps} from '@xh/hoist/cmp/chip';
import {chip} from '@xh/hoist/cmp/chip';
import {grid, GridModel} from '@xh/hoist/cmp/grid';
import {switchInput, textInput} from '@xh/hoist/cmp/input';
import {div, hbox, span} from '@xh/hoist/cmp/layout';
import {text} from '@xh/hoist/cmp/text';
import type {ColorName, Intent} from '@xh/hoist/core';
import {creates, hoistCmp, HoistModel, managed} from '@xh/hoist/core';
import {iconPicker, intentInput, segmentedControl} from '@xh/hoist/desktop/cmp/input';
import {toolbar, toolbarSep} from '@xh/hoist/desktop/cmp/toolbar';
import {Icon} from '@xh/hoist/icon';
import {action, bindable, observableRef} from '@xh/hoist/mobx';
import {
    demoFrame,
    demoGrid,
    demoPanel,
    demoPlayground,
    demoSection,
    demoToolbar,
    fmtDemoConfig,
    raw
} from '../../../common/Demo';
import {wrapper, wrapperOption, wrapperOptionGroup} from '../../../common/Wrapper';
import './ChipPanel.scss';

type ChipStyle = 'filled' | 'minimal' | 'outlined';

const INTENTS: Intent[] = [null, 'primary', 'success', 'warning', 'danger'],
    STYLES: ChipStyle[] = ['filled', 'minimal', 'outlined'],
    COLORS: ColorName[] = ['purple', 'teal', 'yellow', 'rates', '#0a8f8a'],
    FILES = ['q3-positions-final-reconciled.csv', 'risk-limits.xlsx', 'jane.smith', 'EOD snapshot'],
    FILTERS = ['Open', 'Filled', 'Cancelled', 'Mine', 'Today'],
    STATUS_INTENTS: Record<string, Intent> = {
        Settled: 'success',
        Pending: 'warning',
        Failed: 'danger',
        Booked: 'primary',
        Draft: null
    };

export const chipPanel = hoistCmp.factory({
    displayName: 'ChipPanel',
    model: creates(() => ChipPanelModel),

    render({model}) {
        return wrapper({
            title: 'Chip',
            icon: Icon.tag(),
            description: [
                'A `Chip` labels an item with a status, a category or a value - alone, in a row',
                'of chips, or in a grid cell. It can be clicked, toggled with `active`, and',
                'removed. It takes no model and works on desktop and mobile.',
                '',
                'For a count attached to a title or a button, use a `Badge`. A chip can hold one.'
            ],
            links: [
                {
                    url: '$TB/client-app/src/desktop/tabs/components/general/ChipPanel.ts',
                    notes: 'This example.'
                },
                {url: '$HR/cmp/chip/README.md', text: 'Chip docs'},
                {url: '$HR/cmp/chip/Chip.ts', notes: 'Hoist component.'},
                {url: '$HR/cmp/chip/Chip.scss', notes: 'Styles.'},
                {url: '$HR/styles/vars.scss', notes: 'CSS variables, in the Chips block.'}
            ],
            options: [
                wrapperOptionGroup({
                    label: 'Playground',
                    icon: Icon.experiment(),
                    intent: 'primary',
                    children: [
                        wrapperOption({
                            label: 'Intent',
                            propName: 'ChipProps.intent',
                            info: 'Clear for a neutral chip.',
                            control: intentInput({bind: 'intent', enableClear: true})
                        }),
                        wrapperOption({
                            label: 'Color',
                            propName: 'ChipProps.color',
                            info: 'A color name or any CSS color. Wins over intent.',
                            control: segmentedControl({
                                bind: 'colorName',
                                fill: false,
                                compact: true,
                                options: [
                                    {value: null, label: 'none'},
                                    ...COLORS.map(value => ({value, label: value}))
                                ]
                            })
                        }),
                        wrapperOption({
                            label: 'Style',
                            info: 'minimal / outlined',
                            control: segmentedControl({
                                bind: 'chipStyle',
                                fill: false,
                                compact: true,
                                options: STYLES
                            })
                        }),
                        wrapperOption({
                            label: 'Size',
                            propName: 'ChipProps.size',
                            control: segmentedControl({
                                bind: 'size',
                                fill: false,
                                compact: true,
                                options: ['compact', 'standard', 'large']
                            })
                        }),
                        wrapperOption({
                            label: 'Icon',
                            propName: 'ChipProps.icon',
                            control: iconPicker({
                                bind: 'iconName',
                                valueField: 'name',
                                enableClear: true,
                                width: 120
                            })
                        }),
                        wrapperOption({
                            label: 'Text',
                            propName: 'ChipProps.children',
                            control: textInput({bind: 'text', width: 160, commitOnChange: true})
                        }),
                        wrapperOption({
                            label: 'Round',
                            propName: 'ChipProps.round',
                            control: switchInput({bind: 'round'})
                        }),
                        wrapperOption({
                            label: 'Clickable',
                            propName: 'ChipProps.onClick',
                            info: 'Toggles active on click.',
                            control: switchInput({bind: 'clickable'})
                        }),
                        wrapperOption({
                            label: 'Removable',
                            propName: 'ChipProps.onRemove',
                            control: switchInput({bind: 'removable'})
                        }),
                        wrapperOption({
                            label: 'Disabled',
                            propName: 'ChipProps.disabled',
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
                            value: model.lastEvent,
                            caption: 'Click the chip, its remove button, or press Backspace.',
                            config: fmtDemoConfig<ChipProps>('chip', model.chipConfig),
                            children: chip(model.chipProps)
                        })
                    }),
                    demoSection({
                        title: 'Styles and Intents',
                        note: 'Filled, minimal and outlined, for each intent and a custom color.',
                        children: demoFrame({
                            children: div({
                                className: 'tb-chip-panel__matrix',
                                children: [
                                    span(),
                                    ...[...INTENTS.map(it => it ?? 'none'), 'color'].map(h =>
                                        text({key: h, type: 'caption', children: h})
                                    ),
                                    ...STYLES.flatMap(style => [
                                        text({key: style, type: 'caption', children: style}),
                                        ...INTENTS.map(intent =>
                                            chip({
                                                key: `${style}-${intent}`,
                                                intent,
                                                ...styleProps(style),
                                                children: intent ?? 'Draft'
                                            })
                                        ),
                                        chip({
                                            key: `${style}-color`,
                                            color: 'purple',
                                            ...styleProps(style),
                                            children: 'Preset'
                                        })
                                    ])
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
                                    label: 'Sizes',
                                    info: "size: 'compact' | 'standard' | 'large', and round",
                                    children: hbox({
                                        className: 'tb-chip-panel__row',
                                        children: [
                                            ...(['compact', 'standard', 'large'] as const).map(
                                                size =>
                                                    chip({
                                                        key: size,
                                                        size,
                                                        intent: 'primary',
                                                        minimal: true,
                                                        icon: Icon.circle({prefix: 'fas'}),
                                                        children: size
                                                    })
                                            ),
                                            ...(['compact', 'standard', 'large'] as const).map(
                                                size =>
                                                    chip({
                                                        key: `${size}-round`,
                                                        size,
                                                        round: true,
                                                        outlined: true,
                                                        intent: 'success',
                                                        children: size
                                                    })
                                            )
                                        ]
                                    })
                                }),
                                demoFrame({
                                    label: 'Toggle',
                                    info: 'active + onClick - a row of filter chips',
                                    children: hbox({
                                        className: 'tb-chip-panel__row',
                                        children: FILTERS.map(f => {
                                            const active = model.activeFilters.includes(f);
                                            return chip({
                                                key: f,
                                                outlined: true,
                                                round: true,
                                                intent: 'primary',
                                                active,
                                                icon: active ? Icon.check() : null,
                                                onClick: () => model.toggleFilter(f),
                                                children: f
                                            });
                                        })
                                    })
                                }),
                                demoFrame({
                                    label: 'Removable',
                                    info: 'onRemove - click x, or focus and press Backspace',
                                    chip: button({
                                        text: 'Reset',
                                        minimal: true,
                                        size: 'compact',
                                        onClick: () => model.resetFiles()
                                    }),
                                    children: hbox({
                                        className: 'tb-chip-panel__row',
                                        children: model.files.length
                                            ? model.files.map(f =>
                                                  chip({
                                                      key: f,
                                                      outlined: true,
                                                      icon: Icon.file(),
                                                      maxWidth: 180,
                                                      title: f,
                                                      onRemove: () => model.removeFile(f),
                                                      children: f
                                                  })
                                              )
                                            : span('All removed.')
                                    })
                                }),
                                demoFrame({
                                    label: 'States',
                                    info: 'disabled, truncated at maxWidth: 140, rightIcon, a badge - hover each for its tooltip',
                                    children: hbox({
                                        className: 'tb-chip-panel__row',
                                        children: [
                                            chip({
                                                intent: 'primary',
                                                disabled: true,
                                                tooltip: 'Disabled until a fund is selected.',
                                                children: 'Disabled'
                                            }),
                                            chip({
                                                minimal: true,
                                                disabled: true,
                                                onRemove: () => {},
                                                children: 'Disabled'
                                            }),
                                            chip({
                                                minimal: true,
                                                intent: 'primary',
                                                maxWidth: 140,
                                                tooltip:
                                                    'Global Macro - Rates Relative Value (EMEA)',
                                                children:
                                                    'Global Macro - Rates Relative Value (EMEA)'
                                            }),
                                            chip({
                                                outlined: true,
                                                rightIcon: Icon.database(),
                                                tooltip: {
                                                    content: 'Three sources, one stale.',
                                                    intent: 'warning',
                                                    position: 'top'
                                                },
                                                children: 'Sources'
                                            }),
                                            chip({
                                                minimal: true,
                                                intent: 'danger',
                                                icon: Icon.warning(),
                                                children: [
                                                    'Errors ',
                                                    badge({
                                                        intent: 'danger',
                                                        tooltip: '3 errors in the last hour.',
                                                        children: 3
                                                    })
                                                ]
                                            })
                                        ]
                                    })
                                })
                            ]
                        })
                    }),
                    demoSection({
                        title: 'In a Toolbar',
                        note: 'Each chip takes the size of the buttons and inputs beside it.',
                        children: [
                            demoToolbar({compact: true, children: toolbarItems()}),
                            demoToolbar({children: toolbarItems()}),
                            demoFrame({
                                label: 'Large',
                                info: "size: 'large' on each item",
                                children: toolbar(toolbarItems('large'))
                            })
                        ]
                    }),
                    demoSection({
                        title: 'In Context',
                        note: 'Toggle chips in a toolbar, and a status column in a grid.',
                        children: demoGrid({
                            columns: 2,
                            children: statusGrid()
                        })
                    })
                ]
            })
        });
    }
});

const statusGrid = hoistCmp.factory<ChipPanelModel>({
    displayName: 'ChipStatusGrid',
    render({model}) {
        return demoFrame({
            label: 'Trades',
            info: 'chip in a renderer; toggle chips in a toolbar',
            children: div({
                className: 'tb-chip-panel__grid',
                children: [
                    toolbar({
                        children: [
                            text({type: 'caption', children: 'Show'}),
                            ...['Equities', 'Rates', 'FX', 'Credit'].map(desk =>
                                chip({
                                    key: desk,
                                    size: 'compact',
                                    round: true,
                                    minimal: true,
                                    active: model.activeDesks.includes(desk),
                                    onClick: () => model.toggleDesk(desk),
                                    children: desk
                                })
                            )
                        ]
                    }),
                    grid({model: model.gridModel})
                ]
            })
        });
    }
});

/** A button, an input and chips, at the given size or else the size of their toolbar. */
function toolbarItems(size?: ChipProps['size']) {
    return [
        button({size, icon: Icon.add(), text: 'New', intent: 'success'}),
        textInput({size, placeholder: 'Search...', leftIcon: Icon.search(), width: 140}),
        toolbarSep(),
        chip({size, intent: 'primary', minimal: true, children: 'Rates'}),
        chip({size, intent: 'success', minimal: true, icon: Icon.check(), children: 'Settled'}),
        chip({size, outlined: true, round: true, onRemove: () => {}, children: 'Mine'})
    ];
}

function styleProps(style: ChipStyle): Partial<ChipProps> {
    return {minimal: style === 'minimal', outlined: style === 'outlined'};
}

/** Adds the value to the list, or removes it if present. */
function toggle(values: string[], value: string): string[] {
    return values.includes(value) ? values.filter(it => it !== value) : [...values, value];
}

class ChipPanelModel extends HoistModel {
    @bindable accessor intent: Intent = 'primary';
    @bindable accessor colorName: ColorName = null;
    @bindable accessor chipStyle: ChipStyle = 'minimal';
    @bindable accessor size: ChipProps['size'] = 'standard';
    @bindable accessor iconName: string = 'tag';
    @bindable accessor text = 'Rates desk';
    @bindable accessor round = false;
    @bindable accessor clickable = true;
    @bindable accessor active = false;
    @bindable accessor removable = false;
    @bindable accessor disabled = false;
    @bindable accessor lastEvent: string = null;

    @observableRef accessor activeFilters: string[] = ['Open', 'Mine'];
    @observableRef accessor activeDesks: string[] = ['Equities', 'FX'];
    @observableRef accessor files: string[] = [...FILES];

    @managed gridModel = new GridModel({
        store: {idSpec: 'trade'},
        columns: [
            {field: 'trade', width: 90},
            {
                field: 'status',
                width: 100,
                renderer: v => chip({intent: STATUS_INTENTS[v], minimal: true, children: v})
            },
            {field: {name: 'qty', type: 'number'}, headerName: 'Qty', flex: 1, align: 'right'}
        ]
    });

    constructor() {
        super();
        this.gridModel.loadData([
            {trade: 'T-40213', status: 'Settled', qty: 25000},
            {trade: 'T-40214', status: 'Pending', qty: -3195},
            {trade: 'T-40217', status: 'Failed', qty: 12500},
            {trade: 'T-40218', status: 'Booked', qty: 880},
            {trade: 'T-40220', status: 'Draft', qty: 1200}
        ]);
    }

    @action
    toggleFilter(f: string) {
        this.activeFilters = toggle(this.activeFilters, f);
    }

    @action
    toggleDesk(desk: string) {
        this.activeDesks = toggle(this.activeDesks, desk);
    }

    @action
    removeFile(f: string) {
        this.files = this.files.filter(it => it !== f);
    }

    @action
    resetFiles() {
        this.files = [...FILES];
    }

    /** Props for the Playground snippet. Options at their default resolve to undefined. */
    get chipConfig() {
        const {intent, colorName, chipStyle, size, iconName, text, round} = this,
            {clickable, active, removable, disabled} = this;
        return {
            intent: !colorName && intent ? intent : undefined,
            color: colorName ?? undefined,
            minimal: chipStyle === 'minimal' || undefined,
            outlined: chipStyle === 'outlined' || undefined,
            size: size !== 'standard' ? size : undefined,
            round: round || undefined,
            icon: iconName ? raw(`Icon.${iconName}()`) : undefined,
            onClick: clickable ? raw('() => model.toggle()') : undefined,
            active: clickable ? active : undefined,
            onRemove: removable ? raw('() => model.remove()') : undefined,
            disabled: disabled || undefined,
            children: text
        };
    }

    /** Props for the Playground chip. */
    get chipProps(): ChipProps {
        const {intent, colorName, chipStyle, size, iconName, text, round} = this,
            {clickable, active, removable, disabled} = this;
        return {
            intent,
            color: colorName,
            ...styleProps(chipStyle),
            size,
            round,
            icon: iconName ? Icon.get(iconName) : null,
            active: clickable ? active : null,
            onClick: clickable
                ? () => {
                      this.active = !active;
                      this.lastEvent = `onClick - active: ${!active}`;
                  }
                : null,
            onRemove: removable ? e => (this.lastEvent = `onRemove (${e.type})`) : null,
            disabled,
            children: text
        };
    }
}
