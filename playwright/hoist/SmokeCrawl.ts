import {APP_ANNOTATION, DEV_SERVER_RECHECK_ANNOTATION, SKIPPED_ROUTE_ANNOTATION} from './Constants';
import type {ErrorMonitor} from './ErrorMonitor';
import {HoistAppError} from './HoistApp';
import type {HoistApp} from './HoistApp';
import type {RouteParams} from './Routes';
import {sectionOf, sharedRootName} from './Routes';
import {expect as hoistExpect, test as hoistTest} from './test';
import type {ErrorRecord, RouteDiscovery, RouteInfo, ThemeName} from './Types';

/** A route section split into several tests, so parallel workers can share it. */
export interface SectionSplit {
    name: string;
    parts: number;
}

export interface SmokeCrawlConfig {
    /** App path below `baseURL`, e.g. `admin`. Also the app code that known issues scope to. */
    app: string;
    /** Describe-block title. Defaults to `app`. */
    title?: string;
    /** Extra tags, e.g. `['@admin']`. Every test also gets `@smoke`. */
    tags?: string[];
    /**
     * Top-level route sections, one test each, so workers can crawl them in parallel. A guard test
     * fails if the app's sections differ from this list. Omit to crawl every route in one test.
     */
    sections?: (string | SectionSplit)[];
    /**
     * Without `sections`, split the crawl of all routes into this many tests. Default 1. Routes are
     * split into contiguous slices in tree order.
     */
    parts?: number;
    /**
     * Path parameter values by full route name, so routes that need parameters are visited. Give
     * only values that exist on every server the suite runs against. A child route inherits the
     * values of its parents. Routes without values are skipped and listed.
     */
    routeParams?: RouteParams;
    /** Return false to leave a route out of the crawl. Routes left out are listed as skipped. */
    routeFilter?: (route: RouteInfo) => boolean;
    /**
     * Themes to check each route in. Default `['light', 'dark']`. Each route mounts in one theme
     * and is switched to the other, see {@link defineSmokeCrawl}.
     */
    themes?: ThemeName[];
}

/** The toolkit `test` and `expect`, or extensions of them with app fixtures. */
export interface CrawlTestApi {
    test: typeof hoistTest;
    expect: typeof hoistExpect;
}

interface CrawlArgs {
    hoist: HoistApp;
    hoistErrors: ErrorMonitor;
}

/**
 * Register smoke-crawl tests for one Hoist app.
 *
 * Each test loads the app once, then visits its routes in-app with the Hoist router. On every
 * route it settles the page, checks the error monitor, switches theme, settles and checks again.
 * Each route is one `test.step`, and checks are soft, so one bad route does not hide the rest.
 *
 * Theme coverage has a limit. A route mounts in one theme and is then switched to the other, so
 * code that reads the theme only when it mounts - a model constructor, a chart built once - runs
 * in the mount theme only. The mount theme alternates between routes: with the default themes,
 * the first route of each test mounts in light, the second in dark, and so on. Reversing
 * `themes` flips which theme each route mounts in.
 *
 * A dev server that rebuilds during the crawl can push code into the page or reload it. When a
 * check fails after such activity, the crawl waits for the build, loads the app again and repeats
 * the check, up to `DEV_SERVER_ATTEMPTS` times. A check that fails without it runs once.
 *
 * ```ts
 * defineSmokeCrawl({app: 'admin', tags: ['@admin'], sections: ['general', 'tests']});
 * ```
 *
 * @param api - pass an app's extended `test` and `expect` to run with its own fixtures.
 */
