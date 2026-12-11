import type {CardProps} from '@xh/hoist/cmp/card';
import {card} from '@xh/hoist/cmp/card';
import {a, div, filler, hbox, img, span, vbox} from '@xh/hoist/cmp/layout';
import {tooltip} from '@xh/hoist/cmp/tooltip';
import type {ReactElement, ReactNode} from 'react';
import type {ElementSpec} from '@xh/hoist/core';
import {hoistCmp, uses, XH} from '@xh/hoist/core';
import {button} from '@xh/hoist/cmp/button';
import type {SliderProps} from '@xh/hoist/desktop/cmp/input';
import {colorInput, iconPicker, segmentedControl, slider} from '@xh/hoist/desktop/cmp/input';
import {textInput} from '@xh/hoist/cmp/input';
import {panel} from '@xh/hoist/desktop/cmp/panel';
import {Icon} from '@xh/hoist/icon';
import {FaviconModel} from '../FaviconModel';
import type {FaviconShape} from '../lib/FaviconSpec';
import {MAX_PADDING, MAX_RADIUS} from '../lib/FaviconSpec';
import {FAVICON_PRESETS} from '../lib/Presets';
import {toHexColor} from '../lib/Colors';

const SHAPE_OPTIONS: {value: FaviconShape; label: string}[] = [
    {value: 'none', label: 'None'},
    {value: 'square', label: 'Square'},
    {value: 'rounded', label: 'Rounded'},
    {value: 'circle', label: 'Circle'}
];

/** Left-hand column of design controls. */
export const controlsPanel = hoistCmp.factory({
    displayName: 'ControlsPanel',
    model: uses(FaviconModel),
    className: 'tb-favicons-controls',

    render({model, className}) {
        return panel({
            className,
            width: 320,
            flex: 'none',
            scrollable: true,
            children: vbox({
                flex: 'none',
                gap: 8,
                padding: 8,
                children: [presetsCard(), iconCard(), colorsCard(), shapeCard(), appCard()]
            }),
            bbar: [
                fontAwesomeCredit(),
                filler(),
                button({
                    text: 'Reset',
                    icon: Icon.reset(),
                    tooltip: 'Restore the default design (keeps your app name)',
                    onClick: () => model.reset()
                })
            ]
        });
    }
});

//------------------
// Cards
//------------------
const presetsCard = hoistCmp.factory({
    model: uses(FaviconModel),
    render({model}) {
        const {presetThumbs, activePresetIdx} = model;
        return controlCard({
            title: 'Presets',
            children: [
                hbox({
                    justifyContent: 'space-between',
                    overflow: 'visible',
                    children: FAVICON_PRESETS.map((p, idx) =>
                        button({
                            key: p.name,
                            className: 'tb-favicons-controls__preset',
                            icon: img({src: presetThumbs[idx], alt: '', width: 28, height: 28}),
                            active: idx === activePresetIdx,
                            tooltip: p.name,
                            'aria-label': `Apply preset ${p.name}`,
                            padding: 3,
                            onClick: () => model.applyPreset(p)
                        })
                    )
                }),
                button({
                    text: 'Surprise me',
                    icon: Icon.random(),
                    intent: 'primary',
                    outlined: true,
                    onClick: () => model.surpriseMe()
                })
            ]
        });
    }
});

const iconCard = hoistCmp.factory({
    model: uses(FaviconModel),
    render({model}) {
        return controlCard({
            title: 'Icon',
            children: [
                iconPicker({
                    value: model.pickerValue,
                    onChange: v => model.setIconFromPicker(v),
                    icons: XH.glyphService.pickerIcons,
                    prefix: model.prefix,
                    enableClear: false,
                    columns: 9,
                    maxMenuHeight: 360,
                    popoverPosition: 'right-top',
                    width: '100%'
                }),
                segmentedControl({
                    value: model.prefix,
                    onChange: v => (model.preferredPrefix = v),
                    options: model.weightOptions,
                    compact: true,
                    fill: true
                })
            ]
        });
    }
});

