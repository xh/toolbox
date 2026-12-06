import type {Locator, Page} from '@playwright/test';
import type {ErrorMonitor} from './ErrorMonitor';
import {FormHelper} from './FormHelper';
import {GridHelper} from './GridHelper';
import {NetworkTracker} from './NetworkTracker';
import type {RouteParams} from './Routes';
import {discoverRoutesAsync} from './Routes';
import {SelectHelper} from './SelectHelper';
import {SwitchHelper} from './SwitchHelper';
import {TabContainerHelper} from './TabContainerHelper';
import {
    APP_START_TIMEOUT,
    DEV_SERVER_IDLE_TIMEOUT,
    NAVIGATE_TIMEOUT,
    SETTLE_POLL_MS,
    SETTLE_QUIET_MS,
    SETTLE_TIMEOUT
} from './Timeouts';
import type {RouteDiscovery, ThemeName} from './Types';

/** Why an app could not be driven further. */
export type HoistAppErrorKind =
    | 'auth'
    | 'load-failed'
    | 'access-denied'
    | 'fatal-dialog'
    | 'not-running'
    | 'start-timeout'
    | 'navigation'
    | 'settle-timeout'
    | 'theme'
    | 'dev-server';

/**
 * A failure to drive the app, with a message written to be read without the trace.
 *
 * `fatal` errors leave the app unusable, e.g. a load failure or a dialog that requires a reload.
 * Other errors affect one step only, and a crawl can move on.
 */
export class HoistAppError extends Error {
    readonly kind: HoistAppErrorKind;

    constructor(kind: HoistAppErrorKind, message: string) {
        super(message);
        this.name = 'HoistAppError';
        this.kind = kind;
    }

    get fatal(): boolean {
        return !['navigation', 'settle-timeout', 'theme', 'dev-server'].includes(this.kind);
    }
}

/** Snapshot of app state read from the page in one round trip. */
interface PageStatus {
    appState: string;
    route: string;
    masks: number;
    dialog: {title: string; message: string; requireReload: boolean} | null;
    accessDeniedMessage: string;
}

/**
 * Drives one Hoist app in one page: load it, wait for it, settle it, navigate and switch theme.
 *
 * Reads the live Hoist runtime through `page.evaluate()`. Records problems it finds in the page,
 * such as the exception dialog, to the error monitor.
 */
export class HoistApp {
    readonly page: Page;
    readonly monitor: ErrorMonitor;
    readonly network: NetworkTracker;
    private appPath: string = null;

    constructor(page: Page, monitor: ErrorMonitor) {
        this.page = page;
        this.monitor = monitor;
        this.network = new NetworkTracker(page);
    }

    //------------------
    // Lifecycle
    //------------------
    /**
     * Load an app by path relative to `baseURL`, e.g. `admin`, and wait until it is running.
     * Fails fast, with the app's own message, if it fails to load, denies access or asks for login.
     */
    async openAsync(path: string): Promise<void> {
        this.appPath = path.startsWith('/') ? path : `/${path}`;
        this.monitor.expectDocumentLoad();
        await this.page.goto(this.appPath);
        await this.waitForRunningAsync();
    }

    /**
     * Load an app and navigate to a route, for a spec that tests one page. Sets the error
     * monitor's context first, so known issues scoped to the app and route apply.
     */
    async openRouteAsync(
        app: string,
        route: string,
        params: Record<string, string> = {}
    ): Promise<void> {
        this.monitor.setContext({app, route});
        await this.openAsync(app);
        await this.navigateAsync(route, params);
    }

    /**
     * Wait until the dev server serving the app has no build in progress. Returns at once if no
     * app was opened, or the server is not a dev server.
     *
     * The Rsbuild dev server holds asset requests while it builds, so a GET of the app page returns
     * when the build is done. A static server, e.g. for a production build, answers at once.
     */
    async waitForDevServerIdleAsync(): Promise<void> {
        if (!this.appPath) return;
        const url = new URL(this.appPath, this.page.url()).toString();
        await this.page.request
            .get(url, {timeout: DEV_SERVER_IDLE_TIMEOUT, failOnStatusCode: false})
            .catch(() => {});
    }

