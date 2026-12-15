import {div, vbox} from '@xh/hoist/cmp/layout';
import {heading, text} from '@xh/hoist/cmp/text';
import {hoistCmp, XH} from '@xh/hoist/core';
import {Icon} from '@xh/hoist/icon';
import type {ReactElement} from 'react';
import './StartHereWidget.scss';

interface StartHereItem {
    icon: ReactElement;
    title: string;
    blurb: string;
    onClick: () => void;
}

const ITEMS: StartHereItem[] = [
    {
        icon: Icon.grid({size: 'lg'}),
        title: 'Tour the grids',
        blurb: 'Filtering, grouping, tree data',
        onClick: () => XH.navigate('default.grid')
    },
    {
        icon: Icon.edit({size: 'lg'}),
        title: 'Explore the forms',
        blurb: 'Model-bound inputs + validation',
        onClick: () => XH.navigate('default.form')
    },
    {
        icon: Icon.book({size: 'lg'}),
        title: 'Read the docs',
        blurb: 'Hoist React, Core and Chat Kit',
        onClick: () => XH.navigate('default.docs')
    },
    {
        icon: Icon.code({size: 'lg'}),
        title: 'Read the source',
        blurb: 'hoist-react + hoist-core',
        onClick: () => XH.openWindow('https://github.com/xh', 'gitlink')
    }
];

/**
 * Mobile Start Here widget - a compact list of jumping-off points, mirroring the desktop widget but
 * routed to the mobile destinations (and to the browser for docs/source, pending an in-app reader).
 */
export const startHereWidget = hoistCmp.factory({
    displayName: 'StartHereWidget',
    render() {
        return div({
            className: 'tb-start-here',
            children: ITEMS.map(it =>
                div({
                    className: 'tb-start-here__item',
                    key: it.title,
                    onClick: it.onClick,
                    children: [
                        div({className: 'tb-start-here__item-icon', children: it.icon}),
                        vbox({
                            className: 'tb-start-here__item-content',
                            children: [
                                heading({level: 4, children: it.title}),
                                text({type: 'description', children: it.blurb})
                            ]
                        }),
                        Icon.chevronRight({className: 'tb-start-here__item-caret'})
                    ]
                })
            )
        });
    }
});
