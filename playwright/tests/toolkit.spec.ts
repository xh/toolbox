import type {TestInfo} from '@playwright/test';
import {PasswordLogin} from '../hoist/AuthStrategy';
import {DEV_SERVER_RECHECK_ANNOTATION} from '../hoist/Constants';
import {findKnownIssue, validateKnownIssues} from '../hoist/KnownIssues';
import {defineSmokeCrawl} from '../hoist/SmokeCrawl';
import {expect, test} from '../hoist/test';
import {TRAILING_WAIT_MS} from '../hoist/Timeouts';
import type {ErrorRecord, KnownIssue} from '../hoist/Types';

/**
 * Self-tests for the toolkit in `hoist/`. They inject problems into a page and check that the
 * monitor records them, so a broken detection path cannot pass the smoke crawl silently.
 */
test.describe('toolkit', {tag: '@toolkit'}, () => {
    test('config-level options reach the worker', async ({hoistAuth, hoistKnownIssues}) => {
        // Set in playwright.config.ts `use`. Each worker loads the config itself, so class
        // instances and RegExps arrive intact.
        expect(hoistAuth).toBeInstanceOf(PasswordLogin);
        expect(hoistKnownIssues.length).toBeGreaterThan(0);
        expect(hoistKnownIssues.some(it => it.text instanceof RegExp)).toBe(true);
    });

    test('known-issue validation rejects bad entries', () => {
        const ok: KnownIssue = {reason: 'ok', text: 'boom'};
        expect(() => validateKnownIssues([ok])).not.toThrow();
        expect(() => validateKnownIssues([{reason: '', text: 'boom'}])).toThrow(/no reason/);
        expect(() => validateKnownIssues([{reason: 'no matcher'}])).toThrow(/no 'text' or 'url'/);
        expect(() => validateKnownIssues([ok, {reason: 'ok', url: 'x'}])).toThrow(/repeats/);
        for (const text of ['', /.*/, /x?/, /^/, /|foo/]) {
            expect(() => validateKnownIssues([{reason: 'all', text}])).toThrow(/empty string/);
        }
        expect(() => validateKnownIssues([{reason: 'all', text: 'x', url: /.*/}])).toThrow(
            /'url' matcher/
        );
    });

    test('known-issue matching respects scope', () => {
        const issue: KnownIssue = {
                reason: 'scoped',
                type: 'console-error',
                app: 'app',
                route: 'default.home',
                theme: 'dark',
                text: /boom/
            },
            rec: ErrorRecord = {
                type: 'console-error',
                text: 'a boom here',
                app: 'app',
                route: 'default.home',
                theme: 'dark',
                atMs: 0
            };
        expect(findKnownIssue([issue], rec)).toBe(issue);
        expect(findKnownIssue([issue], {...rec, type: 'page-error'})).toBeNull();
        expect(findKnownIssue([issue], {...rec, app: 'admin'})).toBeNull();
        expect(findKnownIssue([issue], {...rec, route: 'default.other'})).toBeNull();
        expect(findKnownIssue([issue], {...rec, theme: 'light'})).toBeNull();
        expect(findKnownIssue([issue], {...rec, text: 'all quiet'})).toBeNull();
    });

    test('each detection path records its error', async ({hoist, hoistErrors, page}) => {
        hoistErrors.setContext({app: 'fileManager', theme: 'light'});
        await hoist.openAsync('fileManager');
        await hoist.settleAsync();
        await hoistErrors.takeNewFailuresAsync();

        await page.evaluate(() => {
            console.error('selfcheck plain');
            console.error('%o', new Error('selfcheck formatted'));
            console.assert(false, 'selfcheck assert');
            setTimeout(() => {
                throw new Error('selfcheck uncaught');
            });
            void Promise.reject(new Error('selfcheck rejection'));
            void fetch('/api/selfcheckMissingEndpoint');
            const el = document.createElement('div');
            el.className = 'xh-error-message';
            el.innerText = 'selfcheck rendered';
            document.body.appendChild(el);
            window.XH.handleException(new Error('selfcheck dialog'));
        });
        await hoist.settleAsync();
        await hoist.recordRenderedErrorsAsync();

        const recs = await hoistErrors.takeNewFailuresAsync(),
            has = (type: string, text: string) =>
                recs.some(it => it.type === type && it.text.includes(text));
        expect(has('console-error', 'selfcheck plain')).toBe(true);
        expect(has('console-error', 'Error: selfcheck formatted')).toBe(true);
        expect(recs.some(it => it.text.startsWith('%o'))).toBe(false);
        expect(has('console-error', 'selfcheck assert')).toBe(true);
        expect(has('page-error', 'selfcheck uncaught')).toBe(true);
        expect(has('page-error', 'selfcheck rejection')).toBe(true);
        expect(has('http-error', 'HTTP 404 GET')).toBe(true);
        expect(has('error-message', 'selfcheck rendered')).toBe(true);
        expect(has('exception-dialog', 'selfcheck dialog')).toBe(true);
        expect(recs.every(it => it.app === 'fileManager' && it.theme === 'light')).toBe(true);
    });

    test.describe('with a test-level known issue', () => {
        test.use({
            hoistKnownIssues: [
                {reason: 'selfcheck allowed', type: 'console-error', text: 'selfcheck allowed'}
            ]
        });

        test('allows a matching record and fails others', async ({hoistErrors, page}) => {
            await page.setContent('<p>selfcheck</p>');
            await page.evaluate(() => {
                console.error('selfcheck allowed');
                console.error('selfcheck not allowed');
            });
            const recs = await hoistErrors.takeNewFailuresAsync();
            expect(recs.map(it => it.text)).toEqual(['selfcheck not allowed']);
            expect(hoistErrors.records[0].allowedBy).toBe('selfcheck allowed');
        });
    });

    test('trailing wait catches a rejection 1.5s after the last check', async ({
        hoistErrors,
        page
    }) => {
        await page.setContent('<p>selfcheck</p>');
        await page.evaluate(() =>
            setTimeout(() => void Promise.reject(new Error('selfcheck late')), 1_500)
        );
        await hoistErrors.waitForTrailingErrorsAsync(page, TRAILING_WAIT_MS);
        const recs = await hoistErrors.takeNewFailuresAsync();
        expect(recs.map(it => it.text)).toEqual(['Error: selfcheck late']);
    });

    test('teardown fails a test on an error after its last check', async ({page}) => {
        // Passes only if the fixture teardown catches the late rejection and fails the test.
        test.fail();
        await page.setContent('<p>selfcheck</p>');
        await page.evaluate(() =>
            setTimeout(() => void Promise.reject(new Error('selfcheck late teardown')), 1_500)
        );
    });
});