    /** Wait for `XH.appState` to reach `RUNNING`, failing fast on a terminal state. */
    async waitForRunningAsync(timeout: number = APP_START_TIMEOUT): Promise<void> {
        const handle = await this.page
            .waitForFunction(
                () => {
                    const XH = window.XH as any,
                        state = XH?.appState,
                        dialog = XH?.appContainerModel?.exceptionDialogModel?.displayData;
                    if (dialog?.options?.requireReload) return 'FATAL_DIALOG';
                    const done = ['RUNNING', 'LOAD_FAILED', 'ACCESS_DENIED', 'LOGIN_REQUIRED'];
                    return done.includes(state) ? state : false;
                },
                null,
                {timeout, polling: 100}
            )
            .catch(async e => {
                const status = await this.readStatusAsync().catch(() => null);
                throw new HoistAppError(
                    'start-timeout',
                    `App did not reach RUNNING at ${this.page.url()}: ${firstLine(e)}. ` +
                        `Last appState: ${status?.appState ?? 'unknown (Hoist not loaded)'}.` +
                        dialogSuffix(status)
                );
            });
        const state = (await handle.jsonValue()) as string;
        if (state === 'RUNNING') return;

        const status = await this.readStatusAsync();
        switch (state) {
            case 'LOGIN_REQUIRED':
                throw new HoistAppError(
                    'auth',
                    `App at ${this.page.url()} asked for login (appState LOGIN_REQUIRED). The ` +
                        `browser session is not authenticated - check the auth strategy and its ` +
                        `credentials, and that the server accepts them.`
                );
            case 'ACCESS_DENIED':
                throw new HoistAppError(
                    'access-denied',
                    `App at ${this.page.url()} denied access: ${status.accessDeniedMessage}`
                );
            case 'LOAD_FAILED':
                throw new HoistAppError(
                    'load-failed',
                    `App at ${this.page.url()} failed to load (appState LOAD_FAILED).` +
                        dialogSuffix(status)
                );
            default:
                throw new HoistAppError(
                    'fatal-dialog',
                    `App at ${this.page.url()} showed an error that requires a reload ` +
                        `(appState ${status.appState}).` +
                        dialogSuffix(status)
                );
        }
    }

    //------------------
    // Settle
    //------------------
    /**
     * Wait until the page is idle: no Hoist mask showing and no tracked request in flight, both
     * for a quiet window of `SETTLE_QUIET_MS`, counted from the call.
     *
     * The quiet window also covers work a navigation starts a few ticks later. Requests open longer
     * than `LONG_REQUEST_MS` do not hold settle up. Once quiet, it waits two animation frames so
     * React commits pending renders. An exception dialog seen while settling is recorded and
     * closed, so it cannot block the next step.
     */
    async settleAsync({timeout = SETTLE_TIMEOUT}: {timeout?: number} = {}): Promise<void> {
        const start = Date.now(),
            deadline = start + timeout;
        let lastBusyMs = start,
            status: PageStatus;

        while (true) {
            status = await this.readStatusAsync();
            await this.handleDialogAsync(status);
            if (status.appState !== 'RUNNING') {
                throw new HoistAppError(
                    'not-running',
                    `App left RUNNING while settling - appState is ${status.appState}.` +
                        dialogSuffix(status)
                );
            }

            const now = Date.now();
            if (status.masks > 0 || this.network.activeCount > 0) lastBusyMs = now;
            const quietMs = Math.min(now - lastBusyMs, this.network.idleMs);
            if (quietMs >= SETTLE_QUIET_MS) {
                // Let React commit and paint anything the last state change scheduled, so render
                // errors surface before the caller checks.
                await this.page.evaluate(
                    () =>
                        new Promise(resolve =>
                            requestAnimationFrame(() => requestAnimationFrame(resolve))
                        )
                );
                return;
            }

            if (now > deadline) {
                const inflight = this.network.describeInflight();
                throw new HoistAppError(
                    'settle-timeout',
                    `Page did not settle within ${timeout}ms on route '${status.route}'. ` +
                        `Masks showing: ${status.masks}. Requests in flight: ` +
                        (inflight.length ? inflight.join('; ') : 'none') +
                        '.'
                );
            }
            await this.page.waitForTimeout(SETTLE_POLL_MS);
        }
    }

