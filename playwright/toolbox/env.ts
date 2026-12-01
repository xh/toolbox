import {PasswordLogin} from '../hoist/AuthStrategy';

/**
 * Where the suite points and who it logs in as. Every value can be overridden by an environment
 * variable, so a worktree on another port or a different server works without code changes.
 */

/** Origin of the Toolbox client dev server. The dev server proxies `/api` to the Grails server. */
export const BASE_URL =
    process.env.XH_E2E_BASE_URL ?? `http://localhost:${process.env.XH_DEV_PORT ?? 3000}`;

/** Toolbox's Hoist app code, as reported by `/api/xh/version`. */
export const APP_CODE = 'toolbox';

/** Login as the throwaway admin of an agent-login server. See docs/running-locally.md. */
export const AUTH = new PasswordLogin({
    username: process.env.XH_E2E_USERNAME ?? 'agent@xh.io',
    password: process.env.XH_E2E_PASSWORD ?? 'localDevOnly'
});

/** How to start servers the suite can use. Printed when pre-flight fails. */
export const START_HINT =
    'Start them with `xh-server start both --agent-login` from the Toolbox root, or see ' +
    '"Agent-driven sessions" in docs/running-locally.md. Set XH_E2E_BASE_URL (or XH_DEV_PORT) ' +
    'if the client runs elsewhere.';