//------------------
// Dev-server activity
//------------------
test.describe('toolkit dev-server activity', {tag: '@toolkit'}, () => {
    test('is counted, and a toolkit load resets the count', async ({hoist, hoistErrors, page}) => {
        // A real dev server can add its own hot updates while this runs, so counts are compared
        // with the dev-server records rather than with fixed numbers.
        const devRecords = (from = 0) =>
            hoistErrors.records.slice(from).filter(it => it.type === 'dev-server');

        hoistErrors.setContext({app: 'fileManager', theme: 'light'});
        await hoist.openAsync('fileManager');
        await hoist.settleAsync();
        expect(hoistErrors.devServerActivity).toBe(devRecords().length);

        // A hot-update request, as a dev server's client makes it, then a reload that no test
        // action asked for.
        const before = hoistErrors.devServerActivity;
        await page.evaluate(() => fetch('/selfcheck.0.hot-update.json').catch(() => {}));
        await page.reload();
        await hoist.waitForRunningAsync();
        expect(hoistErrors.devServerActivity).toBeGreaterThanOrEqual(before + 2);
        const texts = devRecords().map(it => it.text);
        expect(texts.some(it => /^Dev-server hot update: GET .*selfcheck\.0/.test(it))).toBe(true);
        expect(texts.some(it => it.startsWith('Page loaded a new document with no test'))).toBe(
            true
        );

        // The 404 of the hot update is a failure like any other. The crawl decides to repeat.
        const failures = await hoistErrors.takeNewFailuresAsync();
        expect(failures.some(it => it.url?.includes('selfcheck.0.hot-update.json'))).toBe(true);

        const mark = hoistErrors.records.length;
        await hoist.openAsync('fileManager');
        await hoist.settleAsync();
        expect(hoistErrors.devServerActivity).toBe(devRecords(mark).length);
        await hoist.waitForDevServerIdleAsync();
        await hoistErrors.takeNewFailuresAsync();
    });
});

/** Init script: on its first load in a tab, the page acts as if the dev server rebuilt. */
function failOnceWithRebuild() {
    if (window !== window.top || sessionStorage.getItem('selfcheckRebuild')) return;
    sessionStorage.setItem('selfcheckRebuild', 'true');
    void fetch('/selfcheck.1.hot-update.json');
    console.error('selfcheck error during a rebuild');
}

/** Init script: on every load, the page acts as if the dev server rebuilt. */
function failAlwaysWithRebuild() {
    if (window !== window.top) return;
    void fetch('/selfcheck.2.hot-update.json');
    console.error('selfcheck error on every load');
}

/** Take this test's recheck notes off the run summary, where they would read as real ones. */
function takeRecheckNotes(testInfo: TestInfo): string[] {
    const {annotations} = testInfo,
        notes = annotations.filter(it => it.type === DEV_SERVER_RECHECK_ANNOTATION);
    notes.forEach(it => annotations.splice(annotations.indexOf(it), 1));
    return notes.map(it => it.description);
}

defineSmokeCrawl(
    {
        app: 'fileManager',
        title: 'toolkit crawl repeats a check after a rebuild',
        tags: ['@toolkit']
    },
    {
        expect,
        test: test.extend<{selfcheck: void}>({
            selfcheck: [
                async ({page, hoistErrors}, use, testInfo) => {
                    await page.addInitScript(failOnceWithRebuild);
                    await use();
                    // The first load failed during dev-server activity. The crawl loaded the app
                    // again and passed, and kept the first errors as discarded records.
                    expect(takeRecheckNotes(testInfo)).toEqual([
                        expect.stringMatching(
                            /: load \/fileManager - passed on attempt 2\. First attempt: /
                        )
                    ]);
                    const discarded = hoistErrors.records.filter(it => it.discarded);
                    expect(discarded.map(it => it.text)).toContain(
                        'selfcheck error during a rebuild'
                    );
                },
                {auto: true}
            ]
        })
    }
);

defineSmokeCrawl(
    {app: 'fileManager', title: 'toolkit crawl reports an error that persists', tags: ['@toolkit']},
    {
        expect,
        test: test.extend<{selfcheck: void}>({
            selfcheck: [
                async ({page}, use, testInfo) => {
                    await page.addInitScript(failAlwaysWithRebuild);
                    await use();
                    // Each attempt failed during dev-server activity, so the crawl reports the
                    // error after its last attempt and names the dev server. Only then is the
                    // failure expected - any other outcome fails this test.
                    takeRecheckNotes(testInfo);
                    const reported = testInfo.errors.some(
                        it =>
                            it.message?.includes('selfcheck error on every load') &&
                            it.message.includes('the dev server rebuilt or reloaded the page')
                    );
                    if (reported) testInfo.fail();
                },
                {auto: true}
            ]
        })
    }
);