    //------------------
    // Routing
    //------------------
    /** Read the app's route tree and flatten it to visitable leaves. */
    async discoverRoutesAsync(routeParams?: RouteParams): Promise<RouteDiscovery> {
        return discoverRoutesAsync(this.page, routeParams);
    }

    /** Current route name, or null for an app without routes. */
    async getRouteAsync(): Promise<string | null> {
        return this.page.evaluate(() => window.XH.routerState?.name ?? null);
    }

    /**
     * Navigate in-app with the Hoist router, settle, then check the router is on the target.
     *
     * Landing on a child of the target passes: an app may open a default child, e.g. a first
     * document under a docs route. A transition the router rejects, or a route that lands outside
     * the target, throws a navigation error.
     */
    async navigateAsync(routeName: string, params: Record<string, string> = {}): Promise<void> {
        const result = await this.page.evaluate(
            ({name, params, timeout}) =>
                new Promise<{error: string | null}>(resolve => {
                    const timer = setTimeout(() => resolve({error: 'TIMEOUT'}), timeout);
                    window.XH.router.navigate(name, params, {}, (err: any) => {
                        clearTimeout(timer);
                        // Already on the target is fine.
                        const code = err && String(err.code ?? err.message ?? err);
                        resolve({error: code && code !== 'SAME_STATES' ? code : null});
                    });
                }),
            {name: routeName, params, timeout: NAVIGATE_TIMEOUT}
        );
        if (result.error) {
            const landed = await this.getRouteAsync();
            throw new HoistAppError(
                'navigation',
                `Router rejected navigation to '${routeName}' with ${result.error}. ` +
                    `Router is on '${landed}'.`
            );
        }

        await this.settleAsync();

        const landed = await this.getRouteAsync();
        if (landed !== routeName && !landed?.startsWith(`${routeName}.`)) {
            throw new HoistAppError(
                'navigation',
                `Navigated to '${routeName}' but the router settled on '${landed}'. The route ` +
                    `forwards or the app redirected it.`
            );
        }
    }

    //------------------
    // Theme
    //------------------
    /**
     * Switch theme without writing the user's theme preference.
     *
     * Uses `XH.setTheme(theme, false)`. Parallel workers often share one user, so a persisted
     * change would leak into other tests.
     */
    async setThemeAsync(theme: ThemeName): Promise<void> {
        const dark = await this.page.evaluate(t => {
            window.XH.setTheme(t, false);
            return window.XH.darkTheme;
        }, theme);
        if (dark !== (theme === 'dark')) {
            throw new HoistAppError('theme', `Theme did not switch to ${theme}.`);
        }
    }

    //------------------
    // Components
    //------------------
    // One factory per component helper. Each takes the testId given to the component.

    /** Helper for the `Grid` with this testId. */
    grid(testId: string): GridHelper {
        return new GridHelper(this, testId);
    }

    /** Helper for the `Form` with this testId. */
    form(testId: string): FormHelper {
        return new FormHelper(this, testId);
    }

    /** Helper for the `Select` with this testId, e.g. a form field's `-input` id. */
    select(testId: string): SelectHelper {
        return new SelectHelper(this, testId);
    }

    /** Helper for the `SwitchInput` or `Checkbox` with this testId. */
    switchInput(testId: string): SwitchHelper {
        return new SwitchHelper(this, testId);
    }

