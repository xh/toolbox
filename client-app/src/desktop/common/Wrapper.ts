import {div, hframe, separator, vbox, vframe} from '@xh/hoist/cmp/layout';
import {markdown} from '@xh/hoist/cmp/markdown';
import {heading, text} from '@xh/hoist/cmp/text';
import type {HoistProps, Intent} from '@xh/hoist/core';
import {hoistCmp, HoistModel, useLocalModel} from '@xh/hoist/core';
import type {ButtonProps} from '@xh/hoist/cmp/button';
import {button} from '@xh/hoist/cmp/button';
import {segmentedControl} from '@xh/hoist/desktop/cmp/input';
import {panel} from '@xh/hoist/desktop/cmp/panel';
import {Icon} from '@xh/hoist/icon';
import {bindable} from '@xh/hoist/mobx';
import {isArray, isEmpty} from 'lodash';
import classNames from 'classnames';
import type {ReactElement, ReactNode} from 'react';
import type {ToolboxLinkProps} from '../../core/cmp/ToolboxLink';
import {toolboxLink} from '../../core/cmp/ToolboxLink';
import './Wrapper.scss';

export interface WrapperProps extends HoistProps {
    /** Component/pattern name shown in the info rail header. */
    title: ReactNode;

    /** Optional icon shown beside the title in the info rail header. */
    icon?: ReactElement;

    /**
     * Intro text for the Component/pattern demo'd by this tab, as Markdown. Rendered in the info
     * rail via Hoist's `markdown` component, so backticks for code symbols, `[text](url)` links,
     * and blank-line-separated paragraphs all work. May be provided as a single string or as an
     * array of lines, which are joined with newlines - within a paragraph these render as spaces
     * (not breaks), so a long description can be wrapped across array entries for readable source,
     * with an empty-string entry marking a paragraph break.
     */
    description?: string | string[];

    /**
     * Controls that customize how *this example is displayed* - e.g. switches, selects, and
     * number inputs that toggle chrome, themes, sizing, or modes. Rendered in a consistent
     * "Options" section in the info rail, below the description and above the resource links,
     * so the demo content itself stays focused on what it is demonstrating.
     *
     * Provide already-constructed control elements (each owning its own `model` / `bind`), most
     * commonly wrapped with the `wrapperOption` helper for a consistent labeled row. A demo
     * *trigger* that re-runs the example to reflect changed options (e.g. a "Load Now" button) also
     * belongs here - render it as a full-width `button` after the option rows. Controls intrinsic to
     * the thing being demonstrated should stay in the demo content.
     *
     * Match the control to the prop type. Use `intentInput` (with `enableClear` when null is
     * valid) for any intent prop, `colorInput` for any color prop, and `iconPicker` for any icon
     * prop - not a generic `select`.
     */
    options?: ReactNode;

    /**
     * Links to display for this tab, pointing either to relevant source code within XH
     * repos or to external sites. Provided as objects with `url` and optional `text` / `notes`.
     */
    links?: ToolboxLinkProps[];
}

/** A styled container used to wrap component examples within Toolbox. */
export const [Wrapper, wrapper] = hoistCmp.withFactory<WrapperProps>({
    displayName: 'Wrapper',
    className: 'tbox-wrapper',
    render({className, title, icon, description, options, links, children}) {
        const railModel = useLocalModel(WrapperRailModel),
            intro = isArray(description) ? description.join('\n') : description,
            // Omit the info rail entirely when there is nothing to show in it, so the demo simply
            // fills the frame (rather than rendering an empty rail beside it).
            hasRailContent = !!title || !!intro || !isEmpty(options) || !isEmpty(links);
        return hframe({
            className,
            // Scroll rather than clip when the rail plus the demo region's floor exceed the
            // viewport - hframe clips by default, which would hide the demo entirely.
            overflowX: 'auto',
            children: [
                hasRailContent
                    ? railModel.collapsed
                        ? collapsedRail({railModel})
                        : infoRail({title, icon, intro, options, links, railModel})
                    : null,
                vframe({className: 'tbox-wrapper__demo', children})
            ]
        });
    }
});

/** Per-tab, in-memory collapse state for the info rail (intentionally not persisted or shared). */
class WrapperRailModel extends HoistModel {
    @bindable accessor collapsed = false;
}

