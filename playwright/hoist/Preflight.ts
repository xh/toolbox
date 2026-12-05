import type {AuthStrategy} from './AuthStrategy';
import {PREFLIGHT_TIMEOUT} from './Timeouts';

export interface PreflightConfig {
    /** Origin of the app under test, e.g. `http://localhost:3000`. */
    baseURL: string;
    /** App code the server must report from `xh/version`. */
    appCode: string;
    /** Auth strategy the suite uses. Its own server check runs too, if it has one. */
    auth?: AuthStrategy | null;
    /** How to start the expected servers. Appended to every failure message. */
    startHint?: string;
    /** Path prefix of the Hoist server API on `baseURL`. Default `/api`. */
    apiPath?: string;
}

/**
 * Check the target before any test runs: the origin serves the expected Hoist app, and supports
 * the suite's auth strategy.
 *
 * Without this, a stopped server or another Hoist app on the same port shows up as a login
 * timeout deep inside a test. Call it from a Playwright `globalSetup` file - it also runs in UI
 * mode, when a run starts.
 */
export async function runPreflightAsync(config: PreflightConfig): Promise<void> {
    const {baseURL, appCode, auth, startHint, apiPath = '/api'} = config,
        api = new URL(apiPath, baseURL).toString().replace(/\/$/, ''),
        hint = startHint ? `\n${startHint}` : '';

    let version: any;
    try {
        version = await fetchJsonAsync(`${api}/xh/version`);
    } catch (e) {
        throw new Error(
            `Pre-flight failed: could not read ${api}/xh/version (${e}). Is the client dev ` +
                `server running at ${baseURL}, with the Hoist server up behind it?${hint}`
        );
    }
    if (version?.appCode !== appCode) {
        throw new Error(
            `Pre-flight failed: ${baseURL} serves Hoist app '${version?.appCode}', not ` +
                `'${appCode}'. Another app is likely using this port. Stop it, or point the ` +
                `suite at the right origin.${hint}`
        );
    }

    if (auth?.checkServerAsync) {
        try {
            await auth.checkServerAsync(baseURL);
        } catch (e) {
            throw new Error(`Pre-flight failed for ${auth.description}: ${e.message}${hint}`);
        }
    }
}

/** GET a URL and parse its JSON, with the pre-flight timeout. */
export async function fetchJsonAsync(url: string): Promise<any> {
    const resp = await fetch(url, {signal: AbortSignal.timeout(PREFLIGHT_TIMEOUT)});
    if (!resp.ok) throw new Error(`HTTP ${resp.status} from ${url}`);
    return resp.json();
}
