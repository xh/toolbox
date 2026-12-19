import type {XHApi} from '@xh/hoist/core/XH';

/** A concrete theme the toolkit can switch an app into. */
export type ThemeName = 'light' | 'dark';

/**
 * Kinds of problem the error monitor records.
 *
 * Failing kinds fail a test unless a known-issue entry allows them. Informational kinds are
 * attached to the report only.
 */
export type FailingRecordType =
    | 'console-error'
    | 'page-error'
    | 'request-failed'
    | 'http-error'
    | 'exception-dialog'
    | 'error-message';

/**
 * `dev-server` marks activity of a dev server's own client in the page: a hot update, a lazy
 * compile, or a page reload no test action asked for. It never fails a test by itself, but it
 * makes the crawl check a failed route again.
 */
export type InfoRecordType = 'console-warning' | 'request-aborted' | 'dev-server';

export type RecordType = FailingRecordType | InfoRecordType;

/** Where the app was when a record was made. */
export interface RecordContext {
    /** Client app code or path, e.g. `admin`. */
    app?: string;
    /** Route name being checked, e.g. `default.grids.standard`. Absent while the app loads. */
    route?: string;
    /** Theme active at the time. */
    theme?: ThemeName;
    /** Route checked before this one, if any. A late error may have started there. */
    previousRoute?: string;
}

/** One problem seen by the error monitor. */
export interface ErrorRecord extends RecordContext {
    type: RecordType;
    text: string;
    /** Request URL, or the script URL a console message or page error came from. */
    url?: string;
    /** Extra detail for the report, e.g. a response body or stack. Not used for matching. */
    detail?: string;
    /** First app-source stack frame of a page error, e.g. `src/Foo.ts:12:3`. */
    source?: string;
    /** Milliseconds since the monitor started. */
    atMs: number;
    /** Reason of the known-issue entry that allowed this record, if any. */
    allowedBy?: string;
    /** Why a failure was not reported, e.g. the check was repeated after a dev-server rebuild. */
    discarded?: string;
}

/**
 * An accepted problem, supplied by the app layer.
 *
 * Every entry needs a `reason` and at least one of `text` or `url`. Scope entries as narrowly as
 * possible - an entry that matches too much hides new bugs.
 */
export interface KnownIssue {
    /** Why this is accepted. Say what is wrong and where, so the entry can be removed later. */
    reason: string;
    /** Record types the entry applies to. All failing types if omitted. */
    type?: FailingRecordType | FailingRecordType[];
    /** Matches the record text. A string matches as a substring. */
    text?: string | RegExp;
    /** Matches the record URL. A string matches as a substring. */
    url?: string | RegExp;
    /** Limit the entry to one or more apps, by the code used in the crawl config. */
    app?: string | string[];
    /** Limit the entry to a route. A string matches the route name exactly. */
    route?: string | RegExp;
    /** Limit the entry to one theme. */
    theme?: ThemeName;
    /**
     * True for an issue that does not show on every run - timing-dependent, caused by an external
     * service, or tied to one build mode. Such entries are kept out of the "never matched" list.
     */
    intermittent?: boolean;
}

/** A route discovered at runtime, flattened from the app's route tree. */
export interface RouteInfo {
    /** Fully qualified route name, e.g. `default.grids.standard`. */
    name: string;
    /** Full path, including parent segments. */
    path: string;
    /** Values for the route's path parameters, from the crawl's `routeParams`. */
    params?: Record<string, string>;
}

/** A route the crawl will not visit, with the reason. */
export interface SkippedRoute extends RouteInfo {
    reason: string;
}

/** Result of reading an app's route tree. */
export interface RouteDiscovery {
    /** Leaf routes the crawl can visit, in tree order. */
    leaves: RouteInfo[];
    /** Routes left out, e.g. because their path needs parameters or a filter excluded them. */
    skipped: SkippedRoute[];
    /** Names given route params that match no route in the app - likely typos or stale. */
    unknownParams?: string[];
}

declare global {
    interface Window {
        XH: XHApi;
    }
}