interface InfoRailProps extends Omit<WrapperProps, 'description'> {
    /** Normalized intro Markdown (joined upstream from `WrapperProps.description`). */
    intro?: string;
    railModel: WrapperRailModel;
}

const infoRail = hoistCmp.factory<InfoRailProps>({
    render({title, icon, intro, options, links, railModel}) {
        const hasIntro = !!intro,
            hasOptions = !isEmpty(options),
            hasLinks = !isEmpty(links);
        return panel({
            className: 'tbox-wrapper__rail',
            title,
            icon,
            compactHeader: true,
            width: 320,
            headerItems: [
                button({
                    icon: Icon.chevronLeft(),
                    tooltip: 'Collapse info panel',
                    onClick: () => (railModel.collapsed = true)
                })
            ],
            children: div({
                className: 'tbox-wrapper__rail-body',
                children: [
                    div({
                        className: 'tbox-wrapper__intro',
                        children: markdown({content: intro, lineBreaks: false}),
                        omit: !hasIntro
                    }),
                    separator({omit: !(hasIntro && hasOptions)}),
                    optionsSection({options}),
                    separator({omit: !((hasIntro || hasOptions) && hasLinks)}),
                    resources({links})
                ]
            })
        });
    }
});

interface OptionsSectionProps extends HoistProps {
    options?: ReactNode;
}

const optionsSection = hoistCmp.factory<OptionsSectionProps>({
    render({options}) {
        // `isEmpty` treats undefined and `[]` as empty but a React element (a non-empty object) or
        // a non-empty array as present - which is exactly the "has renderable content" test we want
        // for the element/array values examples pass here.
        if (isEmpty(options)) return null;
        return div({
            className: 'tbox-wrapper__options',
            children: [
                heading({
                    className: 'tbox-wrapper__options-label',
                    caps: true,
                    muted: true,
                    children: 'Options'
                }),
                div({className: 'tbox-wrapper__options-body', children: options})
            ]
        });
    }
});

interface WrapperOptionProps extends HoistProps {
    /** Short, human-friendly label shown at the left of the row. */
    label: ReactNode;
    /**
     * The control element shown at the right. Match the control to the type of the prop it sets,
     * and use Hoist's purpose-built inputs over a generic `select`:
     * - An `Intent` - `intentInput`, with `enableClear` when no intent is a valid setting.
     * - A color - `colorInput`, with `enableClear` when no color is a valid setting.
     * - An icon - `iconPicker` with `valueField: 'name'`. Render the picked name with `Icon.get()`
     *   and show it in a Playground snippet with `raw()`, as a call such as `Icon.clock()`.
     * - A boolean - `switchInput`. A few fixed values - `segmentedControl`. More - `select`.
     * - A number - `numberInput`, or a `slider` for a bounded range.
     */
    control: ReactElement;
    /**
     * The qualified name of the Hoist API this option controls, when it maps 1:1 onto a single
     * named property - as `Interface.property`, e.g. `GridConfig.stripeRows`, `MaskProps.inline`,
     * or `FormModel.readonly`. The owning interface is the one a developer would reach for: a
     * component's `*Props` for a component prop, a model's `*Config` for a config key, or the
     * `*Model` for a runtime-settable property. When set, this is revealed in monospace - swapped
     * in place for the human `label` - while the row is hovered, so a developer who reaches for an
     * option immediately sees the literal property to wire up and where it lives, without the
     * everyday labels having to read as code. Omit where an option does not map cleanly onto one
     * named property (those stay label-only).
     */
    propName?: string;
    /**
     * Optional explanatory text rendered, muted, on its own line below the label/control row.
     * Use to describe what the option does or why a developer might reach for it.
     */
    info?: ReactNode;
    /**
     * True to align the label with the top of the control rather than its vertical center - for a
     * control that stacks several inputs, so the label sits beside the first of them.
     */
    alignTop?: boolean;
    /** True to put the label above the control, which then spans the full width - for a textArea. */
    stacked?: boolean;
}

/**
 * A single labeled row within a Wrapper `options` section - a consistent label-left / control-right
 * layout so display options read uniformly across examples regardless of the underlying control.
 * An optional `info` line renders muted helper text below the row for added context. When a
 * `propName` is supplied, hovering the row swaps the label in place for the literal property name.
 */
