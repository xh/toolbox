import type {ExpectMatcherState, MatcherReturnType, Page} from '@playwright/test';
import {expect as baseExpect, test as baseTest} from '@playwright/test';
import type {StoreRecordId} from '@xh/hoist/data';
import {writeFile} from 'node:fs/promises';
import {isDeepStrictEqual} from 'node:util';
import type {AuthStrategy, HoistSession} from './AuthStrategy';
import {KNOWN_ISSUES_ATTACHMENT, RECORDS_FILE} from './Constants';
import {ErrorMonitor} from './ErrorMonitor';
import {formatFailures} from './Format';
import type {FormHelper, FormState} from './FormHelper';
import type {GridHelper, GridState} from './GridHelper';
import {HoistApp} from './HoistApp';
import {validateKnownIssues} from './KnownIssues';
import {MATCHER_POLL_MS, TRAILING_WAIT_MS} from './Timeouts';
import type {ErrorRecord, KnownIssue} from './Types';

/** Options an app sets per test, via the config `use` block or `test.use()`. */
export interface HoistTestOptions {
    /** Accepted problems. Records they match do not fail tests. */
    hoistKnownIssues: KnownIssue[];
    /**
     * Floor in ms of the trailing wait after each test, before the page closes. Errors raised in
     * it fail the test. Default `TRAILING_WAIT_MS`. 0 turns it off.
     */
    hoistTrailingWaitMs: number;
}

/** Options an app sets per worker, via the config `use` block. */
export interface HoistWorkerOptions {
    /** How to authenticate. Null runs tests without a session. */
    hoistAuth: AuthStrategy | null;
}

export interface HoistTestFixtures {
    /** Error monitor for this test's page. Fails the test on errors no check has consumed. */
    hoistErrors: ErrorMonitor;
    /** Driver for the Hoist app in this test's page. */
    hoist: HoistApp;
}

export interface HoistWorkerFixtures {
    /** Session from `hoistAuth`, created once per worker. */
    hoistSession: HoistSession | null;
}

/**
 * Playwright `test`, extended for Hoist apps.
 *
 * Set the options in the config `use` block, typed with `defineConfig<HoistTestOptions,
 * HoistWorkerOptions>()`, and import `test` and `expect` from here in every spec.
 *
 * - Authenticates once per worker with the `hoistAuth` strategy and applies the session to every
 *   context. A worker fixture, rather than a setup project, so it also works in UI mode.
 * - Attaches an {@link ErrorMonitor} to every page. At the end of each test it keeps the page open
 *   for a short trailing wait, then fails the test on errors no explicit check consumed.
 * - Provides `hoist`, a {@link HoistApp} driver for the page.
 */
export const test = baseTest.extend<
    HoistTestOptions & HoistTestFixtures,
    HoistWorkerOptions & HoistWorkerFixtures
>({
    hoistAuth: [null, {option: true, scope: 'worker'}],
    hoistKnownIssues: [[], {option: true}],
    hoistTrailingWaitMs: [TRAILING_WAIT_MS, {option: true}],

    hoistSession: [
        async ({hoistAuth, browser}, use, workerInfo) => {
            if (!hoistAuth) return use(null);
            const {baseURL} = workerInfo.project.use;
            if (!baseURL) throw new Error('hoistAuth needs `baseURL` set in the project config.');
            await use(await hoistAuth.createSessionAsync({baseURL, browser}));
        },
        {scope: 'worker', title: 'authenticate'}
    ],

    storageState: async ({hoistSession, storageState}, use) => {
        await use(hoistSession?.storageState ?? storageState);
    },

    context: async ({context, hoistSession}, use) => {
        for (const script of hoistSession?.initScripts ?? []) {
            await context.addInitScript(script);
        }
        await use(context);
    },

    hoistErrors: async ({hoistKnownIssues}, use, testInfo) => {
        const monitor = new ErrorMonitor(validateKnownIssues(hoistKnownIssues));
        await use(monitor);

        const leftover = await monitor.takeNewFailuresAsync();
        if (monitor.records.length) {
            const path = testInfo.outputPath(RECORDS_FILE);
            await writeFile(path, JSON.stringify(monitor.records, null, 2));
            await testInfo.attach(RECORDS_FILE, {path, contentType: 'application/json'});
        }
        await testInfo.attach(KNOWN_ISSUES_ATTACHMENT, {
            body: JSON.stringify(monitor.getKnownIssueUsage()),
            contentType: 'application/json'
        });
        // A test that already failed has its cause reported. Errors after its last check are
        // usually symptoms of the same failure, e.g. a 401 after a failed login, and stay in the
        // records file rather than adding noise.
        if (leftover.length && testInfo.status === 'passed') {
            const scope = monitor.devServerActivity
                ? 'Errors recorded after the last check, while the dev server rebuilt or ' +
                  'reloaded the page. They may come from that, not the app'
                : 'Errors recorded after the last check';
            throw new Error(formatFailures(leftover, scope));
        }
    },

    page: async ({page, hoistErrors, hoistTrailingWaitMs}, use, testInfo) => {
        hoistErrors.attach(page);
        await use(page);
        // Errors after the last check, e.g. a rejected promise from a timer, would otherwise be
        // lost when the page closes. Skipped for a test that already failed.
        if (testInfo.status === 'passed') {
            await hoistErrors.waitForTrailingErrorsAsync(page, hoistTrailingWaitMs);
        }
    },

    hoist: async ({page, hoistErrors}, use) => {
        await use(new HoistApp(page, hoistErrors));
    }
});

