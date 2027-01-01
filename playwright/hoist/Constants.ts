/**
 * Names shared between fixtures, the crawl and the summary reporter. Kept free of imports, so the
 * reporter can load it in the runner process without pulling in fixtures.
 */

/** File in each test's output folder with every record, including allowed errors and warnings. */
export const RECORDS_FILE = 'hoist-records.json';

/** Attachment with known-issue usage, read by the summary reporter to find stale entries. */
export const KNOWN_ISSUES_ATTACHMENT = 'hoist-known-issues.json';

/** Annotation type naming the app a test covers. The summary reporter groups timings by it. */
export const APP_ANNOTATION = 'hoist-app';

/** Annotation type listing a route the crawl skipped. */
export const SKIPPED_ROUTE_ANNOTATION = 'hoist-skipped-route';

/** Annotation type listing a check the crawl repeated after dev-server activity in the page. */
export const DEV_SERVER_RECHECK_ANNOTATION = 'hoist-dev-server-recheck';