export function defineSmokeCrawl(
    config: SmokeCrawlConfig,
    api: CrawlTestApi = {test: hoistTest, expect: hoistExpect}
): void {
    const {test, expect} = api,
        {app, title = app, tags = [], sections, themes = ['light', 'dark']} = config,
        crawler = new Crawler(api, config, themes);

    test.describe(
        title,
        {tag: ['@smoke', ...tags], annotation: {type: APP_ANNOTATION, description: app}},
        () => {
            // Register `parts` tests that each crawl one contiguous slice of the selected routes.
            const defineParts = (
                label: string,
                parts: number,
                select: (found: RouteDiscovery) => RouteInfo[]
            ) => {
                for (let part = 0; part < parts; part++) {
                    const partLabel = parts > 1 ? `${label} (part ${part + 1} of ${parts})` : label;
                    test(partLabel, async ({hoist, hoistErrors}) => {
                        const args = {hoist, hoistErrors},
                            found = await crawler.loadAsync(args),
                            routes = select(found),
                            from = Math.floor((part * routes.length) / parts),
                            to = Math.floor(((part + 1) * routes.length) / parts);
                        if (!sections && part === 0) crawler.reportDiscovery(found);
                        await crawler.crawlAsync(args, routes.slice(from, to));
                    });
                }
            };

            if (!sections) {
                defineParts('all routes', config.parts ?? 1, found => found.leaves);
                return;
            }

            test('route sections match the spec', async ({hoist, hoistErrors}) => {
                const found = await crawler.loadAsync({hoist, hoistErrors}),
                    expected = sections.map(it => (typeof it === 'string' ? it : it.name)),
                    actual = crawler.sectionsOf(found.leaves),
                    missing = actual.filter(it => !expected.includes(it)),
                    stale = expected.filter(it => !actual.includes(it));
                crawler.reportDiscovery(found);
                expect(
                    {missing, stale},
                    `Route sections of '${app}' differ from the spec. A 'missing' section has ` +
                        `routes the spec does not crawl - add it. A 'stale' section has no ` +
                        `visitable route at runtime. Before removing it, check whether the app ` +
                        `lost or renamed a route while its content still renders, which is a ` +
                        `regression to fix in the app.`
                ).toEqual({missing: [], stale: []});
            });

            sections.forEach(it => {
                const {name, parts} = typeof it === 'string' ? {name: it, parts: 1} : it;
                defineParts(name, parts, found => {
                    const routes = found.leaves.filter(
                        r => crawler.sectionOf(r, found.leaves) === name
                    );
                    expect(
                        routes.length,
                        `Section '${name}' of '${app}' has no routes to visit`
                    ).toBeGreaterThan(0);
                    return routes;
                });
            });
        }
    );
}

//------------------
// Implementation
//------------------
/**
 * Most times a failed check runs, when dev-server activity in the page may explain the failure.
 * Without such activity a check runs once.
 */
const DEV_SERVER_ATTEMPTS = 3;

/** One checked action, before it is reported. */
interface CheckResult {
    scope: string;
    /** Failing records made during the action. */
    errors: ErrorRecord[];
    /** A failure to drive the app that affects this step only, or null. */
    problem: string | null;
    /** An error that stops the test, or null. */
    fatal: Error | null;
}

class Crawler {
    private readonly test: typeof hoistTest;
    private readonly expect: typeof hoistExpect;

    constructor(
        api: CrawlTestApi,
        private readonly config: SmokeCrawlConfig,
        private readonly themes: ThemeName[]
    ) {
        this.test = api.test;
        this.expect = api.expect;
    }

    /** Open the app, check it loaded cleanly, and return its filtered routes. */
    async loadAsync(args: CrawlArgs): Promise<RouteDiscovery> {
        const {hoist, hoistErrors} = args,
            {app, routeFilter, routeParams} = this.config,
            [firstTheme] = this.themes;

        return this.test.step(`load /${app} [${firstTheme}]`, async () => {
            await this.checkAsync(args, `load /${app}`, async attempt => {
                hoistErrors.setContext({app, theme: firstTheme});
                const result = await this.runCheckAsync(
                    args,
                    `App '${app}' load [${firstTheme}]`,
                    async () => {
                        if (attempt > 1) {
                            await this.reopenAsync(args);
                        } else {
                            await hoist.openAsync(app);
                        }
                        await hoist.setThemeAsync(firstTheme);
                        await hoist.settleAsync();
                    },
                    // The crawl needs a running app, so any failure to drive it stops the test.
                    {allFatal: true}
                );
                return [result];
            });

            const found = await hoist.discoverRoutesAsync(routeParams);
            this.expect(
                found.unknownParams,
                `routeParams of '${app}' name routes that do not exist, or sit under a route ` +
                    `skipped for missing parameters`
            ).toEqual([]);
            if (!routeFilter) return found;

            const kept = found.leaves.filter(routeFilter),
                dropped = found.leaves.filter(it => !kept.includes(it));
            return {
                leaves: kept,
                skipped: [
                    ...found.skipped,
                    ...dropped.map(it => ({...it, reason: 'excluded by routeFilter'}))
                ]
            };
        });
    }

