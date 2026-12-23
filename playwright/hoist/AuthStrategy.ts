import type {Browser, BrowserContext} from '@playwright/test';
import {request} from '@playwright/test';
import {fetchJsonAsync} from './Preflight';

/** Cookies and local storage that make a browser context authenticated. */
export type StorageState = Awaited<ReturnType<BrowserContext['storageState']>>;

/**
 * What an auth strategy produces: everything a new browser context needs to start logged in.
 *
 * `initScripts` run in every page before app code. A strategy that keeps a token in
 * sessionStorage, which storage state cannot carry, puts it there with one.
 */
export interface HoistSession {
    storageState?: StorageState;
    initScripts?: string[];
}

/** What a strategy gets to work with. */
export interface AuthContext {
    /** Origin of the app under test, e.g. `http://localhost:3000`. */
    baseURL: string;
    /** Worker browser, for strategies that must log in through a page. */
    browser: Browser;
}

/**
 * Produces an authenticated session for a Hoist app.
 *
 * The toolkit calls a strategy once per worker and applies the session to every browser context
 * in that worker. Strategies differ by how the app authenticates:
 *
 * - {@link PasswordLogin} - Hoist form login, for apps with `useOAuth: false`.
 * - Planned: token injection for OAuth apps, and sessions captured by hand and replayed.
 */
export interface AuthStrategy {
    /** Short name for messages, e.g. `password login as test@example.com`. */
    readonly description: string;

    /**
     * Check that the server supports this strategy, and throw an actionable error if not.
     * Pre-flight calls it once, before any test runs.
     */
    checkServerAsync?(baseURL: string): Promise<void>;

    /** Log in and return the session for new browser contexts. */
    createSessionAsync(ctx: AuthContext): Promise<HoistSession>;
}

export interface PasswordLoginConfig {
    username: string;
    password: string;
    /** Path prefix of the Hoist server API on the base URL. Default `/api`. */
    apiPath?: string;
}

/**
 * Hoist form login: POST form-encoded credentials to `xh/login` and keep the session cookie it
 * sets. Needs no browser page, so it is fast and immune to login-form overlays.
 */
export class PasswordLogin implements AuthStrategy {
    private readonly config: PasswordLoginConfig;

    constructor(config: PasswordLoginConfig) {
        this.config = config;
    }

    get description(): string {
        return `password login as ${this.config.username}`;
    }

    /** The server must accept password login, i.e. `xh/authConfig` reports `useOAuth: false`. */
    async checkServerAsync(baseURL: string): Promise<void> {
        const url = this.apiUrl(baseURL, 'xh/authConfig'),
            authConfig = await fetchJsonAsync(url);
        if (authConfig?.useOAuth !== false) {
            throw new Error(
                `The server at ${baseURL} uses OAuth (${url} reports useOAuth: ` +
                    `${authConfig?.useOAuth}), but this suite logs in with a password. Restart ` +
                    `the server with password login enabled.`
            );
        }
    }

    async createSessionAsync({baseURL}: AuthContext): Promise<HoistSession> {
        const {username, password} = this.config,
            url = this.apiUrl(baseURL, 'xh/login'),
            ctx = await request.newContext({baseURL});

        try {
            const resp = await ctx.post(url, {form: {username, password}}),
                body = await resp.text();
            let success = false;
            try {
                success = JSON.parse(body).success === true;
            } catch {
                // Not JSON - reported below with the raw body.
            }
            if (!resp.ok() || !success) {
                throw new Error(
                    `Password login as '${username}' failed: POST ${url} returned HTTP ` +
                        `${resp.status()} ${body.slice(0, 200)}. Check the credentials and that ` +
                        `the server has this user and accepts password login.`
                );
            }
            return {storageState: await ctx.storageState()};
        } finally {
            await ctx.dispose();
        }
    }

    private apiUrl(baseURL: string, endpoint: string): string {
        const api = this.config.apiPath ?? '/api';
        return new URL(`${api.replace(/\/$/, '')}/${endpoint}`, baseURL).toString();
    }
}
