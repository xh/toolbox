import {badge} from '@xh/hoist/cmp/badge';
import {button} from '@xh/hoist/cmp/button';
import {chip} from '@xh/hoist/cmp/chip';
import {div, hbox, pre, span} from '@xh/hoist/cmp/layout';
import {hoistCmp, type HoistProps, Colors, type ColorMember, XH} from '@xh/hoist/core';
import {toolbar} from '@xh/hoist/desktop/cmp/toolbar';
import {Icon} from '@xh/hoist/icon';
import {paletteIcon} from '../../../../core/Icons';
import {demoFrame, demoPanel, demoSection} from '../../../common/Demo';
import {wrapper} from '../../../common/Wrapper';
import './ColorsPanel.scss';

export const colorsPanel = hoistCmp.factory({
    displayName: 'ColorsPanel',

    render() {
        return wrapper({
            title: 'Colors',
            icon: paletteIcon(),
            description: [
                'Every color in Hoist is a color family: a base and the members Hoist derives from',
                'it, such as text lit for each theme and a label that contrasts with the fill.',
                'The intents and eight named colors are built in. An app adds its own, in SCSS with',
                'the `color-family` mixin or at runtime, and registers each by name with `Colors`.',
                '',
                'Chip, Badge and Icon take a name, or any CSS color, as `color`. Switch themes to',
                'see every family re-lit.'
            ],
            links: [
                {
                    url: '$TB/client-app/src/desktop/tabs/system/colors/ColorsPanel.ts',
                    notes: 'This example.'
                },
                {
                    url: '$TB/client-app/src/core/Colors.ts',
                    notes: "Registers Toolbox's own colors."
                },
                {
                    url: '$HR/docs/theming.md#color-families',
                    text: 'Color families',
                    notes: 'The members, the shared rules, and app colors.'
                },
                {
                    url: '$HR/styles/helpers.scss',
                    notes: 'The color and color-classes mixins.'
                }
            ],
            children: demoPanel({
                tbar: toolbar(
                    button({
                        icon: XH.darkTheme ? Icon.sun() : Icon.moon(),
                        text: `Switch to ${XH.darkTheme ? 'light' : 'dark'}`,
                        onClick: () => XH.toggleTheme()
                    })
                ),
                children: [
                    demoSection({
                        title: 'Families',
                        note: 'Every registered color, by group.',
                        children: [
                            familiesFrame({label: 'Intents', names: INTENTS}),
                            familiesFrame({label: 'Named colors', names: NAMED_COLORS}),
                            familiesFrame({
                                label: 'App colors',
                                info: 'rates: SCSS mixin. client: set at runtime, with a dark base.',
                                names: APP_COLORS
                            })
                        ]
                    }),
                    demoSection({
                        title: 'Components',
                        note: 'Color takes a name or any CSS color, and wins over intent.',
                        children: [componentsFrame(), cssColorFrame()]
                    }),
                    demoSection({
                        title: 'Code',
                        children: pre({className: 'tb-colors__code', children: CODE})
                    })
                ]
            })
        });
    }
});

//------------------
// Frames
//------------------
interface FamiliesFrameProps extends HoistProps {
    label: string;
    info?: string;
    names: string[];
}

const familiesFrame = hoistCmp.factory<FamiliesFrameProps>(({label, info, names}) =>
    demoFrame({
        label,
        info,
        children: div({
            className: 'tb-colors__table',
            children: [
                div({
                    className: 'tb-colors__row tb-colors__row--header',
                    children: ['Color', ...COLUMNS.map(it => it.label)].map(it =>
                        span({key: it, children: it})
                    )
                }),
                ...names.map(name =>
                    div({
                        key: name,
                        className: 'tb-colors__row',
                        children: [
                            span({className: 'tb-colors__name', children: name}),
                            ...COLUMNS.map(({label, render}) =>
                                span({key: label, children: render(name)})
                            )
                        ]
                    })
                )
            ]
        })
    })
);

const componentsFrame = hoistCmp.factory(() =>
    demoFrame({
        label: 'Chip, Badge and Icon',
        info: 'One name each, filled, minimal and outlined.',
        children: div({
            className: 'tb-colors__components',
            children: [...NAMED_COLORS, ...APP_COLORS].map(color =>
                hbox({
                    key: color,
                    className: 'tb-colors__component-row',
                    children: [
                        Icon.circle({color, prefix: 'fas'}),
                        Icon.circle({color, prefix: 'fas', muted: true}),
                        chip({color, children: color}),
                        chip({color, minimal: true, children: color}),
                        chip({color, outlined: true, children: color}),
                        badge({color, children: '12'})
                    ]
                })
            )
        })
    })
);

const cssColorFrame = hoistCmp.factory(() =>
    demoFrame({
        label: 'Any CSS color',
        info: 'A color that is not a registered name gets a family derived from it.',
        children: hbox({
            className: 'tb-colors__component-row',
            children: ['#0a8f8a', 'oklch(0.6 0.15 320)', 'rebeccapurple'].map(color =>
                hbox({
                    key: color,
                    className: 'tb-colors__component-row',
                    children: [
                        chip({color, children: color}),
                        chip({color, minimal: true, children: 'minimal'}),
                        badge({color, children: '3'})
                    ]
                })
            )
        })
    })
);

//------------------
// Config
//------------------
const INTENTS = ['primary', 'success', 'warning', 'danger'],
    NAMED_COLORS = ['blue', 'green', 'teal', 'purple', 'pink', 'red', 'orange', 'yellow'],
    APP_COLORS = ['rates', 'client'];

const fill = (member: ColorMember) => (name: string) =>
    div({
        className: 'tb-colors__fill',
        title: member,
        style: {
            background: Colors.resolve(name, member),
            color: Colors.resolve(name, 'labelColor')
        },
        children: member === 'base' ? 'Aa' : null
    });

const text = (member: ColorMember, sample: string) => (name: string) =>
    span({style: {color: Colors.resolve(name, member)}, children: sample});

const COLUMNS: {label: string; render: (name: string) => any}[] = [
    {label: 'Base', render: fill('base')},
    {label: 'Muted', render: fill('muted')},
    {label: 'Light', render: fill('light')},
    {label: 'Dark', render: fill('dark')},
    {label: 'Tints', render: name => hbox(fill('trans1')(name), fill('trans2')(name))},
    {label: 'Text', render: text('textColor', 'Positions')},
    {label: 'Muted text', render: text('mutedTextColor', 'Updated 2h ago')}
];

const CODE = `// Toolbox.scss
@use '@xh/hoist/styles/helpers' as xh;
body {
  @include xh.color-family(tbox-rates, oklch(0.5 0.13 285));
}

// Colors.ts, imported by Bootstrap.ts
Colors.register({name: 'rates', cssVar: '--tbox-rates'});
Colors.register({name: 'client', color: '#c8102e', darkColor: '#ff5a6e'});

// Anywhere
chip({color: 'rates', minimal: true, children: 'Rates'});
badge({color: 'client', children: 3});
Icon.circle({color: 'teal', muted: true});
Colors.resolve('rates', 'trans1');  // 'var(--tbox-rates-trans1)'

// Bare classes, such as a grid cellClass
'xh-intent-warning-text-color', 'xh-teal-muted-text-color'`;