    /**
     * Visit each route and check it in every theme. With no routes, check the loaded app in the
     * remaining themes instead.
     */
    async crawlAsync(args: CrawlArgs, routes: RouteInfo[]): Promise<void> {
        const {hoist, hoistErrors} = args,
            {app} = this.config;

        if (!routes.length) {
            for (const theme of this.themes.slice(1)) {
                await this.test.step(`/${app} [${theme}]`, async () => {
                    await this.checkAsync(args, `/${app} [${theme}]`, async attempt => {
                        hoistErrors.setContext({app, theme});
                        const result = await this.runCheckAsync(
                            args,
                            `App '${app}' [${theme}]`,
                            async () => {
                                if (attempt > 1) await this.reopenAsync(args);
                                await hoist.setThemeAsync(theme);
                                await hoist.settleAsync();
                            }
                        );
                        return [result];
                    });
                });
            }
            return;
        }

        for (const [idx, route] of routes.entries()) {
            // Alternate theme order, so each route needs one switch: light-dark, dark-light, ...
            const order = idx % 2 === 0 ? this.themes : [...this.themes].reverse(),
                lastTheme = order[order.length - 1];
            await this.test.step(`${route.name} [${order.join(', ')}]`, async () => {
                const results = await this.checkAsync(args, route.name, async attempt => {
                    const ret: CheckResult[] = [];
                    for (const [themeIdx, theme] of order.entries()) {
                        hoistErrors.setContext({app, route: route.name, theme});
                        const result = await this.runCheckAsync(
                            args,
                            `Route '${route.name}' [${theme}]`,
                            async () => {
                                if (themeIdx === 0 && attempt > 1) await this.reopenAsync(args);
                                await hoist.setThemeAsync(theme);
                                if (themeIdx === 0) {
                                    await hoist.navigateAsync(route.name, route.params);
                                } else {
                                    await hoist.settleAsync();
                                }
                            }
                        );
                        ret.push(result);
                        if (result.problem || result.fatal) break;
                    }
                    return ret;
                });

                // After a failure, switch to the theme the next route starts in while still on
                // this route, so errors from the switch are not reported on the next route.
                if (results[results.length - 1].problem) {
                    await this.checkAsync(args, `${route.name} [switch]`, async attempt => {
                        hoistErrors.setContext({app, route: route.name, theme: lastTheme});
                        const result = await this.runCheckAsync(
                            args,
                            `Route '${route.name}' [switch to ${lastTheme} after failure]`,
                            async () => {
                                if (attempt > 1) await this.reopenAsync(args);
                                await hoist.setThemeAsync(lastTheme);
                                await hoist.settleAsync();
                            }
                        );
                        return [result];
                    });
                }
            });
        }
    }

    sectionsOf(leaves: RouteInfo[]): string[] {
        return [...new Set(leaves.map(it => this.sectionOf(it, leaves)))];
    }

    sectionOf(route: RouteInfo, leaves: RouteInfo[]): string {
        return sectionOf(route.name, sharedRootName(leaves));
    }

    /** List skipped routes as annotations, for the summary reporter. */
    reportDiscovery({skipped}: RouteDiscovery): void {
        const {annotations} = this.test.info();
        skipped.forEach(it =>
            annotations.push({
                type: SKIPPED_ROUTE_ANNOTATION,
                description: `${this.config.app}: ${it.name} (${it.path}) - ${it.reason}`
            })
        );
    }