export const [WrapperOption, wrapperOption] = hoistCmp.withFactory<WrapperOptionProps>({
    displayName: 'WrapperOption',
    render({label, control, propName, info, alignTop, stacked}) {
        return div({
            className: 'tbox-wrapper__option',
            // Native tooltip with the full property name - useful when the revealed pill ellipsizes.
            title: propName,
            children: [
                div({
                    className: classNames(
                        'tbox-wrapper__option-row',
                        alignTop && 'tbox-wrapper__option-row--top',
                        stacked && 'tbox-wrapper__option-row--stacked'
                    ),
                    children: [
                        div({
                            className: 'tbox-wrapper__option-label',
                            children: propName
                                ? [
                                      text({
                                          type: 'label',
                                          className: 'tbox-wrapper__option-label-text',
                                          children: label
                                      }),
                                      text({
                                          type: 'code',
                                          className: 'tbox-wrapper__option-prop',
                                          children: propName
                                      })
                                  ]
                                : text({type: 'label', children: label})
                        }),
                        div({className: 'tbox-wrapper__option-control', children: control})
                    ]
                }),
                text({
                    type: 'description',
                    className: 'tbox-wrapper__option-info',
                    children: info,
                    omit: !info
                })
            ]
        });
    }
});

interface WrapperOptionGroupProps extends HoistProps {
    /** Short sub-heading rendered above this group's option rows. */
    label: ReactNode;
    /**
     * One-line note on the group's scope, rendered muted below the label. State which of the two
     * option scopes the group is (see the `WrapperOptionGroup` docs), e.g. "Applies to every
     * input on the page." or "Drives the Playground instance."
     */
    info?: ReactNode;
    /** Optional glyph shown before the label. */
    icon?: ReactElement;
    /**
     * Intent to color the label and its underline - use `'primary'` for a group tied to a specific
     * region of the demo (the Playground), leaving ambient groups in the default muted treatment.
     */
    intent?: Intent;
}

/**
 * A labeled sub-group of rows within a Wrapper `options` section, for examples with enough
 * options that a flat list would be hard to scan. Pass the option rows (typically `wrapperOption`
 * elements) as `children`.
 *
 * Every rail option belongs to one of two scopes, which the group's `label` names:
 * - *Ambient* options are orthogonal to what any single instance demonstrates (compact, disabled,
 *   commit-on-change, theme). They apply to everything on the page, so a QA sweep is one click.
 *   The label alone carries them, e.g. "All inputs on the page".
 * - *Playground* options are the curated props of the component itself and drive one dedicated
 *   instance only. Mark that group with `intent: 'primary'`, `Icon.experiment()` and an `info`
 *   line naming the instance it drives.
 *
 * A prop appears in the rail or as a static variant card, never both. Rail switches are a curated
 * subset, not a prop table - a prop earns a switch only if flipping it produces a visible change
 * or an easily appreciated behavior; the rest belongs in the docs link.
 */
export const [WrapperOptionGroup, wrapperOptionGroup] =
    hoistCmp.withFactory<WrapperOptionGroupProps>({
        displayName: 'WrapperOptionGroup',
        render({label, info, icon, intent, children}) {
            return div({
                className: classNames(
                    'tbox-wrapper__option-group',
                    intent && `tbox-wrapper__option-group--${intent}`
                ),
                children: [
                    heading({
                        level: 6,
                        className: 'tbox-wrapper__option-group-label',
                        intent,
                        muted: !intent,
                        children: [icon, label]
                    }),
                    text({
                        type: 'description',
                        className: 'tbox-wrapper__option-group-info',
                        children: info,
                        omit: !info
                    }),
                    div({className: 'tbox-wrapper__option-group-body', children})
                ]
            });
        }
    });

export interface WrapperOptionTab {
    id: string;
    title: string;
    /** The tab's option rows - typically `wrapperOption` or `wrapperOptionGroup` elements. */
    items: ReactNode;
}

interface WrapperOptionTabsProps extends HoistProps {
    tabs: WrapperOptionTab[];
}

/**
 * Tabbed sets of rows within a Wrapper `options` section, for examples with more options than one
 * list holds comfortably. A segmented control switches between them, and the rail sizes to the
 * active tab. The selected tab is local, in-memory state.
 */