/** Options for the component matchers. */
export interface HoistMatcherOptions {
    /** Ms to poll before failing. Defaults to the expect timeout of the config. */
    timeout?: number;
}

/**
 * Playwright `expect`, extended for Hoist checks.
 *
 * `expect.soft(await hoistErrors.takeNewFailuresAsync()).toHaveNoErrors('route x [dark]')`
 * passes for an empty list, and otherwise fails with every record and its context.
 *
 * Component matchers take a helper, such as a {@link GridHelper} or {@link FormHelper}, and read
 * state from its model. They poll until the state matches or the timeout ends, like Playwright's
 * own web-first assertions, and support `.not`. On failure they print the expected and the last
 * received value.
 *
 * ```ts
 * await expect(grid).toHaveSortBy('company|asc');
 * await expect(form).toHaveFieldErrors('email', ['Email is required.']);
 * ```
 */
export const expect = baseExpect.extend({
    toHaveNoErrors(received: ErrorRecord[], scope: string) {
        const pass = received.length === 0;
        return {
            pass,
            name: 'toHaveNoErrors',
            message: () =>
                pass
                    ? `${scope}: expected errors, but none were recorded`
                    : formatFailures(received, scope)
        };
    },

    /** Passes for null. Otherwise fails with the received text as the message. */
    toHaveNoFailure(received: string | null, scope: string) {
        const pass = received == null;
        return {
            pass,
            name: 'toHaveNoFailure',
            message: () => (pass ? `${scope}: expected a failure` : `${scope}: ${received}`)
        };
    },

    /** Passes when the grid's store has this many records that pass its filter. */
    async toHaveRecordCount(grid: GridHelper, expected: number, opts?: HoistMatcherOptions) {
        return pollStateAsync(
            this,
            'toHaveRecordCount',
            gridSpec(grid, expected, s => s.recordCount),
            opts
        );
    },

    /** Passes when exactly these records are selected, in any order. */
    async toHaveSelectedIds(
        grid: GridHelper,
        expected: StoreRecordId[],
        opts?: HoistMatcherOptions
    ) {
        const spec = gridSpec(grid, sortIds(expected), s => sortIds(s.selectedIds));
        return pollStateAsync(this, 'toHaveSelectedIds', spec, opts);
    },

    /** Passes when the grid sorts by these sorters, in order, e.g. `'company|asc'`. */
    async toHaveSortBy(grid: GridHelper, expected: string | string[], opts?: HoistMatcherOptions) {
        const spec = gridSpec(grid, [expected].flat(), s => s.sortBy);
        return pollStateAsync(this, 'toHaveSortBy', spec, opts);
    },

    /** Passes when the grid groups by these column ids, in order. Pass `[]` for ungrouped. */
    async toHaveGroupBy(grid: GridHelper, expected: string | string[], opts?: HoistMatcherOptions) {
        const spec = gridSpec(grid, [expected].flat(), s => s.groupBy);
        return pollStateAsync(this, 'toHaveGroupBy', spec, opts);
    },

    /**
     * Passes when a field's value, as JSON, deep-equals `expected`. A field with no value has
     * `null`. Dates compare as strings, e.g. `'2026-01-31'`.
     */
    async toHaveFieldValue(
        form: FormHelper,
        field: string,
        expected: unknown,
        opts?: HoistMatcherOptions
    ) {
        const spec = formSpec(form, field, expected, s => s.values[field] ?? null);
        return pollStateAsync(this, 'toHaveFieldValue', spec, opts);
    },

    /**
     * Passes when a field shows exactly these error messages, in order. Pass `[]` for none. A field
     * shows nothing until it displays its validation.
     */
    async toHaveFieldErrors(
        form: FormHelper,
        field: string,
        expected: string[],
        opts?: HoistMatcherOptions
    ) {
        const spec = formSpec(form, field, expected, s => fieldState(s, field).errors);
        return pollStateAsync(this, 'toHaveFieldErrors', spec, opts);
    },

    /**
     * Passes when a field shows exactly these warning messages, in order. Pass `[]` for none. A
     * field with errors shows no warnings.
     */
    async toHaveFieldWarnings(
        form: FormHelper,
        field: string,
        expected: string[],
        opts?: HoistMatcherOptions
    ) {
        const spec = formSpec(form, field, expected, s => fieldState(s, field).warnings);
        return pollStateAsync(this, 'toHaveFieldWarnings', spec, opts);
    }
});