    /**
     * Run a check and report its results. Returns the results reported.
     *
     * A dev server that rebuilds while the test runs can push code into the page or reload it, and
     * so raise errors the app does not have. If a check fails and the page shows such activity
     * since the toolkit loaded it, the check runs again: `run` is called with the next attempt
     * number, and must load the app again before it repeats its action. Errors of a repeated
     * attempt stay in the records file and are listed in the run summary. They are never dropped
     * silently. After `DEV_SERVER_ATTEMPTS` attempts the failure is reported, with a note that
     * names the dev server.
     */
    private async checkAsync(
        args: CrawlArgs,
        label: string,
        run: (attempt: number) => Promise<CheckResult[]>
    ): Promise<CheckResult[]> {
        const {hoistErrors} = args,
            repeated: string[] = [];
        for (let attempt = 1; ; attempt++) {
            const results = await run(attempt),
                failed = results.filter(it => !isClean(it)),
                activity = hoistErrors.devServerActivity > 0;

            if (failed.length && activity && attempt < DEV_SERVER_ATTEMPTS) {
                hoistErrors.discard(
                    failed.flatMap(it => it.errors),
                    `Check repeated after dev-server activity in the page (attempt ${attempt})`
                );
                repeated.push(describeFailure(failed[0]));
                continue;
            }

            if (repeated.length) {
                const info = this.test.info();
                info.annotations.push({
                    type: DEV_SERVER_RECHECK_ANNOTATION,
                    description:
                        `${info.titlePath.slice(1).join(' › ')}: ${label} - ` +
                        `${failed.length ? 'failed' : 'passed'} on attempt ${attempt}. ` +
                        `First attempt: ${repeated[0]}`
                });
            }
            this.report(results, failed.length && activity ? attempt : 0);
            return results;
        }
    }

    /**
     * Report each result as soft checks, then throw a fatal error if there is one. `attempts` is
     * the number of attempts that all saw dev-server activity, or 0.
     */
    private report(results: CheckResult[], attempts: number): void {
        const note = attempts
            ? ` (the dev server rebuilt or reloaded the page during all ${attempts} attempts, ` +
              `so these errors may come from that, not the app)`
            : '';
        for (const {scope, errors, problem, fatal} of results) {
            this.expect.soft(errors).toHaveNoErrors(scope + note);
            this.expect.soft(problem).toHaveNoFailure(scope + note);
            if (!fatal) continue;
            if (!attempts) throw fatal;
            throw new HoistAppError(
                'dev-server',
                `${scope}${note}. Last error: ${firstLine(fatal)}`
            );
        }
    }

    /**
     * Run one action, then collect the errors it raised. A failure to drive the app that affects
     * one step only is kept as a problem, so the crawl can move to the next route. Other failures,
     * or all with `allFatal`, are kept as fatal.
     */
    private async runCheckAsync(
        {hoist, hoistErrors}: CrawlArgs,
        scope: string,
        action: () => Promise<void>,
        {allFatal = false}: {allFatal?: boolean} = {}
    ): Promise<CheckResult> {
        let problem: string = null,
            fatal: Error = null;
        try {
            await action();
            await hoist.recordRenderedErrorsAsync();
        } catch (e) {
            if (e instanceof HoistAppError && !e.fatal && !allFatal) {
                problem = e.message;
            } else {
                fatal = e instanceof Error ? e : new Error(String(e));
            }
        }
        return {scope, errors: await hoistErrors.takeNewFailuresAsync(), problem, fatal};
    }

    /**
     * Load the app again for a repeated check: wait for the dev server to finish its build, mark
     * errors the old page raised in the meantime, then open the app.
     */
    private async reopenAsync({hoist, hoistErrors}: CrawlArgs): Promise<void> {
        await hoist.waitForDevServerIdleAsync();
        hoistErrors.discard(
            await hoistErrors.takeNewFailuresAsync(),
            'Raised by the page before it was loaded again for a repeated check'
        );
        await hoist.openAsync(this.config.app);
    }
}

function isClean(result: CheckResult): boolean {
    return !result.errors.length && !result.problem && !result.fatal;
}

/** First line of a check's first failure, for the run summary. */
function describeFailure({errors, problem, fatal}: CheckResult): string {
    const text = errors.length
        ? `[${errors[0].type}] ${errors[0].text}`
        : (problem ?? firstLine(fatal));
    const line = text.split('\n')[0];
    return line.length > 200 ? line.slice(0, 200) + '...' : line;
}

function firstLine(e: unknown): string {
    return String((e as Error)?.message ?? e).split('\n')[0];
}
