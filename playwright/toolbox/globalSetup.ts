import {runPreflightAsync} from '../hoist/Preflight';
import {APP_CODE, AUTH, BASE_URL, START_HINT} from './env';

/** Check that Toolbox is up and accepts the suite's login before any test runs. */
export default async function globalSetup(): Promise<void> {
    await runPreflightAsync({
        baseURL: BASE_URL,
        appCode: APP_CODE,
        auth: AUTH,
        startHint: START_HINT
    });
}
