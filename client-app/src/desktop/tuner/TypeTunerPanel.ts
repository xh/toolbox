import {button} from '@xh/hoist/cmp/button';
import {grid} from '@xh/hoist/cmp/grid';
import {div, filler, hbox, span, vbox} from '@xh/hoist/cmp/layout';
import type {SizingMode} from '@xh/hoist/core';
import {hoistCmp, uses, XH} from '@xh/hoist/core';
import {clipboardButton} from '@xh/hoist/desktop/cmp/clipboard';
import {select} from '@xh/hoist/cmp/input';
import {segmentedControl} from '@xh/hoist/desktop/cmp/input';
import {panel} from '@xh/hoist/desktop/cmp/panel';
import {toolbar} from '@xh/hoist/desktop/cmp/toolbar';
import type {HotkeyConfig} from '@xh/hoist/desktop/hooks';
import {Icon} from '@xh/hoist/icon';
import classNames from 'classnames';
import type {TunerOption} from './TypeRounds';
import {RAMP, TOPICS} from './TypeRounds';
import './TypeTuner.scss';
import {TypeTunerModel} from './TypeTunerModel';

const MODES: SizingMode[] = ['tiny', 'compact', 'standard', 'large'];

/**
 * Docked panel for the type tuner. Renders nothing until the tuner is opened.
 */
export const typeTunerPanel = hoistCmp.factory({
    displayName: 'TypeTunerPanel',
    model: uses(TypeTunerModel),

    render({model}) {
        if (!model.open) return null;

        return panel({
            model: model.panelModel,
            className: 'tb-type-tuner',
            title: 'Type Tuner',
            icon: Icon.magic(),
            compactHeader: true,
            headerItems: [
                button({
                    icon: Icon.close(),
                    minimal: true,
                    tooltip: 'Close. Tuned values stay applied.',
                    onClick: () => (model.open = false)
                })
            ],
            hotkeys: hotkeys(model),
            tbar: toolbar({
                compact: true,
                children: [
                    segmentedControl({
                        bind: 'showTuned',
                        compact: true,
                        options: [
                            {value: false, label: 'All shipped'},
                            {value: true, label: 'All tuned'}
                        ]
                    }),
                    span({
                        className: 'tb-type-tuner__key',
                        title: 'Press X to turn every pick off or on at once',
                        children: 'X'
                    }),
                    filler(),
                    segmentedControl({
                        bind: 'view',
                        compact: true,
                        options: [
                            {value: 'rounds', label: 'Rounds'},
                            {value: 'census', label: 'Census'},
                            {value: 'export', label: 'Export'}
                        ]
                    })
                ]
            }),
            children: [
                toolbar({
                    compact: true,
                    children: [
                        span({className: 'xh-text-color-muted', children: 'App sizing mode'}),
                        filler(),
                        segmentedControl({
                            compact: true,
                            value: XH.sizingMode,
                            options: MODES.map(it => ({value: it, label: it})),
                            onChange: (mode: SizingMode) => model.setSizingMode(mode)
                        })
                    ]
                }),
                viewContent()
            ]
        });
    }
});

const viewContent = hoistCmp.factory<TypeTunerModel>(({model}) => {
    switch (model.view) {
        case 'census':
            return censusView();
        case 'export':
            return exportView();
        default:
            return roundsView();
    }
});

//------------------------------------------------------------------
// Rounds
//------------------------------------------------------------------
const roundsView = hoistCmp.factory<TypeTunerModel>(({model}) => {
    const {activeRound: round, rounds, activeRoundIdx, activeOption, picks} = model;

    return panel({
        className: 'tb-type-tuner__rounds',
        tbar: toolbar({
            compact: true,
            children: [
                button({
                    icon: Icon.chevronLeft(),
                    tooltip: 'Previous round  [',
                    onClick: () => model.stepRound(-1)
                }),
                select({
                    flex: 1,
                    value: round.id,
                    enableFilter: false,
                    options: TOPICS.map(topic => ({
                        label: topic,
                        options: rounds
                            .map((it, i) => ({round: it, num: i + 1}))
                            .filter(it => it.round.topic === topic)
                            .map(({round: it, num}) => ({
                                value: it.id,
                                label: `${num}. ${it.title}${picks[it.id] ? '  ✓' : ''}`
                            }))
                    })),
                    onChange: id => model.activateRound(id)
                }),
                button({
                    icon: Icon.chevronRight(),
                    tooltip: 'Next round  ]',
                    onClick: () => model.stepRound(1)
                })
            ]
        }),
        bbar: toolbar({
            compact: true,
            children: [
                button({
                    text: 'Apply all recommended',
                    icon: Icon.magic(),
                    tooltip: 'Pick the recommended option in every round that has one.',
                    onClick: () => model.applyRecommended()
                }),
                filler(),
                button({
                    text: 'Reset',
                    icon: Icon.reset(),
                    disabled: !model.hasChanges,
                    onClick: () => confirmReset(model)
                })
            ]
        }),
        children: div({
            className: 'tb-type-tuner__scroll',
            children: [
                div({
                    className: 'tb-type-tuner__eyebrow',
                    children: `Round ${activeRoundIdx + 1} of ${rounds.length} · ${round.topic}`
                }),
                div({className: 'tb-type-tuner__title', children: round.title}),
                div({className: 'tb-type-tuner__why', children: round.why}),
                div({
                    className: 'tb-type-tuner__look',
                    children: [Icon.eye(), span(round.lookAt)]
                }),
                vbox({
                    className: 'tb-type-tuner__options',
                    children: [
                        optionCard({
                            idx: 0,
                            label: 'Shipped, this round only',
                            note: round.shipped,
                            selected: !activeOption,
                            onClick: () => model.pickByIndex(0)
                        }),
                        ...round.options.map((option: TunerOption, i) =>
                            optionCard({
                                key: option.id,
                                idx: i + 1,
                                label: option.label,
                                note: option.note,
                                recommended: option.recommended,
                                selected: activeOption === option,
                                onClick: () => model.pickByIndex(i + 1)
                            })
                        )
                    ]
                })
            ]
        })
    });
});