const colorsCard = hoistCmp.factory({
    model: uses(FaviconModel),
    render({model}) {
        return controlCard({
            title: 'Colors',
            children: [
                hbox({
                    alignItems: 'flex-end',
                    gap: 4,
                    children: [
                        fieldRow({
                            label: 'Glyph',
                            flex: 1,
                            children: colorInput({
                                width: '100%',
                                value: model.fgColor,
                                onChange: v => (model.fgColor = toHexColor(v) ?? model.fgColor)
                            })
                        }),
                        button({
                            marginBottom: 1,
                            icon: Icon.arrowRightArrowLeft(),
                            tooltip: 'Swap glyph and backdrop colors',
                            onClick: () => model.swapColors()
                        }),
                        fieldRow({
                            label: 'Backdrop',
                            flex: 1,
                            children: colorInput({
                                width: '100%',
                                value: model.bgColor,
                                onChange: v => (model.bgColor = toHexColor(v) ?? model.bgColor)
                            })
                        })
                    ]
                }),
                hint('Backdrop also colors the touch icon, preloader and manifest.')
            ]
        });
    }
});

const shapeCard = hoistCmp.factory({
    model: uses(FaviconModel),
    render({model}) {
        return controlCard({
            title: 'Shape',
            children: [
                segmentedControl({
                    value: model.shape,
                    onChange: v => model.setShape(v),
                    options: SHAPE_OPTIONS,
                    compact: true,
                    fill: true
                }),
                model.shape === 'rounded'
                    ? fieldRow({
                          label: 'Corner radius',
                          value: `${model.radius}%`,
                          children: rangeSlider({
                              model,
                              bind: 'radius',
                              max: MAX_RADIUS,
                              labelStepSize: 10
                          })
                      })
                    : null,
                fieldRow({
                    label: 'Padding',
                    value: `${model.padding}%`,
                    children: rangeSlider({
                        model,
                        bind: 'padding',
                        max: MAX_PADDING,
                        labelStepSize: 10
                    })
                })
            ]
        });
    }
});

const appCard = hoistCmp.factory({
    model: uses(FaviconModel),
    render({model}) {
        return controlCard({
            title: 'App',
            children: [
                fieldRow({
                    label: 'App name',
                    children: textInput({
                        model,
                        bind: 'appName',
                        commitOnChange: true,
                        placeholder: 'My App',
                        width: '100%'
                    })
                }),
                hint([
                    'Labels the previews and names the download - ',
                    span({className: 'tb-favicons-controls__nowrap', children: model.zipFileName})
                ])
            ]
        });
    }
});

//------------------
// Helpers
//------------------
/**
 * A control-column card, with a consistent gap between its rows. Content overflow stays visible so
 * focus rings and the preset hover lift are not clipped at the card's inner edge.
 */
function controlCard(props: ElementSpec<CardProps>) {
    return card({contentBoxProps: {gap: 8, overflow: 'visible'}, ...props});
}

/**
 * A labelled input row. Sliders pass their current value to show beside the label, rather than
 * over the tick labels.
 */
function fieldRow({
    label,
    value,
    flex,
    children
}: {
    label: string;
    value?: string;
    /**
     * Flex for a row that shares a line with others. The row then starts from zero width, so an
     * input's natural width does not widen the card.
     */
    flex?: number;
    children: ReactElement;
}) {
    return vbox({
        flex,
        width: flex ? 0 : null,
        gap: 2,
        overflow: 'visible',
        children: [
            hbox({
                className: 'tb-favicons-controls__row-label',
                alignItems: 'baseline',
                children: [
                    span(label),
                    filler(),
                    value
                        ? span({className: 'tb-favicons-controls__row-value', children: value})
                        : null
                ]
            }),
            children
        ]
    });
}

/** A full-width slider from 0, sized to sit within the controls column. */
function rangeSlider(props: SliderProps) {
    return slider({min: 0, width: '100%', paddingLeft: 10, paddingRight: 14, ...props});
}

/** Footer link to the Font Awesome catalog, with a note on the Pro license apps need. */
function fontAwesomeCredit() {
    return hbox({
        className: 'tb-favicons-controls__credit',
        alignItems: 'center',
        gap: 6,
        children: [
            a({
                href: 'https://fontawesome.com/icons',
                target: '_blank',
                rel: 'noopener noreferrer',
                children: 'Icons via Font Awesome Pro'
            }),
            tooltip({
                content:
                    'These glyphs come from Font Awesome Pro. Apps need their own Pro license to use them.',
                position: 'top',
                children: Icon.info()
            })
        ]
    });
}

function hint(content: ReactNode) {
    return div({className: 'tb-favicons-controls__hint', children: content});
}
