import {AgGrid} from '@xh/hoist/cmp/ag-grid';
import {GridModel} from '@xh/hoist/cmp/grid';
import type {SizingMode} from '@xh/hoist/core';
import {HoistModel, managed, XH} from '@xh/hoist/core';
import {PanelModel} from '@xh/hoist/desktop/cmp/panel';
import {Icon} from '@xh/hoist/icon';
import {action, bindable, computed, observableRef} from '@xh/hoist/mobx';
import {debounced} from '@xh/hoist/utils/js';
import {isEmpty, omit, pickBy, sortBy, uniq} from 'lodash';
import type {GridHeights, TunerOption, TunerRound, VarMap} from './TypeRounds';
import {RAMP, ROUNDS, SCOPE} from './TypeRounds';

export type TunerView = 'rounds' | 'census' | 'export';

interface TunerState {
    picks: Record<string, string>;
}

interface CensusRow {
    id: string;
    size: number;
    onRamp: boolean;
    nodes: number;
    weights: string;
    lineHeights: string;
    families: string;
    sample: string;
}

const STORAGE_KEY = 'typeTuner';
const STYLE_ID = 'tb-type-tuner-vars';
const HIT_CLASS = 'tb-type-tuner-hit';
const PANEL_CLASS = 'tb-type-tuner';
const AgGridCmp = AgGrid as any;

/**
 * Dev-only tool for tuning Hoist's type sizes on a running app.
 *
 * Writes candidate values for `--xh-*` vars into a `<style>` element and swaps the grid row
 * heights that Hoist holds in TypeScript. Candidates come from a list of rounds, each one decision
 * with a few options to flip between. The census view lists every text size on screen, and the
 * export view gives the picked values as SCSS.
 *
 * Also reachable as `window.xhTypeTuner`, so state can be loaded and read from the console.
 */
export class TypeTunerModel extends HoistModel {
    readonly rounds: TunerRound[] = ROUNDS;

    @bindable accessor open: boolean = false;
    @bindable accessor view: TunerView = 'rounds';

    /** False to show the shipped sizes, with every candidate value switched off. */
    @bindable accessor showTuned: boolean = true;
    @bindable accessor activeRoundId: string = ROUNDS[0].id;

    /** Round id to picked option id. A round with no entry shows its shipped values. */
    @observableRef accessor picks: Record<string, string> = {};

    @observableRef accessor exportText: string = '';

    @managed panelModel = new PanelModel({
        side: 'right',
        defaultSize: 400,
        minSize: 340,
        maxSize: 700,
        collapsible: false
    });

    @managed censusGridModel: GridModel = this.createCensusGridModel();

    private styleEl: HTMLStyleElement;
    private censusEls: Record<string, Element[]> = {};
    private loadedFonts = new Set<string>();

    get activeRound(): TunerRound {
        return this.rounds.find(it => it.id === this.activeRoundId) ?? this.rounds[0];
    }

    get activeRoundIdx(): number {
        return this.rounds.indexOf(this.activeRound);
    }

    get activeOption(): TunerOption {
        return this.pickedOption(this.activeRound);
    }

    @computed
    get hasChanges(): boolean {
        return !isEmpty(this.picks);
    }

    /** Picked options in round order. A later round wins where two set the same var. */
    @computed
    get pickedOptions(): {round: TunerRound; option: TunerOption}[] {
        return this.rounds
            .map(round => ({round, option: this.pickedOption(round)}))
            .filter(it => it.option);
    }

    /** Grid heights from the picked options. A missing key uses the heights Hoist ships. */
    @computed
    get gridHeights(): Partial<GridHeights> {
        return this.showTuned ? this.pickedGridHeights : {};
    }

    /** Heights from every pick that sets some. A later round wins over an earlier one. */
    @computed
    get pickedGridHeights(): Partial<GridHeights> {
        return Object.assign({}, ...this.pickedOptions.map(it => it.option.gridHeights));
    }

