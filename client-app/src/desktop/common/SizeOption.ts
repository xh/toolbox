import type {ComponentSize} from '@xh/hoist/core';
import {segmentedControl} from '@xh/hoist/desktop/cmp/input';
import type {ReactElement} from 'react';
import {wrapperOption} from './Wrapper';

/** Component sizes in display order: smallest first. */
export const SIZE_ORDER: ComponentSize[] = ['compact', 'standard', 'large'];

export interface SizeOptionSpec {
    /** Rail model property the control binds to. Default `size`. */
    bind?: string;
    /** Prop path shown beside the label, eg. `TextInputProps.size`. */
    propName?: string;
    info?: string;
    /** The sizes the input takes, if not all of them. Shown in `SIZE_ORDER`. */
    sizes?: ComponentSize[];
    omit?: boolean;
}

/**
 * The shared Size option for demo rails: a segmented control bound to the rail model's `size`.
 * Every demo page that shows `size` uses this, so the options read the same everywhere. The
 * options are the literal prop values, so they show in mono, like code.
 */
export function sizeOption({
    bind = 'size',
    propName,
    info,
    sizes = SIZE_ORDER,
    omit
}: SizeOptionSpec = {}): ReactElement {
    return wrapperOption({
        omit,
        label: 'Size',
        propName,
        info,
        control: segmentedControl({
            className: 'tbox-size-option',
            bind,
            fill: false,
            options: SIZE_ORDER.filter(it => sizes.includes(it))
        })
    });
}
