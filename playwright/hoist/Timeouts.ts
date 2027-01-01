/**
 * Named timing constants for the Hoist test toolkit, in milliseconds.
 *
 * Keep waits event-driven. These values cap a wait or size a quiet window - none of them is a fixed
 * sleep.
 */

/** Maximum time for an app to reach `RUNNING` after a page load, including the bundle download. */
export const APP_START_TIMEOUT = 60_000;

/** Maximum time for a router transition to complete after `XH.navigate()`. */
export const NAVIGATE_TIMEOUT = 10_000;

/** Maximum time for a page to settle after a navigation or theme switch. */
export const SETTLE_TIMEOUT = 20_000;

/**
 * Quiet window for settle. The page counts as idle once no tracked request (fetch, XHR or
 * script) has been in flight, and no mask has shown, for this long.
 */
export const SETTLE_QUIET_MS = 150;

/** Poll interval for the settle loop. */
export const SETTLE_POLL_MS = 50;

/**
 * A tracked request in flight for longer than this is treated as a stream or long poll, and no
 * longer holds up settle. Such requests are listed if settle times out for another reason.
 */
export const LONG_REQUEST_MS = 5_000;

/**
 * Default floor of the trailing wait at the end of each test, before the page closes. Errors a
 * page raises after the test's last check, e.g. from a timer, are caught in this window. Set the
 * `hoistTrailingWaitMs` option to change it, or to 0 to turn it off.
 */
export const TRAILING_WAIT_MS = 1_600;

/** After the trailing floor, the wait also needs this long without a new record. */
export const TRAILING_QUIET_MS = 250;

/** Poll interval for the trailing wait. */
export const TRAILING_POLL_MS = 50;

/**
 * Maximum wait for a dev server to finish a build in progress, before the crawl reloads the page
 * to check a route again.
 */
export const DEV_SERVER_IDLE_TIMEOUT = 60_000;

/** Poll interval for the component matchers, e.g. `toHaveSortBy`, until their expect timeout. */
export const MATCHER_POLL_MS = 100;

/** Maximum time for a pre-flight HTTP check against the server under test. */
export const PREFLIGHT_TIMEOUT = 10_000;