    constructor() {
        super();
        this.createStyleEl();
        this.patchGridHeights();
        this.loadState();
        window['xhTypeTuner'] = this;

        this.addReaction(
            {
                track: () => [this.picks, this.showTuned],
                run: () => {
                    this.applyCss();
                    this.saveState();
                    this.refreshViews();
                },
                fireImmediately: true
            },
            {
                track: () => [this.open, this.activeRoundId],
                run: () => this.saveState()
            },
            {
                track: () => [this.view, this.open, XH.sizingMode, XH.routerState],
                run: () => this.refreshViews()
            },
            {
                track: () => this.censusGridModel.selectedRecord,
                run: rec => this.highlight(rec?.id as string)
            }
        );
    }

    //------------------------------------------------------------------
    // Rounds and picks
    //------------------------------------------------------------------
    @action
    activateRound(id: string) {
        if (this.rounds.some(it => it.id === id)) this.activeRoundId = id;
    }

    stepRound(delta: number) {
        const {rounds} = this,
            idx = (this.activeRoundIdx + delta + rounds.length) % rounds.length;
        this.activateRound(rounds[idx].id);
    }

    /** Pick an option for a round, or pass a null `optionId` to restore the shipped values. */
    @action
    pick(roundId: string, optionId: string) {
        if (!this.rounds.some(it => it.id === roundId)) return;
        this.picks = optionId ? {...this.picks, [roundId]: optionId} : omit(this.picks, roundId);
        this.showTuned = true;
    }

    /** Pick by position in the active round. Zero is the shipped values. */
    pickByIndex(idx: number) {
        const round = this.activeRound;
        if (idx > round.options.length) return;
        this.pick(round.id, idx === 0 ? null : round.options[idx - 1].id);
    }

    @action
    applyRecommended() {
        const picks = {};
        this.rounds.forEach(round => {
            const rec = round.options.find(it => it.recommended);
            if (rec) picks[round.id] = rec.id;
        });
        this.picks = picks;
        this.showTuned = true;
    }

    @action
    resetAll() {
        this.picks = {};
    }

    /** Set the app-wide sizing mode without saving it as the user's preference. */
    setSizingMode(mode: SizingMode) {
        XH.appContainerModel.sizingModeModel.setSizingMode(mode, false);
    }

    //------------------------------------------------------------------
    // State in and out
    //------------------------------------------------------------------
    getState(): TunerState {
        return {picks: this.picks};
    }

    @action
    setState(state: Partial<TunerState>) {
        this.picks = this.validPicks(state.picks);
    }

    /** The text sizes on screen now, as plain objects. */
    census(): CensusRow[] {
        return this.runCensus();
    }

    //------------------------------------------------------------------
    // Candidate values
    //------------------------------------------------------------------
    /** The candidate var values, with the round that set each. */
    effectiveVarsWithSource(): Record<string, {value: string; source: string}> {
        const ret = {};
        this.pickedOptions.forEach(({round, option}) => {
            Object.entries(option.vars ?? {}).forEach(([name, value]) => {
                ret[name] = {value, source: `${round.title}: ${option.label}`};
            });
        });
        return ret;
    }

    effectiveVars(): VarMap {
        const ret = {};
        Object.entries(this.effectiveVarsWithSource()).forEach(([name, v]) => {
            ret[name] = v.value;
        });
        return ret;
    }

    private pickedOption(round: TunerRound): TunerOption {
        return round.options.find(it => it.id === this.picks[round.id]);
    }

    private applyCss() {
        const vars = Object.entries(this.effectiveVars())
                .map(([name, value]) => `  ${name}: ${value};`)
                .join('\n'),
            rules = this.pickedOptions
                .map(it => it.option.css)
                .filter(Boolean)
                .join('\n');

        this.pickedOptions.forEach(it => this.loadFont(it.option.fontHref));
        this.styleEl.textContent = `${SCOPE} {\n${vars}\n}\n${rules}\n`;
        this.styleEl.media = this.showTuned ? 'all' : 'not all';
    }