const optionCard = hoistCmp.factory(({idx, label, note, recommended, selected, onClick}) =>
    hbox({
        className: classNames(
            'tb-type-tuner__option',
            selected && 'tb-type-tuner__option--selected'
        ),
        onClick,
        children: [
            span({className: 'tb-type-tuner__key', children: idx + 1}),
            vbox({
                flex: 1,
                children: [
                    hbox({
                        alignItems: 'baseline',
                        children: [
                            span({className: 'tb-type-tuner__option-label', children: label}),
                            span({
                                omit: !recommended,
                                className: 'tb-type-tuner__badge',
                                children: 'recommended'
                            })
                        ]
                    }),
                    span({className: 'tb-type-tuner__option-note', children: note})
                ]
            }),
            selected ? Icon.check({prefix: 'fas', intent: 'primary'}) : null
        ]
    })
);

function confirmReset(model: TypeTunerModel) {
    XH.confirm({
        title: 'Reset the tuner?',
        message: 'This clears every pick.',
        confirmProps: {text: 'Reset', intent: 'danger'},
        onConfirm: () => model.resetAll()
    });
}

//------------------------------------------------------------------
// Census
//------------------------------------------------------------------
const censusView = hoistCmp.factory<TypeTunerModel>(({model}) =>
    panel({
        tbar: toolbar({
            compact: true,
            children: [
                span({
                    className: 'tb-type-tuner__hint',
                    children: `Text sizes on this page. Ramp: ${RAMP.join(', ')}.`
                }),
                filler(),
                button({
                    icon: Icon.refresh(),
                    tooltip: 'Count again',
                    onClick: () => model.loadCensus()
                })
            ]
        }),
        bbar: toolbar({
            compact: true,
            children: span({
                className: 'tb-type-tuner__hint',
                children: 'Select a row to outline its text on the page.'
            })
        }),
        children: grid({model: model.censusGridModel})
    })
);

//------------------------------------------------------------------
// Export
//------------------------------------------------------------------
const exportView = hoistCmp.factory<TypeTunerModel>(({model}) =>
    panel({
        tbar: toolbar({
            compact: true,
            children: [
                span({className: 'tb-type-tuner__hint', children: 'Picked values as SCSS.'}),
                filler(),
                clipboardButton({
                    text: 'Copy',
                    getCopyText: () => model.exportText,
                    successMessage: 'Export copied to clipboard.'
                })
            ]
        }),
        children: div({className: 'tb-type-tuner__export', children: model.exportText})
    })
);

function hotkeys(model: TypeTunerModel): HotkeyConfig[] {
    const group = 'Type Tuner';
    return [
        ...[0, 1, 2, 3, 4, 5].map(idx => ({
            combo: String(idx + 1),
            label: idx === 0 ? 'Show shipped values for the round' : `Pick option ${idx + 1}`,
            group,
            global: true,
            onKeyDown: () => model.pickByIndex(idx)
        })),
        {
            combo: 'x',
            label: 'Flip the whole app between shipped and tuned',
            group,
            global: true,
            onKeyDown: () => (model.showTuned = !model.showTuned)
        },
        {
            combo: '[',
            label: 'Previous round',
            group,
            global: true,
            onKeyDown: () => model.stepRound(-1)
        },
        {
            combo: ']',
            label: 'Next round',
            group,
            global: true,
            onKeyDown: () => model.stepRound(1)
        }
    ];
}
