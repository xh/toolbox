import {div} from '@xh/hoist/cmp/layout';
import {creates, hoistCmp, XH} from '@xh/hoist/core';
import {panel} from '@xh/hoist/mobile/cmp/panel';
import {pluralize} from '@xh/hoist/utils/js';
import {docsBreadcrumb} from '../cmp/DocsBreadcrumb';
import {docsListRow} from '../cmp/DocsListRow';
import {DocsCorpusModel} from './DocsCorpusModel';

/**
 * Corpus category-list screen - the first push from the landing. Shows the chosen library's
 * populated categories; tapping one drills into its document list. The breadcrumb leads back
 * to the landing.
 */
export const docsCorpusPage = hoistCmp.factory({
    displayName: 'DocsCorpusPage',
    model: creates(DocsCorpusModel),

    render({model}) {
        const {label, docCount, categoryCount, categories} = model;
        return panel({
            className: 'tb-docs-list',
            headerClassName: 'tb-docs-breadcrumb-header',
            title: docsBreadcrumb({
                crumbs: [{text: 'Docs', onClick: () => XH.navigate('default.docs')}, {text: label}]
            }),
            scrollable: true,
            children: div({
                children: [
                    div({
                        className: 'tb-docs-list__header',
                        children: [
                            div({className: 'tb-docs-list__header-title', children: label}),
                            div({
                                className: 'tb-docs-list__header-sub',
                                children: `${pluralize('doc', docCount, true)} · ${pluralize('category', categoryCount, true)}`
                            })
                        ]
                    }),
                    ...categories.map(cat =>
                        docsListRow({
                            key: cat.id,
                            icon: cat.icon,
                            title: cat.title,
                            count: cat.docCount,
                            onClick: () => model.openCategory(cat.id)
                        })
                    )
                ]
            })
        });
    }
});