    private loadFont(href: string) {
        if (!href || this.loadedFonts.has(href)) return;
        this.loadedFonts.add(href);
        const link = document.createElement('link');
        link.rel = 'stylesheet';
        link.href = href;
        document.head.appendChild(link);
    }

    /**
     * Hoist reads grid row and header heights from static functions on `AgGrid`. Replace them
     * with ones that read the tuner's picks. Grids call them while rendering, so a new pick
     * re-renders each grid at its new height.
     */
    private patchGridHeights() {
        if (AgGridCmp._typeTunerPatched) return;
        AgGridCmp._typeTunerPatched = true;

        const patch = (fnName: string, key: keyof GridHeights) => {
            const shipped = AgGridCmp[fnName];
            AgGridCmp[fnName] = (mode: SizingMode) => {
                const tuner = window['xhTypeTuner'] as TypeTunerModel;
                return tuner?.gridHeights[key]?.[mode] ?? shipped(mode);
            };
        };
        patch('getRowHeightForSizingMode', 'rows');
        patch('getHeaderHeightForSizingMode', 'headers');
        patch('getGroupRowHeightForSizingMode', 'groups');
    }

    //------------------------------------------------------------------
    // Census
    //------------------------------------------------------------------
    @debounced(250)
    private refreshViews() {
        if (!this.open) return;
        if (this.view === 'census') this.loadCensus();
        if (this.view === 'export') this.setExportText(this.createExport());
    }

    @action
    private setExportText(text: string) {
        this.exportText = text;
    }

    loadCensus() {
        this.highlight(null);
        this.censusGridModel.loadData(this.runCensus());
    }

    /** Group every visible text node outside the tuner by its computed font size. */
    private runCensus(): CensusRow[] {
        const groups: Record<string, {els: Set<Element>; nodes: number; sample: string}> = {},
            walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);

        for (let node = walker.nextNode(); node; node = walker.nextNode()) {
            const text = node.textContent.trim(),
                el = node.parentElement;
            if (!text || !el || el.closest(`.${PANEL_CLASS}`)) continue;
            if (['SCRIPT', 'STYLE', 'NOSCRIPT'].includes(el.tagName)) continue;
            if (!el.getClientRects().length) continue;

            const style = window.getComputedStyle(el);
            if (style.visibility === 'hidden') continue;

            const id = String(+parseFloat(style.fontSize).toFixed(2)),
                group = (groups[id] ??= {els: new Set(), nodes: 0, sample: text.slice(0, 40)});
            group.els.add(el);
            group.nodes++;
        }

