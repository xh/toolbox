import {defineConfig, devices} from '@playwright/test';
import type {HoistTestOptions, HoistWorkerOptions} from './hoist/test';
import {AUTH, BASE_URL} from './toolbox/env';
import {KNOWN_ISSUES} from './toolbox/knownIssues';

/**
 * Toolbox end-to-end suite. Runs against servers that are already up - see README.md.
 * Chromium only. The mobile app runs on a phone profile, everything else on desktop Chrome.
 */
export default defineConfig<HoistTestOptions, HoistWorkerOptions>({
    testDir: './tests',
    globalSetup: './toolbox/globalSetup.ts',
    fullyParallel: true,
    forbidOnly: !!process.env.CI,
    // No retries: a flaky test is a defect to fix, not to retry around.
    retries: 0,
    // Override per run with `--workers=N`. CI runs the servers on the same small runner, so it uses
    // fewer.
    workers: process.env.CI ? 2 : 8,
    timeout: 3 * 60_000,
    globalTimeout: 20 * 60_000,
    reporter: [
        ['line'],
        ['./hoist/SummaryReporter.ts'],
        ['html', {open: 'never', outputFolder: 'playwright-report'}]
    ],
    use: {
        baseURL: BASE_URL,
        // A click on an element that never becomes actionable fails in seconds, not at the test
        // timeout.
        actionTimeout: 15_000,
        trace: 'retain-on-failure',
        screenshot: 'only-on-failure',
        // Toolkit options. Each worker loads this file, so the strategy instance and the RegExps
        // in the known issues reach the tests intact.
        hoistAuth: AUTH,
        hoistKnownIssues: KNOWN_ISSUES
    },
    projects: [
        {
            name: 'desktop',
            testIgnore: /mobile\.spec\.ts/,
            use: {...devices['Desktop Chrome']}
        },
        {
            name: 'mobile',
            testMatch: /mobile\.spec\.ts/,
            use: {...devices['Pixel 7']}
        }
    ]
});
