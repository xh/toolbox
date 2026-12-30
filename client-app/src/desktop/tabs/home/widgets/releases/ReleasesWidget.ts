import {chip} from '@xh/hoist/cmp/chip';
import {markdown} from '@xh/hoist/cmp/markdown';
import {a, div, filler, hbox, placeholder} from '@xh/hoist/cmp/layout';
import {relativeTimestamp} from '@xh/hoist/cmp/relativetimestamp';
import {text} from '@xh/hoist/cmp/text';
import {tooltip} from '@xh/hoist/cmp/tooltip';
import type {HoistProps} from '@xh/hoist/core';
import {creates, hoistCmp, XH} from '@xh/hoist/core';
import {panel} from '@xh/hoist/desktop/cmp/panel';
import {toolbar} from '@xh/hoist/desktop/cmp/toolbar';
import {Icon} from '@xh/hoist/icon';
import {REPO_COLORS} from '../../../../../core/GitHubRepoColors';
import type {Release} from '../../../../../core/svc/GitHubService';
import {repoFilterPicker} from '../RepoFilterPicker';
import './ReleasesWidget.scss';
import {ReleasesWidgetModel} from './ReleasesWidgetModel';
import {githubIcon} from '../../../../../core/Icons';

export const releasesWidget = hoistCmp.factory({
    displayName: 'ReleasesWidget',
    model: creates(ReleasesWidgetModel),
    render({model}) {
        const {allReleases, releases} = model;

        if (!allReleases.length) {
            return panel({
                className: 'tb-releases',
                children: placeholder(
                    githubIcon(),
                    'GitHub release data unavailable.',
                    'Check the gitHubAccessToken config if running locally.'
                )
            });
        }

        return panel({
            className: 'tb-releases',
            scrollable: true,
            // Make the panel's own (scrolling) content box the flex column for our cards,
            // avoiding an extra wrapper layer.
            contentBoxProps: {display: 'flex', className: 'tb-releases__list'},
            children: releases.length
                ? releases.map(it => releaseCard({release: it, key: it.id}))
                : placeholder(Icon.tag(), 'No releases for the selected repos.'),
            bbar: toolbar({
                compact: true,
                children: [repoFilterPicker(), filler()]
            })
        });
    }
});

interface ReleaseCardProps {
    release: Release;
}

const releaseCard = hoistCmp.factory<HoistProps & ReleaseCardProps>(({release}) => {
    const {repo, tagName, publishedAt, description, url} = release;

    // GitHub's auto-generated release bodies all lead with the same "What's Changed" heading -
    // pure noise when every card would repeat it, so strip before rendering.
    const notes = description?.replace(/^#{1,6}\s*What's Changed\s*/i, '').trim();

    const header = hbox({
        className: 'tb-releases__card-header',
        children: [
            chip({color: REPO_COLORS[repo], minimal: true, children: repo}),
            text({type: 'code', children: tagName}),
            filler(),
            relativeTimestamp({
                className: 'xh-text--caption',
                flex: 'none',
                timestamp: publishedAt
            })
        ]
    });

    // The card clips its notes, so a tooltip shows them in full. Users can move onto it to scroll
    // or follow its links.
    return tooltip({
        targetTagName: 'div',
        position: 'right',
        popoverClassName: 'tb-releases__tip-popover',
        disabled: !notes,
        content: [header, releaseNotes(notes)],
        children: div({
            className: 'tb-releases__card',
            onClick: () => XH.openWindow(url, 'gitlink'),
            children: [
                header,
                notes
                    ? div({
                          className: 'tb-releases__card-body xh-text--description',
                          children: releaseNotes(notes)
                      })
                    : null
            ]
        })
    });
});

/** Release notes, with links that open in a new tab, not in place of Toolbox. */
function releaseNotes(notes: string) {
    return markdown({
        content: notes,
        reactMarkdownOptions: {
            components: {
                a: ({node, ...props}) =>
                    a({
                        ...props,
                        target: '_blank',
                        rel: 'noopener noreferrer',
                        // Keep a link click from also opening the card's release page.
                        onClick: e => e.stopPropagation()
                    })
            }
        }
    });
}
