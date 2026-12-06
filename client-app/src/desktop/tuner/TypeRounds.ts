import type {SizingMode} from '@xh/hoist/core';

/** CSS custom property name to value. */
export type VarMap = Record<string, string>;

/** A pixel height for each grid sizing mode. */
export type ModeHeights = Record<SizingMode, number>;

/** Grid heights that Hoist holds in TypeScript, so a var cannot set them. */
export interface GridHeights {
    rows: ModeHeights;
    headers: ModeHeights;
    groups: ModeHeights;
}

export interface TunerOption {
    id: string;
    label: string;
    note: string;
    /** True for the option proposed as the starting point. */
    recommended?: boolean;
    vars?: VarMap;
    /** Extra rules, for a change that vars cannot express. Written as given. */
    css?: string;
    /** Heights for one or more of rows, headers and groups. A later round wins over an earlier one. */
    gridHeights?: Partial<GridHeights>;
    /** Google Fonts stylesheet to load when the option is picked. */
    fontHref?: string;
}

/** Topics for grouping rounds in the picker, in display order. */
export const TOPICS = ['Scale', 'Grids', 'Dense text', 'Fonts', 'Leading and weight'] as const;

export type TunerTopic = (typeof TOPICS)[number];

/** One decision, shown as a set of options to flip between. */
export interface TunerRound {
    id: string;
    topic: TunerTopic;
    title: string;
    why: string;
    lookAt: string;
    /** What Hoist ships today, shown on the first card. */
    shipped: string;
    options: TunerOption[];
}

/** The proposed type ramp, in px. The census flags any size that is not on it. */
export const RAMP = [10, 11, 12, 13, 14, 16, 20, 24];

/** Selector for the tuner's own rules. It must win over an app override on `body.xh-app`. */
export const SCOPE = 'body.xh-app.xh-app.xh-app';

const GRID = `${SCOPE} *:not(.xh-data-view) > .xh-ag-grid`;
const DENSE_GRID = `${GRID}--tiny, ${GRID}--compact`;

const modes = (tiny: number, compact: number, standard: number, large: number): ModeHeights => ({
    tiny,
    compact,
    standard,
    large
});

/** Grid text size for each sizing mode. Header sizes follow in Hoist. */
const gridText = (tiny: number, compact: number, standard: number, large: number): VarMap => ({
    '--xh-grid-tiny-font-size': `${tiny}px`,
    '--xh-grid-compact-font-size': `${compact}px`,
    '--xh-grid-font-size': `${standard}px`,
    '--xh-grid-large-font-size': `${large}px`
});

/** Cell padding for each sizing mode. Header padding matches, with a floor of 4px. */
const gridPad = (tiny: number, compact: number, standard: number, large: number): VarMap => {
    const head = (v: number) => `${Math.max(v, 4)}px`;
    return {
        '--xh-grid-tiny-cell-padding-inline': `${tiny}px`,
        '--xh-grid-tiny-header-padding-inline': head(tiny),
        '--xh-grid-compact-cell-padding-inline': `${compact}px`,
        '--xh-grid-compact-header-padding-inline': head(compact),
        '--xh-grid-cell-padding-inline': `${standard}px`,
        '--xh-grid-header-padding-inline': head(standard),
        '--xh-grid-large-cell-padding-inline': `${large}px`,
        '--xh-grid-large-header-padding-inline': head(large)
    };
};

/** One height for the standard panel header and the standard toolbar. */
const barVars = (height: number): VarMap => ({
    '--xh-title-height': `${height}px`,
    '--xh-toolbar-min-size': `${height}px`
});

/** Block padding of a standard toolbar. Hoist ships 5px, which holds a toolbar at 41px. */
const toolbarPad = (px: number) =>
    `${SCOPE} .xh-toolbar:not(.xh-toolbar--compact):not(.xh-toolbar--vertical) { padding-block: ${px}px; }`;

