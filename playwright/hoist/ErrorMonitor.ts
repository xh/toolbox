import type {ConsoleMessage, Page, Request, Response} from '@playwright/test';
import {appliesToContext, findKnownIssue} from './KnownIssues';
import {TRAILING_POLL_MS, TRAILING_QUIET_MS} from './Timeouts';
import type {ErrorRecord, FailingRecordType, KnownIssue, RecordContext, RecordType} from './Types';

/** Record types that fail a test unless a known-issue entry allows them. */
const FAILING_TYPES: ReadonlySet<RecordType> = new Set<FailingRecordType>([
    'console-error',
    'page-error',
    'request-failed',
    'http-error',
    'exception-dialog',
    'error-message'
]);

/** Longest response body, stack or console argument kept on a record. */
const MAX_DETAIL_CHARS = 500;

/**
 * Requests that only a dev server's own client makes, never app code: hot-update manifests and
 * chunks (webpack and Rspack naming), and lazy-compilation triggers (Rspack, then webpack).
 */
const DEV_SERVER_REQUEST =
    /\.hot-update\.(json|m?js)(\?|$)|\/_rspack\/lazy\/trigger|\/lazy-compilation-using-/;

/** Known-issue usage for one test, read by the summary reporter. */
export interface KnownIssueUsage {
    /** Entries that applied to a context the test visited. */
    applicable: string[];
    /** Entries that matched a record. */
    matched: string[];
    /** Entries flagged `intermittent`. */
    intermittent: string[];
}

/**
 * Records problems a page reports, for tests to assert on at chosen points.
 *
 * Listeners only record. They never throw: an exception thrown from a page event listener can tear
 * down the browser context and leave every later step failing with "Target page has been closed".
 *
 * Each record is stamped with the context set via {@link setContext} - the app, route and theme
 * under test at that moment - and checked against the known-issue list when it is made.
 *
 * It also counts dev-server activity in the page since the toolkit last loaded it: hot updates,
 * lazy compiles and reloads no test action asked for. A dev server that rebuilds while a test runs
 * swaps code in the page or reloads it, which can raise errors the app does not have. The count
 * tells the crawl when a failed check is worth repeating on a fresh page load.
 */
export class ErrorMonitor {
    readonly records: ErrorRecord[] = [];

    private readonly knownIssues: KnownIssue[];
    private readonly startMs = Date.now();
    private readonly pendingWork = new Set<Promise<void>>();
    private readonly matchedReasons = new Set<string>();
    private readonly visitedContexts: RecordContext[] = [];
    private context: RecordContext = {};
    private cursor = 0;
    private lastEventMs = 0;
    private page: Page = null;
    private loadExpected = false;
    private devServerCount = 0;

    constructor(knownIssues: KnownIssue[]) {
        this.knownIssues = knownIssues;
    }

    /** Start listening to a page. Call once per page, before it navigates. */
    attach(page: Page): void {
        this.page = page;
        page.on('console', msg => this.safely(() => this.onConsole(msg)));
        page.on('pageerror', err => this.safely(() => this.onPageError(err)));
        page.on('request', req => this.safely(() => this.onRequest(req)));
        page.on('requestfailed', req => this.safely(() => this.onRequestFailed(req)));
        page.on('response', resp => this.safely(() => this.onResponse(resp)));
    }

    /**
     * Number of `dev-server` records since the toolkit last loaded the page, or since the monitor
     * started. Zero on a production build.
     */
    get devServerActivity(): number {
        return this.devServerCount;
    }

    /**
     * Announce that the toolkit is about to load a new document in the page, e.g. with
     * `page.goto()`. That load starts a fresh count of dev-server activity. A main-frame load
     * without this call counts as activity.
     */
    expectDocumentLoad(): void {
        this.loadExpected = true;
    }

    /** Mark records as not reported, with the reason, e.g. a check that was repeated. */
    discard(records: ErrorRecord[], reason: string): void {
        records.forEach(it => (it.discarded = reason));
    }

    /**
     * Set the app, route and theme that new records are stamped with. A change of route also
     * stamps the previous route, as an error that arrives late may have started there.
     */
    setContext(ctx: RecordContext): void {
        const prev = this.context,
            previousRoute = ctx.route !== prev.route ? prev.route : prev.previousRoute;
        this.context = {...ctx, previousRoute};
        this.visitedContexts.push(this.context);
    }

