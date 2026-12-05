import type {ErrorRecord, KnownIssue, RecordContext} from './Types';

/**
 * Check a known-issue list and throw on a malformed entry.
 *
 * Runs before any test uses the list, so a bad entry fails loudly rather than allowing too much.
 */
export function validateKnownIssues(issues: KnownIssue[]): KnownIssue[] {
    const seen = new Set<string>();
    issues.forEach((it, idx) => {
        const label = `Known issue #${idx + 1}`;
        if (!it.reason?.trim()) throw new Error(`${label} has no reason. Every entry needs one.`);
        if (it.text == null && it.url == null) {
            throw new Error(
                `${label} ('${it.reason}') has no 'text' or 'url' matcher. Entries must match ` +
                    `specific errors.`
            );
        }
        (['text', 'url', 'route'] as const).forEach(key => {
            const matcher = it[key];
            if (matcher != null && matchValue(matcher, '', false)) {
                throw new Error(
                    `${label} ('${it.reason}') has a '${key}' matcher that matches an empty ` +
                        `string, so it matches everything. Use a specific matcher.`
                );
            }
        });
        if (seen.has(it.reason)) {
            throw new Error(`${label} repeats the reason '${it.reason}'. Reasons must be unique.`);
        }
        seen.add(it.reason);
    });
    return issues;
}

/** Return the first entry that allows the record, or null. */
export function findKnownIssue(issues: KnownIssue[], rec: ErrorRecord): KnownIssue | null {
    return issues.find(it => matchesRecord(it, rec)) ?? null;
}

/**
 * True when the entry could apply to a context the run visited.
 *
 * Used to report stale entries: an entry that applied to a visited route, but never matched, is
 * likely out of date.
 */
export function appliesToContext(issue: KnownIssue, ctx: RecordContext): boolean {
    if (issue.app && ![issue.app].flat().includes(ctx.app)) return false;
    if (issue.route && !(ctx.route && matchValue(issue.route, ctx.route, true))) return false;
    return true;
}

//------------------
// Implementation
//------------------
function matchesRecord(issue: KnownIssue, rec: ErrorRecord): boolean {
    if (issue.type) {
        const types = Array.isArray(issue.type) ? issue.type : [issue.type];
        if (!(types as string[]).includes(rec.type)) return false;
    }
    if (issue.theme && issue.theme !== rec.theme) return false;
    if (!appliesToContext(issue, rec)) return false;
    if (issue.text != null && !matchValue(issue.text, rec.text, false)) return false;
    if (issue.url != null && !(rec.url && matchValue(issue.url, rec.url, false))) return false;
    return true;
}

function matchValue(matcher: string | RegExp, value: string, exact: boolean): boolean {
    if (matcher instanceof RegExp) {
        matcher.lastIndex = 0; // A global or sticky RegExp keeps state between calls.
        return matcher.test(value);
    }
    return exact ? matcher === value : value.includes(matcher);
}