export const [WrapperOptionTabs, wrapperOptionTabs] = hoistCmp.withFactory<WrapperOptionTabsProps>({
    displayName: 'WrapperOptionTabs',
    render({tabs}) {
        const tabsModel = useLocalModel(WrapperOptionTabsModel),
            active = tabs.find(it => it.id === tabsModel.activeId) ?? tabs[0];
        return div({
            className: 'tbox-wrapper__option-tabs',
            children: [
                segmentedControl({
                    value: active.id,
                    onChange: v => (tabsModel.activeId = v),
                    options: tabs.map(it => ({value: it.id, label: it.title})),
                    compact: true,
                    fill: true
                }),
                div({className: 'tbox-wrapper__options-body', children: active.items})
            ]
        });
    }
});

class WrapperOptionTabsModel extends HoistModel {
    @bindable accessor activeId: string = null;
}

/**
 * A full-width, non-minimal action button for a Wrapper `options` section - i.e. a demo *trigger*
 * (e.g. "Load Now") or a utility action that acts on the example. Standardizes the action-button
 * look across examples (filled, stretched to the rail width).
 *
 * Intent convention: use `intent: 'primary'` for the single action that drives the example's core
 * behavior (the "run it" trigger); leave neutral (no intent) for secondary utilities; use
 * `intent: 'danger'` for destructive actions (clear / reset).
 */
export function wrapperAction(props: ButtonProps): ReactElement {
    return button({minimal: false, width: '100%', ...props});
}

interface ResourcesProps extends HoistProps {
    links?: ToolboxLinkProps[];
}

const resources = hoistCmp.factory<ResourcesProps>({
    render({links}) {
        if (isEmpty(links)) return null;
        // Group by kind for a consistent display (docs, then code, then external). Sort is stable,
        // so each tab's spec order carries through as an intentional within-kind secondary sort.
        const sortedLinks = [...links].sort(
            (a, b) => LINK_KIND_ORDER[linkKind(a.url)] - LINK_KIND_ORDER[linkKind(b.url)]
        );
        return div({
            className: 'tbox-wrapper__resources',
            children: [
                heading({
                    className: 'tbox-wrapper__resources-label',
                    caps: true,
                    muted: true,
                    children: 'Resources'
                }),
                ...sortedLinks.map(link =>
                    div({
                        className: 'tbox-wrapper__resource',
                        children: [
                            linkIcon(link.url),
                            div({
                                className: 'tbox-wrapper__resource-text',
                                children: [
                                    toolboxLink(link),
                                    text({
                                        type: 'description',
                                        children: link.notes,
                                        omit: !link.notes
                                    })
                                ]
                            })
                        ]
                    })
                )
            ]
        });
    }
});

const collapsedRail = hoistCmp.factory<{railModel: WrapperRailModel} & HoistProps>({
    render({railModel}) {
        const expand = () => (railModel.collapsed = false);
        return vbox({
            className: 'tbox-wrapper__rail-collapsed',
            title: 'Show info panel',
            onClick: expand,
            children: [
                button({icon: Icon.chevronRight(), title: 'Show info panel', onClick: expand}),
                Icon.info({className: 'tbox-wrapper__rail-collapsed-hint'})
            ]
        });
    }
});

/**
 * Classify a resource link by its target: an in-repo source file ('code'), a markdown doc such
 * as a README or concept guide ('doc'), or a fully-qualified external URL ('external').
 */
type LinkKind = 'code' | 'doc' | 'external';

function linkKind(url: string): LinkKind {
    // Classify on the path alone - doc links may carry a `#section` anchor (e.g.
    // `$HR/desktop/cmp/panel/README.md#mask`) that would otherwise mask the `.md` suffix.
    const path = url.split('#')[0];
    if (path.endsWith('.md')) return 'doc';
    if (path.startsWith('http')) return 'external';
    return 'code';
}

/** Display order applied to the Resources list: docs first, then code samples, then external. */
const LINK_KIND_ORDER: Record<LinkKind, number> = {doc: 0, code: 1, external: 2};

/** Icon shown beside a resource link, distinguishing its kind. */
function linkIcon(url: string): ReactElement {
    switch (linkKind(url)) {
        case 'doc':
            return Icon.book();
        case 'external':
            return Icon.openExternal();
        default:
            return Icon.code();
    }
}