        this.censusEls = {};
        const rows = Object.entries(groups).map(([id, group]) => {
            const els = Array.from(group.els),
                styles = els.map(el => window.getComputedStyle(el)),
                list = (vals: string[]) => sortBy(uniq(vals)).join(', '),
                size = parseFloat(id);
            this.censusEls[id] = els;
            return {
                id,
                size,
                onRamp: RAMP.includes(size),
                nodes: group.nodes,
                weights: list(styles.map(it => it.fontWeight)),
                lineHeights: list(styles.map(it => fmtLineHeight(it.lineHeight, size))),
                families: list(styles.map(it => firstFamily(it.fontFamily))),
                sample: group.sample
            };
        });
        return sortBy(rows, 'size');
    }

    /** Outline the elements of one census row, or pass null to clear the outlines. */
    private highlight(id: string) {
        document.querySelectorAll(`.${HIT_CLASS}`).forEach(el => el.classList.remove(HIT_CLASS));
        this.censusEls[id]?.forEach(el => el.classList.add(HIT_CLASS));
    }

    //------------------------------------------------------------------
    // Export
    //------------------------------------------------------------------
    /** The picked values as SCSS for `styles/vars.scss`, with the picks that produced them. */
    createExport(): string {
        const vars = this.effectiveVarsWithSource(),
            varLines = Object.entries(vars).map(
                ([name, {value, source}]) => `  ${name}: ${value}; // ${source}`
            ),
            rules = this.pickedOptions
                .filter(it => it.option.css)
                .map(it => `// ${it.round.title}: ${it.option.label}\n${it.option.css}`),
            heights = this.pickedGridHeights,
            pickLines = this.pickedOptions.map(
                it => `// ${it.round.title}: ${it.option.label}${it.option.recommended ? '' : ' *'}`
            ),
            parts = [
                `// Picks. A star marks a pick that differs from the recommended option.\n${pickLines.join('\n')}`,
                `body {\n${varLines.join('\n')}\n}`
            ];

        if (rules.length) parts.push(rules.join('\n\n'));
        if (!isEmpty(heights)) {
            const names = {
                rows: 'ROW_HEIGHTS',
                headers: 'HEADER_HEIGHTS',
                groups: 'GROUP_ROW_HEIGHTS'
            };
            parts.push(
                Object.entries(heights)
                    .map(
                        ([key, map]) =>
                            `// AgGrid.${names[key]} = ${JSON.stringify(map).replace(/"/g, '')}`
                    )
                    .join('\n')
            );
        }

        const state = JSON.stringify(this.getState(), null, 2);
        parts.push(`/* Tuner state. Reload with xhTypeTuner.setState(...)\n${state}\n*/`);
        return parts.join('\n\n') + '\n';
    }

    //------------------------------------------------------------------
    // Implementation
    //------------------------------------------------------------------
    private createStyleEl() {
        document.getElementById(STYLE_ID)?.remove();
        this.styleEl = document.createElement('style');
        this.styleEl.id = STYLE_ID;
        document.head.appendChild(this.styleEl);
    }

    private validPicks(picks: Record<string, string>): Record<string, string> {
        return pickBy(picks ?? {}, (optionId, roundId) =>
            this.rounds.some(r => r.id === roundId && r.options.some(o => o.id === optionId))
        );
    }

    @action
    private loadState() {
        const state = XH.localStorageService.get(STORAGE_KEY, {});
        this.picks = this.validPicks(state.picks);
        this.open = !!state.open;
        if (this.rounds.some(it => it.id === state.activeRoundId)) {
            this.activeRoundId = state.activeRoundId;
        }
    }

    private saveState() {
        XH.localStorageService.set(STORAGE_KEY, {
            ...this.getState(),
            open: this.open,
            activeRoundId: this.activeRoundId
        });
    }

    private createCensusGridModel(): GridModel {
        return new GridModel({
            store: {idSpec: 'id', fields: ['onRamp', 'families']},
            sortBy: 'size',
            sizingMode: 'compact',
            emptyText: 'No text found.',
            columns: [
                {
                    field: 'size',
                    headerName: 'px',
                    width: 60,
                    align: 'right',
                    renderer: (v, {record}) =>
                        record.data.onRamp ? v : [Icon.warning({intent: 'warning'}), ` ${v}`]
                },
                {field: 'nodes', headerName: 'Count', width: 60, align: 'right'},
                {field: 'weights', headerName: 'Weight', width: 80},
                {field: 'lineHeights', headerName: 'Leading', width: 90},
                {
                    field: 'sample',
                    headerName: 'Sample',
                    flex: 1,
                    minWidth: 100,
                    tooltip: (v, {record}) => record.data.families
                }
            ]
        });
    }
}

/** A computed line height as a ratio of the font size, e.g. `1.29`. */
function fmtLineHeight(lineHeight: string, size: number): string {
    if (lineHeight === 'normal') return 'normal';
    return (parseFloat(lineHeight) / size).toFixed(2);
}

function firstFamily(fontFamily: string): string {
    return fontFamily.split(',')[0].replace(/["']/g, '').trim();
}
