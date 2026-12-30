import type {BadgeProps} from '@xh/hoist/cmp/badge';
import {badge} from '@xh/hoist/cmp/badge';
import {button} from '@xh/hoist/cmp/button';
import {switchInput, textInput} from '@xh/hoist/cmp/input';
import {div, fragment, hbox, span} from '@xh/hoist/cmp/layout';
import {tabContainer, TabContainerModel} from '@xh/hoist/cmp/tab';
import {text} from '@xh/hoist/cmp/text';
import type {ColorName, Intent} from '@xh/hoist/core';
import {creates, hoistCmp, HoistModel, managed} from '@xh/hoist/core';
import {iconPicker, intentInput, segmentedControl} from '@xh/hoist/desktop/cmp/input';
import {panel} from '@xh/hoist/desktop/cmp/panel';
import {Icon} from '@xh/hoist/icon';
import {circleEllipsisIcon} from '../../../../core/Icons';
import {bindable} from '@xh/hoist/mobx';
import {
    demoFrame,
    demoGrid,
    demoPanel,
    demoPlayground,
    demoSection,
    fmtDemoConfig,
    raw
} from '../../../common/Demo';
import {wrapper, wrapperOption, wrapperOptionGroup} from '../../../common/Wrapper';
import './BadgePanel.scss';

const INTENTS: Intent[] = [null, 'primary', 'success', 'warning', 'danger'],
    COLORS: ColorName[] = ['purple', 'teal', 'yellow', '#0a8f8a'];

export const badgePanel = hoistCmp.factory({
    displayName: 'BadgePanel',
    model: creates(() => BadgePanelModel),

    render({model}) {
        return wrapper({
            title: 'Badge',
            icon: circleEllipsisIcon(),
            description: [
                'A `Badge` is a small label for a count or a short status. It sits inline beside',
                'text, in a button, or in a tab or panel title. Its size follows the text around',
                'it. It takes no model and works on desktop and mobile.',
                '',
                'For a label that stands alone, or that users can click or remove, use a `Chip`.'
            ],
            links: [
                {
                    url: '$TB/client-app/src/desktop/tabs/components/general/BadgePanel.ts',
                    notes: 'This example.'
                },
                {url: '$HR/cmp/badge/Badge.ts', notes: 'Hoist component.'},
                {url: '$HR/cmp/badge/Badge.scss', notes: 'Styles.'},
                {url: '$HR/styles/vars.scss', notes: 'CSS variables, in the Badges block.'}
            ],
            options: [
                wrapperOptionGroup({
                    label: 'Playground',
                    icon: Icon.experiment(),
                    intent: 'primary',
                    children: [
                        wrapperOption({
                            label: 'Intent',
                            propName: 'BadgeProps.intent',
                            info: 'Clear for a neutral badge.',
                            control: intentInput({bind: 'intent', enableClear: true})
                        }),
                        wrapperOption({
                            label: 'Color',
                            propName: 'BadgeProps.color',
                            info: 'A color name or any CSS color. Wins over intent.',
                            control: segmentedControl({
                                bind: 'colorName',
                                fill: false,
                                compact: true,
                                options: [
                                    {value: null, label: 'none'},
                                    ...COLORS.map(value => ({value, label: value}))
                                ]
                            })
                        }),
                        wrapperOption({
                            label: 'Icon',
                            propName: 'BadgeProps.icon',
                            control: iconPicker({
                                bind: 'iconName',
                                valueField: 'name',
                                enableClear: true,
                                width: 120
                            })
                        }),
                        wrapperOption({
                            label: 'Text',
                            propName: 'BadgeProps.children',
                            control: textInput({bind: 'text', width: 120, commitOnChange: true})
                        }),
                        wrapperOption({
                            label: 'Compact',
                            propName: 'BadgeProps.compact',
                            info: 'Half the size of the text around it.',
                            control: switchInput({bind: 'compact'})
                        })
                    ]
                })
            ],
            children: demoPanel({
                children: [
                    demoSection({
                        title: 'Playground',
                        intent: 'primary',
                        children: demoPlayground({
                            showValue: false,
                            caption: 'The badge sits beside a label, as it usually does.',
                            config: fmtDemoConfig<BadgeProps>('badge', model.badgeConfig),
                            children: span('Inbox ', badge(model.badgeProps))
                        })
                    }),
                    demoSection({
                        title: 'Intents and Colors',
                        children: demoGrid({
                            columns: 2,
                            children: [
                                demoFrame({
                                    label: 'Intents',
                                    info: 'intent - none, then each Hoist intent, with a tooltip on hover',
                                    children: hbox({
                                        className: 'tb-badge-panel__row',
                                        children: INTENTS.map(intent =>
                                            badge({
                                                key: intent ?? 'none',
                                                intent,
                                                tooltip: `intent: ${intent ?? 'none'}`,
                                                children: intent ?? 'none'
                                            })
                                        )
                                    })
                                }),
                                demoFrame({
                                    label: 'Colors',
                                    info: 'color - a registered color name, or any CSS color',
                                    children: hbox({
                                        className: 'tb-badge-panel__row',
                                        children: COLORS.map(color =>
                                            badge({key: color, color, children: color})
                                        )
                                    })
                                })
                            ]
                        })
                    }),
                    demoSection({
                        title: 'In Context',
                        children: demoGrid({
                            columns: 2,
                            children: [
                                demoFrame({
                                    label: 'Buttons',
                                    info: 'a badge in the button text',
                                    children: hbox({
                                        className: 'tb-badge-panel__row',
                                        children: [
                                            button({
                                                icon: Icon.inbox(),
                                                text: span('Inbox ', badge(12)),
                                                outlined: true
                                            }),
                                            button({
                                                icon: Icon.warning(),
                                                text: span(
                                                    'Errors ',
                                                    badge({intent: 'danger', children: 3})
                                                ),
                                                intent: 'danger',
                                                minimal: true
                                            }),
                                            button({
                                                icon: Icon.filter(),
                                                text: span(
                                                    'Filters ',
                                                    badge({intent: 'primary', children: 2})
                                                ),
                                                minimal: true
                                            })
                                        ]
                                    })
                                }),
                                demoFrame({
                                    label: 'Tabs',
                                    info: 'a badge in each tab title',
                                    children: div({
                                        className: 'tb-badge-panel__tabs',
                                        children: tabContainer({model: model.tabModel})
                                    })
                                }),
                                demoFrame({
                                    label: 'Panel title',
                                    info: 'a primary badge in the panel title - a neutral one matches the light header',
                                    children: div({
                                        className: 'tb-badge-panel__pad',
                                        children: panel({
                                            title: fragment(
                                                'Positions',
                                                badge({
                                                    intent: 'primary',
                                                    marginLeft: 4,
                                                    children: 48
                                                })
                                            ),
                                            icon: Icon.portfolio(),
                                            className: 'tb-badge-panel__demo-panel',
                                            compactHeader: true,
                                            height: 110,
                                            children: div({
                                                className: 'tb-badge-panel__pad',
                                                children: text({
                                                    type: 'description',
                                                    children: 'Panel content.'
                                                })
                                            })
                                        })
                                    })
                                }),
                                demoFrame({
                                    label: 'Beside text',
                                    info: 'counts and statuses, one with an icon',
                                    children: div({
                                        className: 'tb-badge-panel__list',
                                        children: [
                                            contextRow(Icon.comment(), 'Messages', badge(12)),
                                            contextRow(
                                                Icon.users(),
                                                'Reviewers',
                                                badge({intent: 'primary', children: 4})
                                            ),
                                            contextRow(
                                                Icon.skull(),
                                                'Errors',
                                                badge({intent: 'danger', children: 3})
                                            ),
                                            contextRow(
                                                Icon.envelope(),
                                                'Sync',
                                                badge({
                                                    intent: 'success',
                                                    icon: Icon.check(),
                                                    children: 'Done'
                                                })
                                            )
                                        ]
                                    })
                                })
                            ]
                        })
                    })
                ]
            })
        });
    }
});

