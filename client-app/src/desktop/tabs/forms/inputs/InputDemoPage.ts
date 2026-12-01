import type {HoistProps} from '@xh/hoist/core';
import {hoistCmp, uses} from '@xh/hoist/core';
import {segmentedControl} from '@xh/hoist/desktop/cmp/input';
import {switchInput} from '@xh/hoist/cmp/input';
import {Icon} from '@xh/hoist/icon';
import {isEmpty} from 'lodash';
import type {ReactElement, ReactNode} from 'react';
import type {ToolboxLinkProps} from '../../../../core/cmp/ToolboxLink';
import {demoGrid, demoPanel, demoSection, demoToolbar} from '../../../common/Demo';
import {wrapper, wrapperAction, wrapperOption, wrapperOptionGroup} from '../../../common/Wrapper';
import type {InputCatalogEntry} from './InputCatalog';
import {InputDemoModel} from './InputDemoModel';

export interface InputDemoPageProps extends HoistProps<InputDemoModel> {
    /** Catalog entry - supplies the rail title and icon. */
    entry: InputCatalogEntry;
    /** Rail title override, for pages shared by several inputs. Defaults to `entry.name`. */
    title?: string;
    /** Rail description as Markdown lines (see `WrapperProps.description`). */
    description: string[];
    links: ToolboxLinkProps[];
    /** `wrapperOption` rows for the Playground-only group. Leave empty to omit the group. */
    playgroundOptions?: ReactElement[];
    /** Playground section body - a `demoPlayground` element. */
    playground?: ReactElement;
    /** Variant cards (`demoRow` elements), laid out three across. */
    variants?: ReactElement[];
    /**
     * Items for the standard and compact demo toolbars. Inputs that take `size` follow the
     * toolbar's size, so build them with `rowAmbientProps`. Inputs that take only `compact` read
     * the flag. Omit entirely for inputs that are not supported in toolbars (TextArea, JsonInput,
     * CodeInput).
     */
    toolbarItems?: (compact: boolean) => ReactNode[];
    /** In a Form section body - typically two `demoFrame` cards in a `demoGrid({columns: 2})`. */
    form?: ReactElement;
}

/**
 * The shared per-input page: a Wrapper rail with scoped option groups and a reset action, and a
 * scrollable demo panel stacking Playground -> Variants -> In a Toolbar -> In a Form. Sections
 * whose content is omitted are not rendered.
 */
export const inputDemoPage = hoistCmp.factory<InputDemoPageProps>({
    displayName: 'InputDemoPage',
    model: uses(InputDemoModel),
    render({
        model,
        entry,
        title = entry.name,
        description,
        links,
        playgroundOptions,
        playground,
        variants,
        toolbarItems,
        form
    }) {
        const {supportsCompact, supportsSize, commitOnChangeDefault} = model;
        return wrapper({
            title,
            icon: entry.icon(),
            description,
            links,
            options: [
                wrapperOptionGroup({
                    omit: isEmpty(playgroundOptions),
                    label: 'Playground only',
                    icon: Icon.experiment(),
                    intent: 'primary',
                    info: 'Drives the Playground instance.',
                    children: playgroundOptions
                }),
                wrapperOptionGroup({
                    label: 'All inputs on the page',
                    children: [
                        wrapperOption({
                            omit: !supportsSize,
                            label: 'Size',
                            propName: `${entry.name}Props.size`,
                            control: segmentedControl({
                                bind: 'size',
                                fill: false,
                                options: ['standard', 'compact', 'large']
                            })
                        }),
                        wrapperOption({
                            omit: !supportsCompact,
                            label: 'Compact',
                            info: 'This input takes `compact` until it gains `size`.',
                            propName: `${entry.name}Props.compact`,
                            control: switchInput({bind: 'compact'})
                        }),
                        wrapperOption({
                            label: 'Disabled',
                            propName: 'HoistInputProps.disabled',
                            control: switchInput({bind: 'disabled'})
                        }),
                        wrapperOption({
                            omit: commitOnChangeDefault == null,
                            label: 'Commit on change',
                            propName: `${entry.name}Props.commitOnChange`,
                            control: switchInput({bind: 'commitOnChange'})
                        })
                    ]
                }),
                wrapperAction({
                    icon: Icon.reset(),
                    text: 'Reset all inputs',
                    onClick: () => model.resetInputs()
                })
            ],
            children: demoPanel({
                className: 'tb-input-demo',
                children: [
                    demoSection({
                        omit: !playground,
                        title: 'Playground',
                        intent: 'primary',
                        children: playground
                    }),
                    demoSection({
                        omit: isEmpty(variants),
                        title: 'Variants',
                        note: 'Each sets its own props.',
                        children: demoGrid({columns: 3, children: variants})
                    }),
                    demoSection({
                        omit: !toolbarItems,
                        title: 'In a Toolbar',
                        note: 'Each toolbar provides its size. Inputs in the compact one are compact unless they set `size`.',
                        children: toolbarItems
                            ? [
                                  demoToolbar({children: toolbarItems(false)}),
                                  demoToolbar({compact: true, children: toolbarItems(true)})
                              ]
                            : null
                    }),
                    demoSection({omit: !form, title: 'In a Form', children: form})
                ]
            })
        });
    }
});
