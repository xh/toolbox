import {test} from '@playwright/test';
import path from 'node:path';
import {RECORDS_FILE} from './Constants';
import type {ErrorRecord} from './Types';

/** Lines of a record's text shown in a failure message. The full text is in the records file. */
const MAX_TEXT_LINES = 3;

/**
 * Format failing records as a self-contained failure message.
 *
 * Written for a reader with only terminal output: each record states its type, text, URL and the
 * route and theme it was seen on, plus how to accept it if it is a known issue.
 */
export function formatFailures(records: ErrorRecord[], scope: string): string {
    const lines = [`${scope}: ${records.length} unexpected error(s)`];
    let late = false;
    records.forEach((rec, idx) => {
        const [first, ...more] = meaningfulLines(rec.text);
        lines.push(`  ${idx + 1}. [${rec.type}] ${first}${rec.source ? `  @ ${rec.source}` : ''}`);
        more.forEach(it => lines.push(`     ${it}`));
        if (rec.url && !rec.text.includes(rec.url)) lines.push(`     url: ${rec.url}`);
        lines.push(`     seen on: ${describeContext(rec)}`);
        if (rec.previousRoute && isPossiblyLate(rec)) {
            lines.push(`     may have started on: route=${rec.previousRoute}`);
            late = true;
        }
        if (rec.detail) lines.push(`     detail: ${oneLine(rec.detail)}`);
    });
    if (late) {
        lines.push(
            '  Console and page errors that arrive after a route settles are reported on the ' +
                'next route checked.'
        );
    }
    const file = recordsPath();
    if (file) lines.push(`  All records, with full text: ${file}`);
    lines.push(
        '  If an error is accepted, add a known-issue entry with a reason, scoped to its app and ' +
            'route.'
    );
    return lines.join('\n');
}

export function describeContext(rec: Pick<ErrorRecord, 'app' | 'route' | 'theme'>): string {
    return [
        `app=${rec.app ?? '?'}`,
        `route=${rec.route ?? '(app load)'}`,
        `theme=${rec.theme ?? '?'}`
    ].join(' ');
}

//------------------
// Implementation
//------------------
/** Console and page errors can be raised by timers or promises from an earlier route. */
function isPossiblyLate(rec: ErrorRecord): boolean {
    return rec.type === 'console-error' || rec.type === 'page-error';
}

/** The first lines of a text, without blank lines and stack frames. */
function meaningfulLines(text: string): string[] {
    const ret = text
        .split('\n')
        .map(it => it.trimEnd())
        .filter(it => it.trim() && !/^\s*at\s/.test(it))
        .slice(0, MAX_TEXT_LINES)
        .map(it => (it.length > 300 ? it.slice(0, 300) + '...' : it));
    return ret.length ? ret : [text];
}

/** Path of the current test's records file, relative to the working directory. */
function recordsPath(): string | null {
    try {
        return path.relative(process.cwd(), test.info().outputPath(RECORDS_FILE));
    } catch {
        return null; // Not inside a test.
    }
}

function oneLine(s: string): string {
    const flat = s.replace(/\s+/g, ' ').trim();
    return flat.length > 300 ? flat.slice(0, 300) + '...' : flat;
}