function contextRow(icon, label: string, badgeEl) {
    return hbox({
        key: label,
        className: 'tb-badge-panel__context',
        children: [icon, span(label), badgeEl]
    });
}

class BadgePanelModel extends HoistModel {
    @bindable accessor intent: Intent = null;
    @bindable accessor colorName: ColorName = null;
    @bindable accessor iconName: string = null;
    @bindable accessor text = '12';
    @bindable accessor compact = false;

    @managed tabModel = new TabContainerModel({
        tabs: [
            {id: 'open', title: span('Open ', badge(4)), content: () => tabBody('Open orders.')},
            {
                id: 'filled',
                title: span('Filled ', badge(128)),
                content: () => tabBody('Filled orders.')
            },
            {
                id: 'rejected',
                title: span('Rejected ', badge({intent: 'danger', children: 2})),
                content: () => tabBody('Rejected orders.')
            }
        ]
    });

    /** Props for the Playground snippet. Options at their default resolve to undefined. */
    get badgeConfig() {
        const {intent, colorName, iconName, text, compact} = this;
        return {
            intent: !colorName && intent ? intent : undefined,
            color: colorName ?? undefined,
            icon: iconName ? raw(`Icon.${iconName}()`) : undefined,
            compact: compact || undefined,
            children: text
        };
    }

    /** Props for the Playground badge. */
    get badgeProps(): BadgeProps {
        const {intent, colorName, iconName, text, compact} = this;
        return {
            intent,
            color: colorName,
            icon: iconName ? Icon.get(iconName) : null,
            compact,
            children: text
        };
    }
}

function tabBody(content: string) {
    return div({
        className: 'tb-badge-panel__pad',
        children: text({type: 'description', children: content})
    });
}
