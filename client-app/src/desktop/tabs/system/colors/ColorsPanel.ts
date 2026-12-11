import {badge} from '@xh/hoist/cmp/badge';
import {chip} from '@xh/hoist/cmp/chip';
import {switchInput} from '@xh/hoist/cmp/input';
import {div, hbox, pre, span} from '@xh/hoist/cmp/layout';
import {text} from '@xh/hoist/cmp/text';
import type {ColorGroup, ColorMember, HoistProps} from '@xh/hoist/core';
import {Colors, creates, hoistCmp, HoistModel, XH} from '@xh/hoist/core';
import {bindable} from '@xh/hoist/mobx';
import {Icon} from '@xh/hoist/icon';
import {paletteIcon} from '../../../../core/Icons';
import {demoFrame, demoPanel, demoSection} from '../../../common/Demo';
import {wrapper, wrapperAction, wrapperOption} from '../../../common/Wrapper';
import type {ReactNode} from 'react';
import './ColorsPanel.scss';

export const colorsPanel = hoistCmp.factory({
    displayName: 'ColorsPanel',
    model: creates(() => ColorsPanelModel),

    render({model}) {
        return wrapper({
            title: 'Colors',
            icon: paletteIcon(),
            description: [
                'Every color in Hoist is a color family: a base and the members Hoist derives from',
                'it, such as a text color for each theme and a label that contrasts with the fill.',
                'The intents, eight named colors and three semantic aliases are built in. An app adds',
                'its own, in SCSS with the `color-family` mixin or at runtime, and registers each by name',
                'with `Colors`. An alias follows another color, and an app remaps it in the registry.',
                '',
                'Chip, Badge and Icon take a name, or any CSS color, as `color`. Switch themes to',
                'see every family change.'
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
                    notes: 'The color-family, color-alias and color-classes mixins.'
                }
            ],
            options: [
                wrapperOption({
                    label: 'Remap aliases',
                    control: switchInput({bind: 'remapped'}),
                    info: 'positive to blue, negative to yellow, accent to teal'
                }),
                wrapperAction({
                    icon: XH.darkTheme ? Icon.sun() : Icon.moon(),
                    text: XH.darkTheme ? 'Switch to light theme' : 'Switch to dark theme',
                    onClick: () => XH.toggleTheme()
                })
            ],
            children: demoPanel({
                children: [
                    demoSection({
                        title: 'Families',
                        note: 'Every registered color, by group.',
                        children: [
                            familiesFrame({
                                label: 'Semantic aliases',
                                info: model.remapped
                                    ? 'positive: blue, negative: yellow, accent: teal.'
                                    : 'positive: success, negative: danger, accent: orange.',
                                group: 'semantic'
                            }),
                            familiesFrame({label: 'Intents', group: 'intent'}),
                            familiesFrame({label: 'Named colors', group: 'palette'}),
                            familiesFrame({
                                label: 'App colors',
                                info: 'rates: SCSS mixin. client: set at runtime, with a dark base.',
                                group: 'app'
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
                        children: pre({className: 'tb-colors__code xh-text--code', children: CODE})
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
    group: ColorGroup;
}

const familiesFrame = hoistCmp.factory<FamiliesFrameProps>(({label, info, group}) =>
    demoFrame({
        label,
        info,
        children: div({
            className: 'tb-colors__scroll',
            children: div({
                className: 'tb-colors__table',
                children: [
                    div({
                        className: 'tb-colors__row',
                        children: ['Color', ...COLUMNS.map(it => it.label)].map(it =>
                            text({key: it, caps: true, muted: true, children: it})
                        )
                    }),
                    ...namesIn(group).map(name =>
                        div({
                            key: name,
                            className: 'tb-colors__row',
                            children: [
                                text({type: 'code', children: name}),
                                ...COLUMNS.map(({label, render}) =>
                                    span({key: label, children: render(name)})
                                )
                            ]
                        })
                    )
                ]
            })
        })
    })
);

const componentsFrame = hoistCmp.factory(() =>
    demoFrame({
        label: 'Chip, Badge and Icon',
        info: 'One name each: an icon and its muted form, filled, minimal and outlined chips, and a badge.',
        children: div({
            className: 'tb-colors__components',
            children: [...namesIn('palette'), ...namesIn('app')].map(color =>
                hbox({
                    key: color,
                    className: 'tb-colors__component-row',
                    children: [
                        Icon.tag({color, prefix: 'fas'}),
                        Icon.tag({color, prefix: 'fas', muted: true}),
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
const namesIn = (group: ColorGroup) => Colors.list({groups: [group]}).map(it => it.name);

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

const textIn = (member: ColorMember, sample: string) => (name: string) =>
    span({style: {color: Colors.resolve(name, member)}, children: sample});

const COLUMNS: {label: string; render: (name: string) => ReactNode}[] = [
    {label: 'Base', render: fill('base')},
    {label: 'Muted', render: fill('muted')},
    {label: 'Light', render: fill('light')},
    {label: 'Dark', render: fill('dark')},
    {label: 'Tints', render: name => hbox(fill('tint')(name), fill('tintStrong')(name))},
    {label: 'Text', render: textIn('textColor', 'Positions')},
    {label: 'Muted text', render: textIn('mutedTextColor', 'Updated 2h ago')}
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
Icon.tag({color: 'teal', muted: true});
Colors.resolve('rates', 'tint');  // 'var(--tbox-rates-tint)'

// Remap a semantic alias. .xh-pos-val, colorSpec and color: 'positive' all follow.
Colors.register({name: 'positive', alias: 'blue'}, {replace: true});

// Bare classes, such as a grid cellClass
'xh-intent-warning-text-color', 'xh-teal-muted-text-color', 'xh-positive-text-color'`;

class ColorsPanelModel extends HoistModel {
    @bindable accessor remapped = false;

    override onLinked() {
        // Only while this page shows, so other demos keep the standard aliases.
        this.addReaction({
            track: () => this.remapped && XH.routerState?.name === 'default.system.colors',
            run: remapSemantics
        });
    }

    override destroy() {
        remapSemantics(false);
        super.destroy();
    }
}

function remapSemantics(remapped: boolean) {
    const [pos, neg, accent] = remapped
        ? ['blue', 'yellow', 'teal']
        : ['success', 'danger', 'orange'];
    Colors.register({name: 'positive', alias: pos}, {replace: true});
    Colors.register({name: 'negative', alias: neg}, {replace: true});
    Colors.register({name: 'accent', alias: accent}, {replace: true});
}