/**
 * Font features as a rule, not a var. A rule comes after the vars of every round, so it wins over
 * the reset that the Inter option of the app font round makes.
 */
const features = (value: string) => `${SCOPE} { --xh-font-feature-settings: ${value}; }`;

/** Title size and weight, the same for panels and dialogs. */
const titleVars = (size: number, weight: number): VarMap => ({
    '--xh-title-font-size': `${size}px`,
    '--xh-title-font-weight': `${weight}`,
    '--xh-popup-title-font-size': `${size}px`,
    '--xh-popup-title-font-weight': `${weight}`
});

const googleFont = (spec: string) =>
    `https://fonts.googleapis.com/css2?family=${spec}&display=swap`;

/** Sizes that the shipped scale builds with a ratio, set to whole pixels. */
const snappedDetails: VarMap = {
    '--xh-tooltip-font-size': '12px',
    '--xh-appbar-title-font-size': '24px',
    '--xh-stat-card-value-font-size': '24px',
    '--xh-stat-card-sub-value-font-size': '14px',
    '--xh-stat-card-large-value-font-size': '40px',
    '--xh-stat-card-large-sub-value-font-size': '20px'
};

export const ROUNDS: TunerRound[] = [
    //------------------------------------------------------------------
    // Scale
    //------------------------------------------------------------------
    {
        id: 'scale',
        topic: 'Scale',
        title: 'Whole-pixel scale',
        why: 'The shipped scale multiplies 13px by 0.8, 0.9 and 1.2, so no step is a whole pixel. Each option here sets the whole scale at once. Later rounds change one part of it.',
        lookAt: 'Any page. Then System > Type Bench for the roles side by side, and the Census view for the sizes on screen.',
        shipped: '13px body. Small 10.4, compact 11.7, large 15.6, labels 11.96, messages 11.5.',
        options: [
            {
                id: 'px13',
                label: '13px body, 1px steps',
                note: 'Small 11, compact and labels 12, titles 16. Body text does not move.',
                recommended: true,
                vars: {
                    '--xh-font-size': '13px',
                    '--xh-font-size-small': '11px',
                    '--xh-font-size-compact': '12px',
                    '--xh-font-size-large': '16px',
                    '--xh-form-field-label-font-size': '12px',
                    '--xh-form-field-message-font-size': '12px',
                    ...snappedDetails
                }
            },
            {
                id: 'px14',
                label: '14px body, 12 / 14 / 16 steps',
                note: 'Body grows to 14. Small, compact and labels are 12, titles 16. This is the scale Carbon, Atlassian and Primer use.',
                vars: {
                    '--xh-font-size': '14px',
                    '--xh-font-size-small': '12px',
                    '--xh-font-size-compact': '12px',
                    '--xh-font-size-large': '16px',
                    '--xh-form-field-label-font-size': '12px',
                    '--xh-form-field-message-font-size': '12px',
                    ...snappedDetails
                }
            },
            {
                id: 'px14-dense',
                label: '14px body, small text at 11',
                note: 'As the option above, but general small text stays at 11 so dense secondary text is kept.',
                vars: {
                    '--xh-font-size': '14px',
                    '--xh-font-size-small': '11px',
                    '--xh-font-size-compact': '12px',
                    '--xh-font-size-large': '16px',
                    '--xh-form-field-label-font-size': '12px',
                    '--xh-form-field-message-font-size': '12px',
                    ...snappedDetails
                }
            }
        ]
    },
    {
        id: 'small',
        topic: 'Scale',
        title: 'General small text',
        why: '`--xh-font-size-small` is the step for secondary text: timestamps, hints, second lines. Toolbox reads it 104 times. It is 10.4px today.',
        lookAt: 'System > Type Bench, the roles list. Grids > Column Chooser. Any panel with muted helper text.',
        shipped: '10.4px, or the value from the Whole-pixel scale round.',
        options: [
            {
                id: 's10',
                label: '10px',
                note: 'A touch smaller than today. Keeps secondary text clearly below labels.',
                vars: {'--xh-font-size-small': '10px'}
            },
            {
                id: 's11',
                label: '11px',
                note: 'A touch larger than today.',
                recommended: true,
                vars: {'--xh-font-size-small': '11px'}
            },
            {
                id: 's12',
                label: '12px',
                note: 'The floor in Carbon, Atlassian, Primer and Radix.',
                vars: {'--xh-font-size-small': '12px'}
            }
        ]
    },
    {
        id: 'labels',
        topic: 'Scale',
        title: 'Field labels and messages',
        why: 'Labels are 11.96px and messages 11.5px today. Both were tuned by ratio to land near 12.',
        lookAt: 'Forms > Form, with a validation error showing. Forms > Form Field Lab.',
        shipped: 'Label 11.96px, message 11.5px.',
        options: [
            {
                id: 'both12',
                label: 'Both 12px',
                note: 'One step below a 13px body.',
                recommended: true,
                vars: {
                    '--xh-form-field-label-font-size': '12px',
                    '--xh-form-field-message-font-size': '12px'
                }
            },
            {
                id: 'l12m11',
                label: 'Label 12px, message 11px',
                note: 'Messages step down again, so a label and its message differ.',
                vars: {
                    '--xh-form-field-label-font-size': '12px',
                    '--xh-form-field-message-font-size': '11px'
                }
            },
            {
                id: 'l13m12',
                label: 'Label 13px, message 12px',
                note: 'For a 14px body. Labels sit one step below body text.',
                vars: {
                    '--xh-form-field-label-font-size': '13px',
                    '--xh-form-field-message-font-size': '12px'
                }
            },
            {
                id: 'both11',
                label: 'Both 11px',
                note: 'The dense choice. Labels read as captions.',
                vars: {
                    '--xh-form-field-label-font-size': '11px',
                    '--xh-form-field-message-font-size': '11px'
                }
            }
        ]
    },
    {
        id: 'caps',
        topic: 'Scale',
        title: 'Caps labels',
        why: 'Menu headings and tab group headers share one caps recipe. It reads the small step, so it moves with the rounds above unless set here.',
        lookAt: 'Any context menu with a heading. Grids > Column Chooser. The left tab switcher group headers.',
        shipped: 'The small step (10.4px), weight 500, tracking 0.03em.',
        options: [
            {
                id: 'c10',
                label: '10px, wider tracking',
                note: 'Smaller, with tracking of 0.06em to keep the letters apart.',
                vars: {'--xh-caps-font-size': '10px', '--xh-caps-letter-spacing': '0.06em'}
            },
            {
                id: 'c11',
                label: '11px',
                note: 'Tracking stays at 0.03em.',
                recommended: true,
                vars: {'--xh-caps-font-size': '11px', '--xh-caps-letter-spacing': '0.03em'}
            },
            {
                id: 'c11-600',
                label: '11px, semibold',
                note: 'Weight 600 in place of 500.',
                vars: {
                    '--xh-caps-font-size': '11px',
                    '--xh-caps-letter-spacing': '0.03em',
                    '--xh-caps-font-weight': '600'
                }
            }
        ]
    },
    {
        id: 'titles',
        topic: 'Scale',
        title: 'Panel and dialog titles',
        why: 'Panel titles are 15.6px at regular weight. Dialog titles are 15.6px at 600. Each option here gives panels and dialogs the same weight. A title can stand out by size or by weight. Compact headers stay at body size, so they change weight only.',
        lookAt: 'System > Type Bench, the Standard Grid and Large Grid panels. Layout > Panels. Layout > Dialog, with a dialog open.',
        shipped: '15.6px. Panels regular, dialogs semibold.',
        options: [
            {
                id: 't16',
                label: '16px regular',
                note: 'Stands out by size alone. Panels look as they do today. Dialog titles lose their semibold.',
                vars: titleVars(16, 400)
            },
            {
                id: 't16-500',
                label: '16px medium',
                note: 'Size and a light step in weight.',
                vars: titleVars(16, 500)
            },
            {
                id: 't14-500',
                label: '14px medium',
                note: 'Stands out by weight more than size. Pick a shorter header in the next round to go with it.',
                recommended: true,
                vars: titleVars(14, 500)
            },
            {
                id: 't14-600',
                label: '14px semibold',
                note: 'The heaviest option. Here for comparison.',
                vars: titleVars(14, 600)
            }
        ]
    },
    {
        id: 'bars',
        topic: 'Scale',
        title: 'Panel header and toolbar heights',
        why: 'A panel header is 36px and a toolbar is 41px, so a header does not line up with a toolbar at the top of the next panel. Both host buttons and inputs, so a bar must be a control plus some padding. The compact bars already follow one rule: a 24px control plus 4px gives 28px for both. Each option applies a rule like that to the standard pair.',
        lookAt: 'System > Type Bench, the Standard Grid and Large Grid panels. Layout > Panels > Toolbars. Any master and detail layout.',
        shipped: 'Header 36px, toolbar 41px, controls 30px.',
        options: [
            {
                id: 'b36',
                label: 'Both 36px',
                note: 'Control plus 6px. The header stays and the toolbar loses 5px. Suits a 16px title.',
                vars: barVars(36),
                css: toolbarPad(2)
            },
            {
                id: 'b34',
                label: 'Both 34px',
                note: 'Control plus 4px, the same rule as the compact bars. Controls do not change.',
                vars: barVars(34),
                css: toolbarPad(1)
            },
            {
                id: 'b32-c28',
                label: 'Both 32px, controls 28px',
                note: 'Control plus 4px, with standard buttons and inputs at 28px everywhere. Bars are then 28 and 32, on a 4px ladder with the grid headers. A preview of the density step.',
                recommended: true,
                vars: {...barVars(32), '--xh-button-height': '28px', '--xh-input-height': '28px'},
                css: toolbarPad(1)
            }
        ]
    },
    {
        id: 'controls',
        topic: 'Scale',
        title: 'Compact and large controls',
        why: 'Compact buttons and inputs are 11.7px and large ones 15.6px. A compact toolbar sits over a compact grid at 12px, so the two differ by 0.3px.',
        lookAt: 'System > Type Bench, the control rows. Components > Buttons. Forms > Toolbar Forms with compact on.',
        shipped: 'Compact 11.7px, large 15.6px.',
        options: [
            {
                id: 'c12-l14',
                label: 'Compact 12, large 14',
                note: 'One step each side of a 13px body.',
                recommended: true,
                vars: {
                    '--xh-font-size-compact': '12px',
                    '--xh-button-large-font-size': '14px',
                    '--xh-input-large-font-size': '14px'
                }
            },
            {
                id: 'c12-l16',
                label: 'Compact 12, large 16',
                note: 'Large controls keep close to their size today.',
                vars: {
                    '--xh-font-size-compact': '12px',
                    '--xh-button-large-font-size': '16px',
                    '--xh-input-large-font-size': '16px'
                }
            },
            {
                id: 'c11-l14',
                label: 'Compact 11, large 14',
                note: 'The dense choice for compact toolbars.',
                vars: {
                    '--xh-font-size-compact': '11px',
                    '--xh-button-large-font-size': '14px',
                    '--xh-input-large-font-size': '14px'
                }
            }
        ]
    },

    //------------------------------------------------------------------
    // Grids
    //------------------------------------------------------------------
    {
        id: 'grid-text',
        topic: 'Grids',
        title: 'Grid text by sizing mode',
        why: 'Four modes have four text sizes today. With two sizes, tiny and compact share one and differ by row height and padding. Standard and large do the same.',
        lookAt: 'System > Type Bench shows all four modes at once. Then use the mode buttons above on Grids > Standard.',
        shipped: 'Tiny 11, compact 12, standard 13, large 14.',
        options: [
            {
                id: 'p11-13',
                label: 'Two sizes: 11 and 13',
                note: 'Keeps the smallest size. Compact text drops from 12 to 11, large from 14 to 13.',
                recommended: true,
                vars: gridText(11, 11, 13, 13)
            },
            {
                id: 'p12-13',
                label: 'Two sizes: 12 and 13',
                note: 'Tiny text grows to 12 in the same rows. The 11px grid goes.',
                vars: gridText(12, 12, 13, 13)
            },
            {
                id: 'p12-14',
                label: 'Two sizes: 12 and 14',
                note: 'The two most common sizes in other systems. Standard grid text grows to 14.',
                vars: gridText(12, 12, 14, 14)
            },
            {
                id: 'p11-14',
                label: 'Two sizes: 11 and 14',
                note: 'The widest gap between the dense pair and the roomy pair.',
                vars: gridText(11, 11, 14, 14)
            },
            {
                id: 't11-12-13',
                label: 'Three sizes: 11, 12, 13, 13',
                note: 'Only standard and large merge. The low end keeps both sizes.',
                vars: gridText(11, 12, 13, 13)
            }
        ]
    },
    {
        id: 'grid-rows',
        topic: 'Grids',
        title: 'Grid row heights',
        why: 'Rows are 18, 24, 28 and 32px. The step from tiny to compact is 6px and the others are 4px, so the low end is the coarsest part.',
        lookAt: 'System > Type Bench. Compare the tiny and compact grids, then standard and large.',
        shipped: 'Rows 18, 24, 28, 32. Headers 20, 22, 24, 28.',
        options: [
            {
                id: 'r18-4',
                label: '18, 22, 26, 30',
                note: 'Even 4px steps up from the tiny row of today.',
                recommended: true,
                gridHeights: {
                    rows: modes(18, 22, 26, 30),
                    headers: modes(20, 22, 24, 26),
                    groups: modes(18, 22, 24, 26)
                }
            },
            {
                id: 'r20-4',
                label: '20, 24, 28, 32',
                note: 'Even 4px steps on a 4px grid. Tiny rows gain 2px.',
                gridHeights: {
                    rows: modes(20, 24, 28, 32),
                    headers: modes(20, 22, 24, 28),
                    groups: modes(20, 22, 24, 28)
                }
            },
            {
                id: 'r16-4',
                label: '16, 20, 24, 28',
                note: 'One step denser in every mode. Tests how low tiny can go.',
                gridHeights: {
                    rows: modes(16, 20, 24, 28),
                    headers: modes(18, 20, 22, 24),
                    groups: modes(16, 20, 22, 24)
                }
            },
            {
                id: 'r-split',
                label: '16, 20 and 26, 30',
                note: 'A dense pair and a roomy pair, with a wider gap between the pairs.',
                gridHeights: {
                    rows: modes(16, 20, 26, 30),
                    headers: modes(18, 20, 24, 26),
                    groups: modes(16, 20, 24, 26)
                }
            },
            {
                id: 'r18-3',
                label: '18, 21, 24, 28',
                note: 'Finer steps at the low end: 3px, 3px, then 4px.',
                gridHeights: {
                    rows: modes(18, 21, 24, 28),
                    headers: modes(20, 21, 24, 26),
                    groups: modes(18, 21, 24, 26)
                }
            }
        ]
    },
    {
        id: 'grid-header-height',
        topic: 'Grids',
        title: 'Grid header heights',
        why: 'Grid headers are 20, 22, 24 and 28px, plus a 1px line under each, so they take 21, 23, 25 and 29px. A grid often sits beside a panel that starts with a header or a toolbar, and no grid header matches one of those bars. The heights below include the line. A pick here replaces the header heights of the row height round.',
        lookAt: 'System > Type Bench. Any grid beside a panel with a compact header or compact toolbar.',
        shipped: '21, 23, 25, 29 with the line.',
        options: [
            {
                id: 'gh-ladder',
                label: '20, 24, 28, 32',
                note: 'A 4px ladder. Standard matches the compact bars at 28. Large matches a 32px panel header or toolbar.',
                recommended: true,
                gridHeights: {headers: modes(19, 23, 27, 31)}
            },
            {
                id: 'gh-28',
                label: '20, 24, 28, 28',
                note: 'Standard and large both match the compact bars.',
                gridHeights: {headers: modes(19, 23, 27, 27)}
            },
            {
                id: 'gh-24',
                label: '24, 24, 28, 28',
                note: 'Two header heights for the two text sizes. A tiny grid loses 3px.',
                gridHeights: {headers: modes(23, 23, 27, 27)}
            }
        ]
    },
    {
        id: 'grid-pad',
        topic: 'Grids',
        title: 'Grid cell padding',
        why: 'Cell padding is 2, 4, 11 and 12px a side. Compact to standard jumps by 7px, so most of the width a user saves comes from that one step.',
        lookAt: 'System > Type Bench. Watch how many columns fit in each of the four grids.',
        shipped: 'Cells 2, 4, 11, 12. Headers 4, 6, 11, 12.',
        options: [
            {
                id: 'pad-2-6-8-12',
                label: '2, 6, 8, 12',
                note: 'Tiny stays as tight as today. The middle two move toward each other.',
                recommended: true,
                vars: gridPad(2, 6, 8, 12)
            },
            {
                id: 'pad-4-6-8-10',
                label: '4, 6, 8, 10',
                note: 'Even 2px steps. Tiny gains 2px a side.',
                vars: gridPad(4, 6, 8, 10)
            },
            {
                id: 'pad-3-6-9-12',
                label: '3, 6, 9, 12',
                note: 'Even 3px steps.',
                vars: gridPad(3, 6, 9, 12)
            },
            {
                id: 'pad-2-4-8-10',
                label: '2, 4, 8, 10',
                note: 'The low end as shipped. Standard and large come in.',
                vars: gridPad(2, 4, 8, 10)
            }
        ]
    },
    {
        id: 'grid-header',
        topic: 'Grids',
        title: 'Grid header weight',
        why: 'Headers are weight 600 in every mode. At 11px a semibold header can read heavier than the data under it.',
        lookAt: 'System > Type Bench, the tiny and compact grids.',
        shipped: 'Weight 600.',
        options: [
            {
                id: 'h500',
                label: 'Medium 500',
                note: 'The default weight of an AG Grid header.',
                recommended: true,
                vars: {'--xh-grid-header-font-weight': '500'}
            },
            {
                id: 'h400',
                label: 'Regular 400',
                note: 'Headers differ from cells by color and position only.',
                vars: {'--xh-grid-header-font-weight': '400'}
            }
        ]
    },

    //------------------------------------------------------------------
    // Dense text
    //------------------------------------------------------------------
    {
        id: 'tracking',
        topic: 'Dense text',
        title: 'Tracking on dense grid text',
        why: 'Inter Tight has the same letter shapes as Inter with 0.05em less space between them. So negative tracking on Inter gives the same saving in width with no second font. These options apply to tiny and compact grids only.',
        lookAt: 'System > Type Bench, the tiny and compact grids. Check digits in the number columns and long company names.',
        shipped: 'No tracking.',
        options: [
            {
                id: 'tr-1',
                label: '-0.01em',
                note: 'About 2% narrower text.',
                css: `${DENSE_GRID} { letter-spacing: -0.01em; }`
            },
            {
                id: 'tr-2',
                label: '-0.02em',
                note: 'About 4% narrower text.',
                recommended: true,
                css: `${DENSE_GRID} { letter-spacing: -0.02em; }`
            },
            {
                id: 'tr-3',
                label: '-0.03em',
                note: 'About 6% narrower text.',
                css: `${DENSE_GRID} { letter-spacing: -0.03em; }`
            },
            {
                id: 'tr-5',
                label: '-0.05em, as Inter Tight',
                note: 'About 10% narrower. This is the spacing of Inter Tight, and the limit of the range.',
                css: `${DENSE_GRID} { letter-spacing: -0.05em; }`
            }
        ]
    },
    {
        id: 'grid-font',
        topic: 'Dense text',
        title: 'A narrower font for grids',
        why: 'Inter is wider than each font offered here. A narrower face fits more characters in a column at the same size. Widths below are for mixed text against Inter. Fonts load from Google Fonts for this test.',
        lookAt: 'System > Type Bench, all four grids. Then Grids > Standard in tiny mode.',
        shipped: 'Inter, as the rest of the app.',
        options: [
            {
                id: 'gf-roboto',
                label: 'Roboto, 87.5% width',
                note: '89% of the width of Inter. Its x-height is 0.528em against 0.546em for Inter.',
                fontHref: googleFont('Roboto:wdth,wght@75..100,100..900'),
                vars: {'--xh-grid-font-family': "'Roboto', system-ui, sans-serif"},
                css: `${GRID} { font-stretch: 87.5%; }`
            },
            {
                id: 'gf-plex-cond',
                label: 'IBM Plex Sans Condensed',
                note: '86% of the width of Inter. Its x-height is 0.516em.',
                fontHref: googleFont('IBM+Plex+Sans+Condensed:wght@400;500;600;700'),
                vars: {'--xh-grid-font-family': "'IBM Plex Sans Condensed', system-ui, sans-serif"}
            },
            {
                id: 'gf-archivo',
                label: 'Archivo, 87.5% width',
                note: '84% of the width of Inter. Its x-height is 0.526em.',
                fontHref: googleFont('Archivo:wdth,wght@62..125,100..900'),
                vars: {'--xh-grid-font-family': "'Archivo', system-ui, sans-serif"},
                css: `${GRID} { font-stretch: 87.5%; }`
            },
            {
                id: 'gf-inter-tight',
                label: 'Inter Tight',
                note: '90% of the width of Inter, with the same letter shapes and x-height.',
                fontHref: googleFont('Inter+Tight:wght@100..900'),
                vars: {'--xh-grid-font-family': "'Inter Tight', system-ui, sans-serif"}
            },
            {
                id: 'gf-roboto-cond',
                label: 'Roboto, 75% width',
                note: '83% of the width of Inter. The narrowest setting of Roboto.',
                fontHref: googleFont('Roboto:wdth,wght@75..100,100..900'),
                vars: {'--xh-grid-font-family': "'Roboto', system-ui, sans-serif"},
                css: `${GRID} { font-stretch: 75%; }`
            }
        ]
    },
    {
        id: 'features',
        topic: 'Dense text',
        title: 'Inter digit and letter forms',
        why: 'Inter ships alternate forms that Hoist does not use. Open digits widen the gaps in 4, 6 and 9. Disambiguation gives a slashed zero, a tailed l and a serifed capital I. These are Inter features. In IBM Plex Sans the same codes do other things, so judge this round with Inter as the app font.',
        lookAt: 'Any grid with ids or numbers in tiny mode. Look at 0 and O, and at 1, l and I.',
        shipped: "Tabular digits only: 'tnum'.",
        options: [
            {
                id: 'f-ss01',
                label: 'Open digits',
                note: "'tnum', 'ss01'.",
                css: features("'tnum', 'ss01'")
            },
            {
                id: 'f-ss04',
                label: 'Disambiguation, plain zero',
                note: "'tnum', 'ss04'. Tailed l and serifed I.",
                css: features("'tnum', 'ss04'")
            },
            {
                id: 'f-ss02',
                label: 'Disambiguation, slashed zero',
                note: "'tnum', 'ss02'.",
                css: features("'tnum', 'ss02'")
            },
            {
                id: 'f-both',
                label: 'Open digits and disambiguation',
                note: "'tnum', 'ss01', 'ss04'.",
                css: features("'tnum', 'ss01', 'ss04'")
            }
        ]
    },

    //------------------------------------------------------------------
    // Fonts
    //------------------------------------------------------------------
    {
        id: 'app-font',
        topic: 'Fonts',
        title: 'App font',
        why: 'Toolbox runs on IBM Plex Sans by default, with an option for Inter. Plex has a smaller x-height than Inter (0.516em against 0.546em), so the same pixel size looks smaller. Judge the other rounds in the font that Hoist ships.',
        lookAt: 'Any page. Check this round first.',
        shipped: 'The font set in Toolbox Options: Inter or IBM Plex Sans.',
        options: [
            {
                id: 'af-inter',
                label: 'Inter',
                note: 'The Hoist default.',
                recommended: true,
                vars: {
                    '--xh-font-family': "'InterVariable', system-ui, sans-serif",
                    '--xh-font-feature-settings': "'tnum'"
                }
            },
            {
                id: 'af-plex',
                label: 'IBM Plex Sans',
                note: 'The Toolbox alternative.',
                vars: {
                    '--xh-font-family': "'IBM Plex Sans', system-ui, sans-serif",
                    '--xh-font-feature-settings': "'tnum', 'zero', 'ss01'"
                }
            }
        ]
    },
    {
        id: 'mono',
        topic: 'Fonts',
        title: 'Monospace font',
        why: 'The mono stack is Monaco, then Consolas. Neither ships with Hoist, so a Mac and a Windows user see different fonts with different widths.',
        lookAt: 'Forms > Code Inputs. System > Type Bench, the mono role.',
        shipped: 'Monaco on a Mac, Consolas on Windows.',
        options: [
            {
                id: 'm-jetbrains',
                label: 'JetBrains Mono',
                note: 'x-height 0.55em, close to Inter.',
                fontHref: googleFont('JetBrains+Mono:wght@100..800'),
                vars: {'--xh-font-family-mono': "'JetBrains Mono', Monaco, Consolas, monospace"}
            },
            {
                id: 'm-plex',
                label: 'IBM Plex Mono',
                note: 'x-height 0.516em.',
                fontHref: googleFont('IBM+Plex+Mono:wght@400;500;600'),
                vars: {'--xh-font-family-mono': "'IBM Plex Mono', Monaco, Consolas, monospace"}
            },
            {
                id: 'm-geist',
                label: 'Geist Mono',
                note: 'x-height 0.53em.',
                fontHref: googleFont('Geist+Mono:wght@100..900'),
                vars: {'--xh-font-family-mono': "'Geist Mono', Monaco, Consolas, monospace"}
            }
        ]
    },

    //------------------------------------------------------------------
    // Leading and weight
    //------------------------------------------------------------------
    {
        id: 'leading',
        topic: 'Leading and weight',
        title: 'Body line height',
        why: 'Desktop body line height is 1.28581, a value left from the Blueprint reset. It sets the spacing of any text that wraps. Single lines in controls and grid rows do not move.',
        lookAt: 'Components > Callout. Components > Markdown. A message dialog with a long message.',
        shipped: '1.28581, which is 16.7px at 13px.',
        options: [
            {
                id: 'lh-130',
                label: '1.3',
                note: 'Today, rounded. 16.9px at 13px.',
                css: `${SCOPE} { line-height: 1.3; }`
            },
            {
                id: 'lh-140',
                label: '1.4',
                note: '18.2px at 13px.',
                recommended: true,
                css: `${SCOPE} { line-height: 1.4; }`
            },
            {
                id: 'lh-150',
                label: '1.5',
                note: '19.5px at 13px. Primer uses 1.5 for body text.',
                css: `${SCOPE} { line-height: 1.5; }`
            }
        ]
    }
];
