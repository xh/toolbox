import type {FormModel} from '@xh/hoist/cmp/form';
import type {PlainObject} from '@xh/hoist/core';
import {HoistModel} from '@xh/hoist/core';
import type {FormFieldProps} from '@xh/hoist/desktop/cmp/form';
import {action, bindable} from '@xh/hoist/mobx';
import type {DemoConfigProps} from '../../../common/Demo';

/**
 * The ambient props spread onto every input on a page. Deliberately not tied to one component's
 * interface, since these pages cover sixteen of them: `disabled` is universal via
 * `HoistInputProps`, while `compact` and `commitOnChange` are spread only where the page declares
 * the input supports them.
 */
export interface AmbientInputProps {
    disabled: boolean;
    compact?: boolean;
    size?: InputDemoSize;
    commitOnChange?: boolean;
}

export type InputDemoSize = 'standard' | 'compact' | 'large';

/**
 * Inputs that take `size`. When SegmentedControl, ButtonGroupInput, CheckboxButton and IntentInput
 * gain it, add them here and switch their pages from `supportsCompact` to `supportsSize`.
 */
export const SIZED_INPUTS = new Set([
    'TextInput',
    'NumberInput',
    'SearchInput',
    'TextArea',
    'Checkbox',
    'SwitchInput',
    'RadioInput',
    'Select',
    'DateInput',
    'Picker',
    'IconPicker',
    'DateRangePicker',
    'GroupingChooser',
    'GridFindField'
]);

/** Inputs that still take only `compact`. The Size option drives it: compact sets it. */
export const COMPACT_INPUTS = new Set([
    'SegmentedControl',
    'ButtonGroupInput',
    'CheckboxButton',
    'IntentInput'
]);

/** The props that pass a demo size to one input, by catalog name. */
export function sizePropsFor(name: string, size: InputDemoSize): object {
    if (SIZED_INPUTS.has(name)) return {size};
    if (COMPACT_INPUTS.has(name)) return {compact: size === 'compact'};
    return {};
}

/** Per-page declaration of which ambient options apply, and how the input behaves by default. */
export interface InputDemoConfig {
    /** True for inputs with a `compact` prop - shows the ambient Compact switch. */
    supportsCompact?: boolean;
    /** True for inputs with a `size` prop - shows the ambient Size control. */
    supportsSize?: boolean;
    /**
     * The input's own default for `commitOnChange`, or null when it has no such prop. The ambient
     * switch starts in that state and the snippet shows the prop only when it differs.
     */
    commitOnChangeDefault?: boolean | null;
}

/**
 * Base model for a per-input demo page. Holds the ambient options that apply to every input on
 * the page and the reset of all input values to their seeds. Subclasses add one `@bindable` per
 * live input (seeded from `inputSeeds`) and one per curated Playground prop.
 *
 * Rail option state is per-tab and in-memory, matching the Wrapper rail - not persisted.
 */
export abstract class InputDemoModel extends HoistModel {
    /** Ambient - `compact` on inputs that take only `compact` (SegmentedControl, IntentInput). */
    @bindable accessor compact = false;
    /** Ambient - `size` on inputs that take it (see `SIZED_INPUTS`). */
    @bindable accessor size: InputDemoSize = 'standard';
    /** Ambient - `disabled` on every input. */
    @bindable accessor disabled = false;
    /** Ambient - `commitOnChange` on every input that supports it. */
    @bindable accessor commitOnChange = false;

    /** True for inputs with a `compact` prop - shows the ambient Compact switch. */
    readonly supportsCompact: boolean;

    /** True for inputs with a `size` prop - shows the ambient Size control. */
    readonly supportsSize: boolean;

    /**
     * The input's own default for `commitOnChange`, or null when it has no such prop. The ambient
     * switch starts in that state and the snippet shows the prop only when it differs.
     */
    readonly commitOnChangeDefault: boolean | null;

    /** Optional FormModel behind the In a Form section - reset along with the inputs. */
    formModel?: FormModel;

    /** Seed values for every input field, keyed by property name. Also applied on reset. */
    abstract get inputSeeds(): PlainObject;

    constructor({
        supportsCompact = false,
        supportsSize = false,
        commitOnChangeDefault = false
    }: InputDemoConfig = {}) {
        super();

        this.supportsCompact = supportsCompact;
        this.supportsSize = supportsSize;
        this.commitOnChangeDefault = commitOnChangeDefault;
        this.commitOnChange = commitOnChangeDefault ?? false;

        // FormField reads `disabled` from its FieldModel, so route the ambient flag through the
        // form.
        this.addReaction({
            track: () => this.disabled,
            run: disabled => {
                if (this.formModel) this.formModel.disabled = disabled;
            }
        });
    }

    /** Props every input spreads so the ambient options reach it. */
    get ambientProps(): AmbientInputProps {
        const {disabled, compact, size, commitOnChange, supportsCompact, supportsSize} = this,
            {commitOnChangeDefault} = this;
        return {
            disabled,
            ...(supportsCompact ? {compact} : {}),
            ...(supportsSize ? {size} : {}),
            ...(commitOnChangeDefault != null ? {commitOnChange} : {})
        };
    }

    /**
     * Ambient props for toolbar items: everything but `size`, so each demo toolbar provides its
     * own size and its inputs follow it.
     */
    get rowAmbientProps(): AmbientInputProps {
        const {size, ...rest} = this.ambientProps;
        return rest;
    }

    /** Props for inputs inside a FormField: `size` only, as the form supplies `disabled`. */
    get formInputProps(): Pick<AmbientInputProps, 'size'> {
        return this.supportsSize ? {size: this.size} : {};
    }

    /** Ambient entries for a Playground snippet - shown only where they differ from the default. */
    get ambientSnippetProps(): DemoConfigProps<AmbientInputProps> {
        const {disabled, compact, size, commitOnChange, supportsCompact, supportsSize} = this,
            {commitOnChangeDefault} = this;
        return {
            disabled: disabled || undefined,
            compact: supportsCompact && compact ? true : undefined,
            size: supportsSize && size !== 'standard' ? size : undefined,
            commitOnChange:
                commitOnChangeDefault != null && commitOnChange !== commitOnChangeDefault
                    ? commitOnChange
                    : undefined
        };
    }

    /** Props for a `formField` wrapping an input - FormField owns its input's commit mode. */
    get formFieldProps(): Pick<FormFieldProps, 'commitOnChange'> {
        return this.commitOnChangeDefault != null ? {commitOnChange: this.commitOnChange} : {};
    }

    /** Restore every input (and the form, if any) to its seeded value. Rail options are kept. */
    @action
    resetInputs() {
        Object.assign(this, this.inputSeeds);
        this.formModel?.reset();
        // Reset clears `validationDisplayed`, so re-run validation to bring the messages back.
        this.formModel?.validateAsync();
    }
}