    /**
     * Add a record found by other means, e.g. a Hoist exception dialog read from the page.
     * Context fields passed here override the current context.
     */
    record(type: RecordType, text: string, extra: Partial<ErrorRecord> = {}): void {
        const rec: ErrorRecord = {
            ...this.context,
            type,
            text,
            atMs: Date.now() - this.startMs,
            ...extra
        };
        if (FAILING_TYPES.has(type)) {
            const issue = findKnownIssue(this.knownIssues, rec);
            if (issue) {
                rec.allowedBy = issue.reason;
                this.matchedReasons.add(issue.reason);
            }
        }
        this.lastEventMs = Date.now();
        this.records.push(rec);
    }

    /** Wait for listeners that are still reading response bodies or console arguments. */
    async flushAsync(): Promise<void> {
        while (this.pendingWork.size) await Promise.all([...this.pendingWork]);
    }

    /**
     * Return the failing, not-allowed records made since the last call, and move past them.
     * Use this at each check point, so each problem is reported once, against its own scope.
     */
    async takeNewFailuresAsync(): Promise<ErrorRecord[]> {
        await this.flushAsync();
        const fresh = this.records.slice(this.cursor);
        this.cursor = this.records.length;
        return fresh.filter(it => isFailure(it));
    }

    /**
     * Keep the page open until it has been quiet: at least `floorMs` from the call, and then no
     * new record for `TRAILING_QUIET_MS`. Catches errors a page raises after its last check, such
     * as a rejected promise from a timer. Returns early if the page closes.
     */
    async waitForTrailingErrorsAsync(page: Page, floorMs: number): Promise<void> {
        if (floorMs <= 0) return;
        const start = Date.now();
        while (!page.isClosed()) {
            const now = Date.now();
            if (
                now - start >= floorMs &&
                now - this.lastEventMs >= TRAILING_QUIET_MS &&
                !this.pendingWork.size
            ) {
                return;
            }
            // A page that keeps erroring cannot hold the test open for long.
            if (now - start >= floorMs * 3) return;
            await page.waitForTimeout(TRAILING_POLL_MS).catch(() => {});
        }
    }

    /**
     * Known-issue usage for this test. A reporter combines these across tests to find entries
     * that applied to a visited route but never matched.
     */
    getKnownIssueUsage(): KnownIssueUsage {
        const applicable = this.knownIssues
            .filter(issue => this.visitedContexts.some(ctx => appliesToContext(issue, ctx)))
            .map(it => it.reason);
        return {
            applicable,
            matched: [...this.matchedReasons],
            intermittent: this.knownIssues.filter(it => it.intermittent).map(it => it.reason)
        };
    }

    //------------------
    // Listeners
    //------------------
    private onConsole(msg: ConsoleMessage): void {
        const type = msg.type(),
            recType =
                type === 'error' || type === 'assert'
                    ? 'console-error'
                    : type === 'warning'
                      ? 'console-warning'
                      : null;
        if (!recType) return;

        const raw = msg.text();
        // Chromium logs this for every failed resource. The http-error or request-failed record
        // for the same request carries the URL and status, so this line adds only noise.
        if (recType === 'console-error' && raw.startsWith('Failed to load resource:')) return;

        const extra = {...this.context, url: msg.location()?.url || undefined};
        this.lastEventMs = Date.now();
        if (!/%[sdifoOc]/.test(raw) || msg.args().length < 2) {
            this.record(recType, raw, extra);
            return;
        }

        // A format string, e.g. React's `console.error('%o', error)`. Resolve its arguments in the
        // page, so the record holds the message rather than '%o'.
        this.track(
            formatConsoleAsync(msg)
                .catch(() => raw)
                .then(text => this.record(recType, text, extra))
        );
    }

    private onPageError(err: Error): void {
        this.record('page-error', `${err.name}: ${err.message}`, {
            detail: truncate(err.stack),
            source: firstAppFrame(err.stack)
        });
    }

    private onRequest(req: Request): void {
        const url = req.url(),
            mainFrame = this.page?.mainFrame();
        // A new main-frame document. Redirect hops belong to the load that started them.
        if (req.isNavigationRequest() && req.frame() === mainFrame && !req.redirectedFrom()) {
            if (this.loadExpected) {
                this.loadExpected = false;
                this.devServerCount = 0;
                return;
            }
            this.recordDevServer(
                `Page loaded a new document with no test action, e.g. a dev-server live reload: ` +
                    url,
                url
            );
            return;
        }
        if (DEV_SERVER_REQUEST.test(url)) {
            const what = url.includes('hot-update') ? 'hot update' : 'lazy compile';
            this.recordDevServer(`Dev-server ${what}: ${req.method()} ${url}`, url);
        }
    }

    private recordDevServer(text: string, url: string): void {
        this.devServerCount++;
        this.record('dev-server', text, {url});
    }

