import {div, filler, hbox, vbox} from '@xh/hoist/cmp/layout';
import {text} from '@xh/hoist/cmp/text';
import type {HoistProps} from '@xh/hoist/core';
import {hoistCmp} from '@xh/hoist/core';
import {Icon} from '@xh/hoist/icon';
import type {ReactElement, ReactNode} from 'react';
import './DocsList.scss';

export interface DocsListRowProps extends HoistProps {
    /** Leading glyph (category / source / doc icon). */
    icon: ReactElement;
    title: ReactNode;
    /** Optional muted second line (e.g. a doc description). */
    subtitle?: ReactNode;
    /** Optional trailing count chip (e.g. number of docs in a category). */
    count?: number;
    onClick: () => void;
}

/**
 * Shared drill-down list row for the mobile docs screens (corpus category list + category doc list):
 * leading icon, title with optional subtitle, an optional trailing count, and a chevron. Keeps the
 * two list screens visually identical and DRY.
 */
export const docsListRow = hoistCmp.factory<DocsListRowProps>({
    displayName: 'DocsListRow',

    render({icon, title, subtitle, count, onClick}) {
        return hbox({
            className: 'tb-docs-list__row',
            onClick,
            children: [
                div({className: 'tb-docs-list__row-icon', children: icon}),
                vbox({
                    className: 'tb-docs-list__row-text',
                    children: [
                        text({children: title}),
                        subtitle
                            ? text({type: 'description', truncate: true, children: subtitle})
                            : null
                    ]
                }),
                filler(),
                count != null ? text({type: 'caption', children: `${count}`}) : null,
                Icon.chevronRight({className: 'tb-docs-list__row-chevron'})
            ]
        });
    }
});
