import type {
    FullConfig,
    FullResult,
    Reporter,
    Suite,
    TestCase,
    TestResult
} from '@playwright/test/reporter';
import {
    APP_ANNOTATION,
    DEV_SERVER_RECHECK_ANNOTATION,
    KNOWN_ISSUES_ATTACHMENT,
    SKIPPED_ROUTE_ANNOTATION
} from './Constants';

interface AppStats {
    tests: number;
    failed: number;
    firstStartMs: number;
    lastEndMs: number;
    totalMs: number;
    slowest: {title: string; ms: number};
}

/**
 * Prints a short end-of-run summary for Hoist suites, after the regular reporter output:
 *
 * - Per-app timing - wall-clock span from first test start to last test end, and summed test time.
 * - Routes the crawl skipped, with reasons.
 * - Checks the crawl repeated after dev-server activity, with the first error of the first try.
 * - Known-issue entries that applied to a visited route but never matched - likely stale. Entries
 *   flagged `intermittent` are only counted, as missing them on one run says nothing.
 *
 * Use alongside a terminal reporter such as `line` or `list`.
 */
export default class SummaryReporter implements Reporter {
    private startMs = 0;
    private workers = 0;
    private readonly apps = new Map<string, AppStats>();
    private readonly skippedRoutes = new Set<string>();
    private readonly rechecks = new Set<string>();
    private readonly applicable = new Set<string>();
    private readonly matched = new Set<string>();
    private readonly intermittent = new Set<string>();

    printsToStdio(): boolean {
        return false;
    }

    onBegin(config: FullConfig, _suite: Suite): void {
        this.startMs = Date.now();
        this.workers = config.workers;
    }

    onTestEnd(test: TestCase, result: TestResult): void {
        const annotations = [...test.annotations, ...(result.annotations ?? [])],
            app = annotations.find(it => it.type === APP_ANNOTATION)?.description ?? '(other)',
            startMs = result.startTime.getTime(),
            endMs = startMs + result.duration;

        const stats = this.apps.get(app) ?? {
            tests: 0,
            failed: 0,
            firstStartMs: startMs,
            lastEndMs: endMs,
            totalMs: 0,
            slowest: {title: '', ms: 0}
        };
        stats.tests++;
        // Count against the expected status, so a `test.fail()` test that fails counts as passed.
        if (result.status !== 'skipped' && result.status !== test.expectedStatus) stats.failed++;
        stats.firstStartMs = Math.min(stats.firstStartMs, startMs);
        stats.lastEndMs = Math.max(stats.lastEndMs, endMs);
        stats.totalMs += result.duration;
        if (result.duration > stats.slowest.ms) {
            stats.slowest = {title: test.title, ms: result.duration};
        }
        this.apps.set(app, stats);

        annotations
            .filter(it => it.type === SKIPPED_ROUTE_ANNOTATION)
            .forEach(it => this.skippedRoutes.add(it.description));
        annotations
            .filter(it => it.type === DEV_SERVER_RECHECK_ANNOTATION)
            .forEach(it => this.rechecks.add(it.description));

        const usage = result.attachments.find(it => it.name === KNOWN_ISSUES_ATTACHMENT);
        if (usage?.body) {
            try {
                const {applicable, matched, intermittent} = JSON.parse(usage.body.toString());
                applicable.forEach((it: string) => this.applicable.add(it));
                matched.forEach((it: string) => this.matched.add(it));
                intermittent.forEach((it: string) => this.intermittent.add(it));
            } catch {
                // A malformed attachment only costs the stale-entry report.
            }
        }
    }

    onEnd(result: FullResult): void {
        if (!this.apps.size) return;
        const lines = [
            '',
            `Hoist summary: ${result.status}, wall clock ${secs(Date.now() - this.startMs)}, ` +
                `${this.workers} worker(s)`
        ];

        lines.push(
            `  ${'app'.padEnd(12)} ${'tests'.padStart(5)} ${'failed'.padStart(6)} ` +
                `${'span'.padStart(7)} ${'sum'.padStart(7)}  slowest test`
        );
        [...this.apps.entries()]
            .sort(([a], [b]) => a.localeCompare(b))
            .forEach(([app, s]) =>
                lines.push(
                    `  ${app.padEnd(12)} ${String(s.tests).padStart(5)} ` +
                        `${String(s.failed).padStart(6)} ` +
                        `${secs(s.lastEndMs - s.firstStartMs).padStart(7)} ` +
                        `${secs(s.totalMs).padStart(7)}  ${s.slowest.title} ` +
                        `(${secs(s.slowest.ms)})`
                )
            );

        if (this.skippedRoutes.size) {
            lines.push(`Routes not crawled (${this.skippedRoutes.size}):`);
            [...this.skippedRoutes].sort().forEach(it => lines.push(`  - ${it}`));
        }

        if (this.rechecks.size) {
            lines.push(
                `Checks repeated after dev-server activity in the page (${this.rechecks.size}). ` +
                    `Errors of a repeated attempt are in the test's records file:`
            );
            [...this.rechecks].sort().forEach(it => lines.push(`  - ${it}`));
        }

        const unmatched = [...this.applicable].filter(it => !this.matched.has(it)),
            stale = unmatched.filter(it => !this.intermittent.has(it)),
            quiet = unmatched.filter(it => this.intermittent.has(it));
        if (stale.length) {
            lines.push(
                `Known issues that never matched on a route this run visited (${stale.length}) - ` +
                    `remove them if fixed:`
            );
            stale.forEach(it => lines.push(`  - ${it}`));
        }
        if (quiet.length) {
            lines.push(
                `Intermittent known issues not seen this run (${quiet.length}) - expected, no ` +
                    `action needed.`
            );
        }

        console.log(lines.join('\n'));
    }
}

function secs(ms: number): string {
    return `${(ms / 1000).toFixed(1)}s`;
}
