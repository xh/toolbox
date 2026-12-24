import {badge} from '@xh/hoist/cmp/badge';
import {div, filler, hbox, span} from '@xh/hoist/cmp/layout';
import {heading, text} from '@xh/hoist/cmp/text';
import type {HoistProps} from '@xh/hoist/core';
import {creates, hoistCmp, XH} from '@xh/hoist/core';
import {Icon} from '@xh/hoist/icon';
import {textInput} from '@xh/hoist/cmp/input';
import {panel} from '@xh/hoist/mobile/cmp/panel';
import {toolbar} from '@xh/hoist/mobile/cmp/toolbar';
import type {ReactNode} from 'react';
import {useLayoutEffect, useRef} from 'react';
import type {DocSearchResult} from '../../../core/svc/DocService';
import {SEARCH_UNAVAILABLE_MSG} from '../../../core/docs/DocsUnavailable';
import {docsBreadcrumb} from '../cmp/DocsBreadcrumb';
import {docsUnavailable} from '../cmp/DocsUnavailable';
import {DocsSearchModel} from './DocsSearchModel';
import './DocsSearchPage.scss';

/**
 * Dedicated docs search screen. The empty state lists recent searches; as the user types, live
 * results replace them - spanning both corpuses and grouped under their library. Each hit shows the
 * matched term highlighted, a category > doc breadcrumb, and the matched content line; tapping opens
 * the reader. The breadcrumb leads back to the landing.
 */
export const docsSearchPage = hoistCmp.factory({
    displayName: 'DocsSearchPage',
    model: creates(DocsSearchModel),

    render({model}) {
        // Opened from the landing page's search box, so the input arrives ready to type. A layout
        // effect focuses it in the same commit as the tap, so iOS still raises the keyboard, and
        // preventScroll stops iOS scrolling it into view while the page is still sliding in.
        const inputRef = useRef<HTMLInputElement>(null);
        useLayoutEffect(() => inputRef.current?.focus({preventScroll: true}), []);

        return panel({
            className: 'tb-docs-search',
            headerClassName: 'tb-docs-breadcrumb-header',
            title: docsBreadcrumb({
                crumbs: [
                    {text: 'Docs', onClick: () => XH.navigate('default.docs')},
                    {text: 'Search'}
                ]
            }),
            tbar: toolbar({
                className: 'tb-docs-search__bar',
                children: textInput({
                    className: 'tb-docs-search__input',
                    bind: 'query',
                    commitOnChange: true,
                    enableClear: true,
                    leftIcon: Icon.search(),
                    placeholder: 'Search the docs',
                    inputRef,
                    inputMode: 'search',
                    autoCapitalize: 'none'
                })
            }),
            scrollable: true,
            children: XH.docService.unavailable
                ? docsUnavailable()
                : model.hasQuery
                  ? results()
                  : recents()
        });
    }
});

//------------------------
// Empty state - recent searches
//------------------------
const recents = hoistCmp.factory<DocsSearchModel>({
    render({model}) {
        const {recentSearches} = model;
        if (!recentSearches.length) {
            return div({
                className: 'tb-docs-search__empty',
                children: [Icon.search({size: '2x'}), span('Search across both libraries.')]
            });
        }
        return div({
            className: 'tb-docs-search__recents',
            children: [
                heading({
                    className: 'tb-docs-search__group-header',
                    caps: true,
                    muted: true,
                    children: 'Recent searches'
                }),
                ...recentSearches.map(term =>
                    hbox({
                        key: term,
                        className: 'tb-docs-search__recent-row',
                        onClick: () => model.runRecent(term),
                        children: [
                            Icon.clock({className: 'tb-docs-search__recent-icon'}),
                            text({truncate: true, children: term}),
                            filler(),
                            div({
                                className: 'tb-docs-search__recent-remove',
                                onClick: e => {
                                    e.stopPropagation();
                                    model.removeRecent(term);
                                },
                                children: Icon.x()
                            })
                        ]
                    })
                )
            ]
        });
    }
});

//------------------------
// Results - grouped by library
//------------------------
const results = hoistCmp.factory<DocsSearchModel>({
    render({model}) {
        const {groupedResults} = model;
        if (model.failed) {
            return div({
                className: 'tb-docs-search__empty',
                children: [Icon.warning({size: '2x'}), span(SEARCH_UNAVAILABLE_MSG)]
            });
        }
        if (!groupedResults.length) {
            return div({
                className: 'tb-docs-search__empty',
                children: [Icon.search({size: '2x'}), span('No matching docs.')]
            });
        }
        return div({
            className: 'tb-docs-search__results',
            children: groupedResults.map(g =>
                div({
                    key: g.source,
                    className: 'tb-docs-search__group',
                    children: [
                        heading({
                            className: 'tb-docs-search__group-header',
                            caps: true,
                            muted: true,
                            children: [span(g.label), badge({children: g.results.length})]
                        }),
                        ...g.results.map(r =>
                            resultRow({key: `${r.entry.source}:${r.entry.id}`, result: r})
                        )
                    ]
                })
            )
        });
    }
});

interface ResultRowProps extends HoistProps<DocsSearchModel> {
    result: DocSearchResult;
}

const resultRow = hoistCmp.factory<ResultRowProps>({
    render({model, result}) {
        const {entry, section, snippet, matchedTerms = []} = result,
            categoryTitle =
                XH.docService.getCategories(entry.source).find(c => c.id === entry.category)
                    ?.title ?? entry.category;

        return div({
            className: 'tb-docs-search__hit',
            onClick: () => model.selectResult(entry, section),
            children: [
                heading({
                    level: 5,
                    children: highlight(entry.title, matchedTerms)
                }),
                hbox({
                    className: 'tb-docs-search__hit-crumb',
                    children: [
                        text({type: 'caption', flex: 'none', children: categoryTitle}),
                        Icon.chevronRight({className: 'tb-docs-search__hit-crumb-sep'}),
                        text({type: 'caption', truncate: true, children: entry.title})
                    ]
                }),
                snippet
                    ? text({
                          type: 'description',
                          className: 'tb-docs-search__hit-snippet',
                          children: highlight(snippet, matchedTerms)
                      })
                    : null
            ]
        });
    }
});

/**
 * Split `text` on any of the given terms (case-insensitive) and wrap the matches in a highlight
 * span. `String.split` with a single capturing group yields match fragments at the odd indices.
 */
function highlight(text: string, terms: string[]): ReactNode[] {
    const escaped = terms.map(t => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).filter(Boolean);
    if (!escaped.length) return [text];

    const re = new RegExp(`(${escaped.join('|')})`, 'ig');
    return text
        .split(re)
        .map((part, i) =>
            i % 2 === 1 ? span({key: i, className: 'tb-docs-search__hl', children: part}) : part
        );
}