    /** Helper for the `TabContainer` with this testId. */
    tabContainer(testId: string): TabContainerHelper {
        return new TabContainerHelper(this, testId);
    }

    //------------------
    // Toasts and messages
    //------------------
    /** Open toasts, from `XH.toast()` and its variants. Pass text to match one by its content. */
    toast(text?: string | RegExp): Locator {
        const toasts = this.page.locator('.xh-toast');
        return text ? toasts.filter({hasText: text}) : toasts;
    }

    /**
     * Close the first open toast that matches, with its close button, and wait until it is gone.
     * Pass text that only one toast shows.
     */
    async dismissToastAsync(text?: string | RegExp): Promise<void> {
        const toast = this.toast(text).first();
        await toast.getByRole('button', {name: 'Close'}).click();
        await toast.waitFor({state: 'hidden'});
    }

    /**
     * The open message dialog, from `XH.message()`, `XH.alert()`, `XH.confirm()` or
     * `XH.prompt()`. Pass text to match it by its content.
     */
    message(text?: string | RegExp): Locator {
        const messages = this.page.locator('.xh-message');
        return text ? messages.filter({hasText: text}) : messages;
    }

    /** Close the open message with its confirm or cancel button, and wait until it is gone. */
    async dismissMessageAsync(button: 'confirm' | 'cancel' = 'confirm'): Promise<void> {
        const message = this.message();
        await message.getByTestId(`xh-message-${button}-btn`).click();
        await message.waitFor({state: 'hidden'});
    }

    //------------------
    // Rendered errors
    //------------------
    /**
     * Record problems shown in the page rather than logged: an open exception dialog, and visible
     * Hoist `ErrorMessage` components, which error boundaries render in place of failed content.
     */
    async recordRenderedErrorsAsync(): Promise<void> {
        await this.handleDialogAsync(await this.readStatusAsync());
        const messages = await this.page.evaluate(() =>
            Array.from(document.querySelectorAll<HTMLElement>('.xh-error-message'))
                .filter(el => el.getClientRects().length > 0)
                .map(el => el.innerText.replace(/\s+/g, ' ').trim().slice(0, 300))
        );
        messages.forEach(text => this.monitor.record('error-message', text || '(no text)'));
    }

    //------------------
    // Implementation
    //------------------
    private async readStatusAsync(): Promise<PageStatus> {
        return this.page.evaluate(() => {
            const XH = window.XH as any,
                acm = XH?.appContainerModel,
                data = acm?.exceptionDialogModel?.displayData,
                ex = data?.exception;
            return {
                appState: XH?.appState ?? null,
                route: XH?.routerState?.name ?? null,
                masks: document.querySelectorAll('.xh-mask').length,
                dialog: data
                    ? {
                          title: String(data.options?.title ?? ex?.name ?? 'Error'),
                          message: String(ex?.message ?? data.options?.message ?? ex),
                          requireReload: !!data.options?.requireReload
                      }
                    : null,
                accessDeniedMessage: acm?.appStateModel?.accessDeniedMessage ?? null
            };
        });
    }

    /** Record an open exception dialog, then close it - or throw if it requires a reload. */
    private async handleDialogAsync(status: PageStatus): Promise<void> {
        const {dialog} = status;
        if (!dialog) return;
        this.monitor.record('exception-dialog', `${dialog.title}: ${dialog.message}`);
        if (dialog.requireReload) {
            throw new HoistAppError(
                'fatal-dialog',
                `App showed an exception dialog that requires a reload.` + dialogSuffix(status)
            );
        }
        await this.page.evaluate(() =>
            (window.XH as any).appContainerModel.exceptionDialogModel.close()
        );
    }
}

function dialogSuffix(status: PageStatus | null): string {
    const d = status?.dialog;
    return d ? ` Exception dialog: "${d.title}: ${d.message}".` : '';
}

/** First line of an error's message, e.g. a Playwright timeout without its call log. */
function firstLine(e: unknown): string {
    return String((e as Error)?.message ?? e).split('\n')[0];
}