    private onRequestFailed(req: Request): void {
        const errorText = req.failure()?.errorText ?? 'unknown failure',
            text = `${errorText} ${req.method()} ${req.url()}`;
        // Aborts are routine: Hoist cancels superseded loads, and navigation cancels requests.
        const type = errorText.includes('ERR_ABORTED') ? 'request-aborted' : 'request-failed';
        this.record(type, text, {url: req.url()});
    }

    private onResponse(resp: Response): void {
        const status = resp.status();
        if (status < 400) return;

        const req = resp.request(),
            ctx = {...this.context},
            postData = req.postData();
        this.lastEventMs = Date.now();

        // Read the body for the report. Keep the context from when the response arrived.
        this.track(
            resp
                .text()
                .catch(() => '')
                .then(body => {
                    // Hoist servers answer errors with a JSON exception. Its name and message go
                    // in the text, so known issues can match on the server's own explanation.
                    const text =
                        `HTTP ${status} ${req.method()} ${resp.url()}` +
                        describeHoistException(body);
                    this.record('http-error', text, {
                        ...ctx,
                        url: resp.url(),
                        detail: [
                            postData ? `request: ${truncate(postData)}` : null,
                            body ? `response: ${truncate(body)}` : null
                        ]
                            .filter(Boolean)
                            .join(' | ')
                    });
                })
        );
    }

    /** Track async listener work, so a check point waits for it. */
    private track(work: Promise<void>): void {
        const tracked = work.catch(() => {}).finally(() => this.pendingWork.delete(tracked));
        this.pendingWork.add(tracked);
    }

    private safely(fn: () => void): void {
        try {
            fn();
        } catch (e) {
            // Never throw from a page listener. Keep the failure visible as a record instead.
            this.records.push({
                ...this.context,
                type: 'console-warning',
                text: `ErrorMonitor listener failed: ${e}`,
                atMs: Date.now() - this.startMs
            });
        }
    }
}

/** True if the record fails a test: a failing type that no known issue allowed. */
export function isFailure(rec: ErrorRecord): boolean {
    return FAILING_TYPES.has(rec.type) && !rec.allowedBy;
}

//------------------
// Implementation
//------------------
/** Resolve a console format string and its arguments, as the browser console would show it. */
async function formatConsoleAsync(msg: ConsoleMessage): Promise<string> {
    const args = await Promise.all(
        msg.args().map(handle =>
            handle.evaluate((v: unknown, max: number) => {
                let s: string;
                if (v instanceof Error) {
                    s = v.stack?.includes(v.message) ? v.stack : `${v.name}: ${v.message}`;
                } else if (typeof v === 'string') {
                    s = v;
                } else {
                    try {
                        s = JSON.stringify(v) ?? String(v);
                    } catch {
                        s = String(v);
                    }
                }
                return s.length > max ? s.slice(0, max) + '...' : s;
            }, MAX_DETAIL_CHARS)
        )
    );
    const [format, ...rest] = args;
    let out = format.replace(/%([sdifoOc%])/g, (match, spec) => {
        if (spec === '%') return '%';
        if (!rest.length) return match;
        const value = rest.shift();
        return spec === 'c' ? '' : value;
    });
    if (rest.length) out += ' ' + rest.join(' ');
    return out;
}

/**
 * The first stack frame outside `node_modules`, shortened. Frames from scripts a test injected
 * have no URL and are skipped.
 */
function firstAppFrame(stack: string | undefined): string | undefined {
    if (!stack) return undefined;
    for (const line of stack.split('\n')) {
        const m = /^\s*at (?:.*?\()?((?:webpack-internal|https?|file):\/\/[^)\s]+)\)?\s*$/.exec(
            line
        );
        if (!m || m[1].includes('/node_modules/')) continue;
        return m[1]
            .replace(/^webpack-internal:\/\/\//, '')
            .replace(/^https?:\/\/[^/]+/, '')
            .replace(/^(\.\.?\/)+/, '');
    }
    return undefined;
}

/** ` - Name: message` from a Hoist JSON exception body, or empty if the body is not one. */
function describeHoistException(body: string): string {
    try {
        const {name, message} = JSON.parse(body);
        if (!name && !message) return '';
        return ` - ${[name, message].filter(Boolean).join(': ')}`.slice(0, 300);
    } catch {
        return '';
    }
}

function truncate(s: string | undefined): string | undefined {
    if (!s) return undefined;
    return s.length > MAX_DETAIL_CHARS ? s.slice(0, MAX_DETAIL_CHARS) + '...' : s;
}
