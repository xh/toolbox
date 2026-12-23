import {div, filler, hbox, vbox} from '@xh/hoist/cmp/layout';
import {chip} from '@xh/hoist/cmp/chip';
import {relativeTimestamp} from '@xh/hoist/cmp/relativetimestamp';
import type {HoistProps} from '@xh/hoist/core';
import {hoistCmp, XH} from '@xh/hoist/core';
import {text} from '@xh/hoist/cmp/text';
import type {Commit} from '../../../core/svc/GitHubService';
import {REPO_COLORS} from '../../../core/GitHubRepoColors';
import './GitHubWidget.scss';

// Cap the in-card list so a single widget stays a reasonable height; the full history lives on GitHub.
const MAX_ROWS = 10;

/**
 * Mobile Recent Commits widget - a compact, tappable list of the latest commits across the Hoist
 * repos, read live from {@link GitHubService}.
 */
export const commitsWidget = hoistCmp.factory({
    displayName: 'CommitsWidget',
    render() {
        const commits = XH.gitHubService.allCommits;

        if (!commits.length) {
            return text({
                className: 'tb-github-widget__empty',
                muted: true,
                children: 'GitHub commit data unavailable.'
            });
        }

        return div({
            className: 'tb-github-widget',
            children: commits.slice(0, MAX_ROWS).map(it => commitRow({commit: it, key: it.id}))
        });
    }
});

const commitRow = hoistCmp.factory<HoistProps & {commit: Commit}>(({commit}) => {
    const {repo, messageHeadline, authorName, committedDate, url} = commit;
    return vbox({
        className: 'tb-github-widget__row tb-github-widget__row--commit',
        onClick: () => XH.openWindow(url, 'gitlink'),
        children: [
            // Line 1: repo chip badge on the left, author + recency pushed to the right.
            hbox({
                className: 'tb-github-widget__row-meta',
                children: [
                    chip({
                        color: REPO_COLORS[repo],
                        minimal: true,
                        size: 'compact',
                        children: repo
                    }),
                    filler(),
                    text({type: 'caption', truncate: true, children: `${authorName} ·`}),
                    relativeTimestamp({
                        className: 'xh-text--caption',
                        flex: 'none',
                        timestamp: committedDate,
                        short: false
                    })
                ]
            }),
            // Line 2: commit subject, full width and left-aligned across every row, clamped to two lines.
            text({lineClamp: 2, children: messageHeadline})
        ]
    });
});
