import {div, vbox} from '@xh/hoist/cmp/layout';
import type {HoistProps} from '@xh/hoist/core';
import {hoistCmp} from '@xh/hoist/core';
import {Icon} from '@xh/hoist/icon';
import type {ReactElement, ReactNode} from 'react';
import './ExampleList.scss';

export interface ExampleListProps extends HoistProps {
    children: ReactNode;
}

/**
 * A card that lists the examples on a page, one `exampleRow` each. Use it on a page whose examples
 * open over the page, such as dialogs and drawers, in place of a card and a button per example.
 */
export const exampleList = hoistCmp.factory<ExampleListProps>({
    model: false,
    render({children}) {
        return div({className: 'tb-card tb-example-list', children});
    }
});

export interface ExampleRowProps extends HoistProps {
    title: string;
    subtitle: string;
    icon: ReactElement;
    onClick: () => void;
}

/** A row in an `exampleList`. A tap anywhere on it opens its example. */
export const exampleRow = hoistCmp.factory<ExampleRowProps>({
    model: false,
    render({title, subtitle, icon, onClick}) {
        return div({
            className: 'tb-example-list__row',
            role: 'button',
            onClick,
            children: [
                div({className: 'tb-example-list__icon', children: icon}),
                vbox({
                    className: 'tb-example-list__text',
                    children: [
                        div({className: 'tb-example-list__title', children: title}),
                        div({className: 'tb-example-list__subtitle', children: subtitle})
                    ]
                }),
                Icon.chevronRight({className: 'tb-example-list__caret'})
            ]
        });
    }
});
