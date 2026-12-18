import {div, fragment, hbox} from '@xh/hoist/cmp/layout';
import type {HoistProps} from '@xh/hoist/core';
import {hoistCmp} from '@xh/hoist/core';
import {Icon} from '@xh/hoist/icon';
import classNames from 'classnames';
import './DocsBreadcrumb.scss';

/** One level of the docs breadcrumb. */
export interface DocsCrumb {
    text: string;
    /** Navigate to this level. Leave unset for the current screen, which is not tappable. */
    onClick?: () => void;
}

export interface DocsBreadcrumbProps extends HoistProps {
    crumbs: DocsCrumb[];
}

/**
 * Breadcrumb for the docs screens below the landing, rendered as the panel header. Tapping a level
 * goes up to it. It is the way back on these screens, so the app bar can keep its menu button.
 *
 * Crumbs come from the host screen, not the live route: the Navigator keeps the screens under the
 * active one mounted, and each must still show its own place when a back-swipe reveals it.
 */
export const docsBreadcrumb = hoistCmp.factory<DocsBreadcrumbProps>({
    displayName: 'DocsBreadcrumb',

    render({crumbs}) {
        return hbox({
            className: 'tb-docs-breadcrumb',
            children: crumbs.map(({text, onClick}, idx) =>
                fragment({
                    key: idx,
                    children: [
                        idx > 0
                            ? Icon.chevronRight({className: 'tb-docs-breadcrumb__separator'})
                            : null,
                        div({
                            className: classNames(
                                'tb-docs-breadcrumb__crumb',
                                onClick && 'tb-docs-breadcrumb__crumb--link'
                            ),
                            onClick,
                            children: text
                        })
                    ]
                })
            )
        });
    }
});
