import type {PersistOptions, PlainObject} from '@xh/hoist/core';
import {HoistModel, persist, XH} from '@xh/hoist/core';
import {action, computed, observableRef} from '@xh/hoist/mobx';
import {clamp, forOwn, isEmpty, isFinite, isPlainObject, keys, map, round, union} from 'lodash';

export type ThemeName = 'light' | 'dark';

export interface ThemeSeed {
    name: string;
    label: string;
    info: string;
    min: number;
    max: number;
    stepSize: number;
    labelStepSize: number;
    /** Hoist's default for each theme, from `theming.md`. Null where the seed does not apply. */
    defaults: Record<ThemeName, number>;
    /** The `--xh-*` vars to write for a value. */
    cssVars: (value: number, theme: ThemeName) => Record<string, string>;
}

/**
 * The seeds this demo adjusts. Fills keep Hoist's default lightness and chroma, so a new hue keeps
 * the contrast of the default theme. Those numbers, and each default, match `styles/vars.scss` in
 * hoist-react.
 */
export const THEME_SEEDS: ThemeSeed[] = [
    {
        name: 'neutralHue',
        label: 'Neutral hue',
        info: 'Hue of every gray: surfaces, borders and text.',
        min: 0,
        max: 360,
        stepSize: 1,
        labelStepSize: 90,
        defaults: {light: 232, dark: 245},
        cssVars: v => ({'--xh-neutral-hue': `${v}`})
    },
    {
        name: 'neutralTint',
        label: 'Neutral tint',
        info: 'Strength of that hue. 0 gives pure grays.',
        min: 0,
        max: 4,
        stepSize: 0.1,
        labelStepSize: 1,
        defaults: {light: 1, dark: 1},
        cssVars: v => ({'--xh-neutral-tint': `${v}`})
    },
    {
        name: 'neutralDepth',
        label: 'Neutral depth',
        info: 'Lifts dark surfaces and borders. Text does not move.',
        min: 0,
        max: 0.06,
        stepSize: 0.005,
        labelStepSize: 0.02,
        defaults: {light: null, dark: 0},
        cssVars: v => ({'--xh-neutral-depth': `${v}`})
    },
    {
        name: 'primaryHue',
        label: 'Primary hue',
        info: 'Hue of the primary intent. Hoist derives its other shades.',
        min: 0,
        max: 360,
        stepSize: 1,
        labelStepSize: 90,
        defaults: {light: 250, dark: 254},
        // Hoist's default lightness and chroma for this var. Only the hue is the seed.
        cssVars: (v, theme) => ({
            '--xh-intent-primary':
                theme === 'light' ? `oklch(0.45 0.128 ${v})` : `oklch(0.55 0.17 ${v})`
        })
    },
    {
        name: 'selectionHue',
        label: 'Selection hue',
        info: 'Hue of selected, hovered, group and total rows. The neutral seeds do not change it.',
        min: 0,
        max: 360,
        stepSize: 1,
        labelStepSize: 90,
        defaults: {light: 245, dark: 245},
        // Hoist's default lightness and chroma for these vars. Only the hue is the seed. Hoist's light
        // hover color sits 5 degrees below the selection hue.
        cssVars: (v, theme) =>
            theme === 'light'
                ? {
                      '--xh-bg-highlight': `oklch(0.92 0.042 ${v})`,
                      '--xh-grid-row-hover-bg': `oklch(0.943 0.015 ${(v + 355) % 360})`,
                      '--xh-grid-tree-group-bg': `oklch(0.955 0.02 ${v})`
                  }
                : {
                      '--xh-bg-highlight': `oklch(calc(0.32 + var(--xh-neutral-depth)) 0.065 ${v})`,
                      '--xh-grid-row-hover-bg': `oklch(calc(0.245 + var(--xh-neutral-depth)) 0.03 ${v})`,
                      '--xh-grid-tree-group-bg': `oklch(calc(0.23 + var(--xh-neutral-depth)) 0.03 ${v})`
                  }
    }
];

type SeedValues = Record<string, number>;
type ThemeValues = Record<ThemeName, SeedValues>;

const THEMES: ThemeName[] = ['light', 'dark'];

/**
 * Clean values read from storage or set by a slider. Keeps known seeds that apply to each theme,
 * as finite numbers within the seed's range, and drops a seed at its default.
 */