/** What a polling matcher reads, and how to describe it. */
interface PollSpec<S, T> {
    /** Page to wait in between reads. */
    page: Page;
    /** Line that names the subject in a failure, e.g. `Grid: 'positions-grid'`. */
    subject: string;
    getStateAsync: () => Promise<S>;
    read: (state: S) => T;
    expected: T;
}

function gridSpec<T>(grid: GridHelper, expected: T, read: (s: GridState) => T) {
    return {
        page: grid.page,
        subject: `Grid: '${grid.testId}'`,
        getStateAsync: () => grid.getStateAsync(),
        read,
        expected
    } satisfies PollSpec<GridState, T>;
}

function formSpec<T>(form: FormHelper, field: string, expected: T, read: (s: FormState) => T) {
    return {
        page: form.page,
        subject: `Form: '${form.testId}', field: '${field}'`,
        getStateAsync: () => form.getStateAsync(),
        read,
        expected
    } satisfies PollSpec<FormState, T>;
}

function fieldState(state: FormState, field: string) {
    const ret = state.fields[field];
    if (!ret) throw new Error(`The form has no field '${field}'.`);
    return ret;
}

/**
 * Poll a helper's state until `read` returns a value deep-equal to `expected`, or the timeout
 * ends. With `.not`, poll until it differs. A failure to read the state, e.g. no model for the
 * testId, fails the matcher either way, with that error.
 */
async function pollStateAsync<S, T>(
    ctx: ExpectMatcherState,
    name: string,
    spec: PollSpec<S, T>,
    opts: HoistMatcherOptions = {}
): Promise<MatcherReturnType> {
    const {isNot, utils} = ctx,
        {expected} = spec,
        timeout = opts.timeout ?? ctx.timeout,
        deadline = Date.now() + timeout;
    let received: T,
        error: string = null,
        matches = false;

    while (true) {
        try {
            received = spec.read(await spec.getStateAsync());
            error = null;
            matches = isDeepStrictEqual(received, expected);
        } catch (e) {
            error = String((e as Error)?.message ?? e).split('\n')[0];
        }
        if ((!error && matches !== isNot) || Date.now() >= deadline) break;
        await spec.page.waitForTimeout(MATCHER_POLL_MS);
    }

    return {
        pass: error ? isNot : matches,
        name,
        expected,
        actual: received,
        message: () =>
            [
                utils.matcherHint(name, undefined, undefined, {isNot}),
                '',
                spec.subject,
                `Expected: ${isNot ? 'not ' : ''}${utils.printExpected(expected)}`,
                error ? `Error: ${error}` : `Received: ${utils.printReceived(received)}`,
                `Polled for ${timeout}ms.`
            ].join('\n')
    };
}

/** Ids in a stable order, for comparisons that ignore order. */
function sortIds(ids: StoreRecordId[]): StoreRecordId[] {
    return [...ids].sort((a, b) => String(a).localeCompare(String(b)));
}
