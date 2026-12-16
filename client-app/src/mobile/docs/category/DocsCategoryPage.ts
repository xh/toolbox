import {div} from '@xh/hoist/cmp/layout';
import {creates, hoistCmp, XH} from '@xh/hoist/core';
import {Icon} from '@xh/hoist/icon';
import {panel} from '@xh/hoist/mobile/cmp/panel';
import {pluralize} from '@xh/hoist/utils/js';
import {docsBreadcrumb} from '../cmp/DocsBreadcrumb';
import {docsListRow} from '../cmp/DocsListRow';
import {DocsCategoryModel} from './DocsCategoryModel';

/**
 * Category document-list screen - the second push. Lists the docs in the chosen category; tapping
 * one opens the reader (back returns here). The breadcrumb leads back to the corpus and landing.
 */
export const docsCategoryPage = hoistCmp.factory({
    displayName: 'DocsCategoryPage',
    model: creates(DocsCategoryModel),

    render({model}) {
        const {source, category, docs} = model,
            title = category?.title ?? 'Documents';
        return panel({
            className: 'tb-docs-list',
            headerClassName: 'tb-docs-breadcrumb-header',
            title: docsBreadcrumb({
                crumbs: [
                    {text: 'Docs', onClick: () => XH.navigate('default.docs')},
                    {
                        text: XH.docService.getSourceLabel(source),
                        onClick: () => XH.navigate('default.docs.corpus', {source})
                    },
                    {text: title}
                ]
            }),
            scrollable: true,
            children: div({
                children: [
                    div({
                        className: 'tb-docs-list__header',
                        children: [
                            div({className: 'tb-docs-list__header-title', children: title}),
                            div({
                                className: 'tb-docs-list__header-sub',
                                children: pluralize('document', docs.length, true)
                            })
                        ]
                    }),
                    ...docs.map(doc =>
                        docsListRow({
                            key: `${doc.source}:${doc.id}`,
                            icon: Icon.fileText(),
                            title: doc.title,
                            subtitle: doc.description,
                            onClick: () => model.openDoc(doc)
                        })
                    )
                ]
            })
        });
    }
});
