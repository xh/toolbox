import {clipboardMenuItem} from '@xh/hoist/cmp/clipboard';
import {filler, hbox} from '@xh/hoist/cmp/layout';
import {heading, text} from '@xh/hoist/cmp/text';
import {creates, hoistCmp, type MenuItemLike} from '@xh/hoist/core';
import {button, menuButton} from '@xh/hoist/cmp/button';
import {panel} from '@xh/hoist/mobile/cmp/panel';
import {toolbar} from '@xh/hoist/mobile/cmp/toolbar';
import {Icon} from '@xh/hoist/icon';
import {docContent} from '../../core/docs/DocContent';
import {docsBreadcrumb} from './cmp/DocsBreadcrumb';
import {DocsPageModel} from './DocsPageModel';
import './DocsPage.scss';

/**
 * Mobile Navigator page for the in-app documentation reader. Renders a single doc via the shared
 * `docContent` body component. Two stacked header rows sit below the app bar: the breadcrumb on top,
 * which leads back up the hierarchy, then the doc title sharing a bar with the "On this page"
 * section-jump menu. A footer pager steps through the current category.
 */
export const docsPage = hoistCmp.factory({
    displayName: 'DocsPage',
    model: creates(DocsPageModel),

    render({model}) {
        return panel({
            className: 'tb-docs-page',
            headerClassName: 'tb-docs-breadcrumb-header',
            title: docsBreadcrumb({crumbs: model.crumbs}),
            mask: 'onLoad',
            tbar: titleBar(),
            children: docContent({model}),
            bbar: pagerBar()
        });
    }
});

/** Footer pager - steps prev/next through the active doc's category siblings. */
const pagerBar = hoistCmp.factory<DocsPageModel>({
    render({model}) {
        const {prevDoc, nextDoc} = model;
        if (!prevDoc && !nextDoc) return null;
        return toolbar({
            className: 'tb-docs-page__pager',
            children: [
                button({
                    className: 'tb-docs-page__pager-btn',
                    minimal: true,
                    omit: !prevDoc,
                    onClick: () => model.navigatePrev(),
                    text: hbox({
                        className: 'tb-docs-page__pager-label',
                        children: [
                            Icon.chevronLeft(),
                            text({truncate: true, children: prevDoc?.title})
                        ]
                    })
                }),
                filler(),
                button({
                    className: 'tb-docs-page__pager-btn tb-docs-page__pager-btn--next',
                    minimal: true,
                    omit: !nextDoc,
                    onClick: () => model.navigateNext(),
                    text: hbox({
                        className: 'tb-docs-page__pager-label',
                        children: [
                            text({truncate: true, children: nextDoc?.title}),
                            Icon.chevronRight()
                        ]
                    })
                })
            ]
        });
    }
});

/** Lower header line: the doc title sharing the bar with the "On this page" section-jump menu. */
const titleBar = hoistCmp.factory<DocsPageModel>({
    render({model}) {
        const {activeDoc, sections} = model;
        return toolbar({
            className: 'tb-docs-page__title-bar',
            children: [
                heading({
                    level: 4,
                    className: 'tb-docs-page__title-text',
                    truncate: true,
                    children: activeDoc?.title ?? 'Docs'
                }),
                filler(),
                onThisPageButton({omit: !sections.length})
            ]
        });
    }
});

/**
 * "On this page" button that opens a mobile menu listing the doc's H2 sections. Selecting a section
 * scrolls the rendered body to the matching heading and updates the active-section tracker.
 */
const onThisPageButton = hoistCmp.factory<DocsPageModel>({
    render({model}) {
        const {sections, activeSection} = model,
            menuItems: MenuItemLike[] = [
                {heading: 'Jump to Section'},
                ...sections.map(sec => ({
                    text: sec.title,
                    active: sec.id === activeSection,
                    actionFn: () => model.scrollToSection(sec.id)
                })),
                '-',
                clipboardMenuItem({
                    text: 'Copy Link',
                    getCopyText: () => window.location.href,
                    successMessage: true
                })
            ];

        return menuButton({
            icon: Icon.list(),
            text: 'On this page',
            minimal: true,
            menuItems,
            menuPosition: 'bottom-right'
        });
    }
});
