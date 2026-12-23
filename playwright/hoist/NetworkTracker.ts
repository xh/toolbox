import type {Page, Request} from '@playwright/test';
import {LONG_REQUEST_MS} from './Timeouts';

/**
 * Resource types that hold up settle: data requests, plus scripts so a lazily loaded code chunk
 * counts as work in progress.
 */
const TRACKED_TYPES = new Set(['fetch', 'xhr', 'script']);

/**
 * Tracks in-flight fetch, XHR and script requests on the Node side, from Playwright's request
 * events.
 *
 * Settle asks two questions: is anything in flight, and when did traffic last change? Requests
 * open longer than `LONG_REQUEST_MS` are treated as streams or long polls and stop counting, so
 * an app with background streaming can still settle. WebSocket traffic is not a request here and
 * never holds up settle.
 */
export class NetworkTracker {
    private readonly inflight = new Map<Request, number>();
    private lastActivityMs = Date.now();

    constructor(page: Page) {
        page.on('request', req => this.onStart(req));
        page.on('requestfinished', req => this.onEnd(req));
        page.on('requestfailed', req => this.onEnd(req));
    }

    /** Number of tracked requests in flight, not counting long-running ones. */
    get activeCount(): number {
        const cutoff = Date.now() - LONG_REQUEST_MS;
        let ret = 0;
        this.inflight.forEach(startMs => {
            if (startMs >= cutoff) ret++;
        });
        return ret;
    }

    /** Milliseconds since a tracked request last started or ended. */
    get idleMs(): number {
        return Date.now() - this.lastActivityMs;
    }

    /** Describe the requests in flight, for a settle timeout message. */
    describeInflight(): string[] {
        const now = Date.now();
        return [...this.inflight.entries()].map(
            ([req, startMs]) => `${req.method()} ${req.url()} (open ${now - startMs}ms)`
        );
    }

    private onStart(req: Request): void {
        if (!TRACKED_TYPES.has(req.resourceType())) return;
        this.inflight.set(req, Date.now());
        this.lastActivityMs = Date.now();
    }

    private onEnd(req: Request): void {
        if (!this.inflight.delete(req)) return;
        this.lastActivityMs = Date.now();
    }
}