function sanitize(values: unknown): ThemeValues {
    const ret: ThemeValues = {light: {}, dark: {}};
    if (!isPlainObject(values)) return ret;
    THEMES.forEach(theme => {
        const raw = (values as PlainObject)[theme];
        if (!isPlainObject(raw)) return;
        THEME_SEEDS.forEach(({name, min, max, defaults}) => {
            const v = raw[name];
            if (defaults[theme] == null || !isFinite(v)) return;
            const clean = clamp(round(v, 3), min, max);
            if (clean !== defaults[theme]) ret[theme][name] = clean;
        });
    });
    return ret;
}

/**
 * App-wide theme seed adjustments for the Toolbox Theme demo. Owned by `AppModel`, so the saved
 * adjustments apply at startup and on every page, not only on the Theme tab.
 *
 * Each theme keeps its own values. A seed at its default is not stored. The current theme's values
 * are written as inline styles on `body`, where Hoist computes its ramp steps and intent shades,
 * so every derived color follows.
 */
export class ThemeTintModel extends HoistModel {
    override persistWith: PersistOptions = {localStorageKey: 'themeTint'};

    /** Adjusted seed values for each theme, keyed by seed name. */
    @observableRef
    @persist
    accessor values: ThemeValues = {light: {}, dark: {}};

    private appliedVars: string[] = [];

    constructor() {
        super();
        // Stored state may be stale or hand-edited. Clean it before it reaches the CSS.
        this.setValues(this.values);
        this.addReaction({
            track: () => this.liveVars,
            run: vars => this.applyVars(vars),
            fireImmediately: true
        });
    }

    get theme(): ThemeName {
        return XH.darkTheme ? 'dark' : 'light';
    }

    /** The seeds that apply to the current theme. */
    get seeds(): ThemeSeed[] {
        return THEME_SEEDS.filter(it => it.defaults[this.theme] != null);
    }

    /** Themes with at least one adjusted seed. */
    get adjustedThemes(): ThemeName[] {
        return THEMES.filter(it => !isEmpty(this.values[it]));
    }

    getValue(seed: ThemeSeed, theme: ThemeName = this.theme): number {
        return this.values[theme][seed.name] ?? seed.defaults[theme];
    }

    isAdjusted(seed: ThemeSeed): boolean {
        return this.values[this.theme][seed.name] != null;
    }

    setValue(seed: ThemeSeed, value: number) {
        const {theme, values} = this;
        this.setValues({...values, [theme]: {...values[theme], [seed.name]: value}});
    }

    resetSeed(seed: ThemeSeed) {
        this.setValue(seed, seed.defaults[this.theme]);
    }

    /** Clear all adjustments, in both themes. */
    reset() {
        this.setValues(null);
    }

    /** The vars to write on `body` for the current theme. */
    @computed
    get liveVars(): Record<string, string> {
        return this.varsFor(this.theme, keys(this.values[this.theme]));
    }

    /**
     * The CSS an app would write for these adjustments, in the recipe form of `theming.md`. A value
     * set on `body.xh-app` reaches both themes, so the dark block restates each seed adjusted only
     * for light at its dark value.
     */
    @computed
    get css(): string {
        const lightNames = keys(this.values.light),
            light = this.varsFor('light', lightNames),
            dark = this.varsFor('dark', union(lightNames, keys(this.values.dark)));

        if (isEmpty(light) && isEmpty(dark)) {
            return '/* Hoist defaults. Move a slider to see the CSS. */';
        }

        const fmt = (vars: Record<string, string>, indent: string) =>
                map(vars, (v, k) => `${indent}${k}: ${v};`),
            lines = ['body.xh-app {', ...fmt(light, '  ')];
        if (!isEmpty(dark)) {
            if (!isEmpty(light)) lines.push('');
            lines.push('  &.xh-dark {', ...fmt(dark, '    '), '  }');
        }
        lines.push('}');
        return lines.join('\n');
    }

    //------------------
    // Implementation
    //------------------
    private varsFor(theme: ThemeName, names: string[]): Record<string, string> {
        const seeds = THEME_SEEDS.filter(
            it => names.includes(it.name) && it.defaults[theme] != null
        );
        return Object.assign({}, ...seeds.map(it => it.cssVars(this.getValue(it, theme), theme)));
    }

    @action
    private setValues(values: unknown) {
        this.values = sanitize(values);
    }

    private applyVars(vars: Record<string, string>) {
        const {style} = document.body;
        this.appliedVars.forEach(it => style.removeProperty(it));
        forOwn(vars, (v, k) => style.setProperty(k, v));
        this.appliedVars = keys(vars);
    }
}
