import type {Locator} from '@playwright/test';
import type {FormModel} from '@xh/hoist/cmp/form';
import {HoistComponent} from './HoistComponent';
import type {SelectHelper} from './SelectHelper';
import type {SwitchHelper} from './SwitchHelper';

/** Validation state of one field, read from its model. */
export interface FormFieldState {
    /**
     * Error messages the field shows. Like the warnings, empty until the field displays its
     * validation - after a blur, a change or a validate call on the form.
     */
    errors: string[];
    /**
     * Warning messages the field shows. A field shows only its most severe results, so a field
     * with errors shows no warnings.
     */
    warnings: string[];
    /** True once the field shows its validation results. */
    validationDisplayed: boolean;
    /** True while an async rule of the field runs. */
    isValidationPending: boolean;
    /** True if a rule that requires a value is active. */
    isRequired: boolean;
    disabled: boolean;
    readonly: boolean;
}

/** Form state read from the model in one round trip. */
export interface FormState<T = Record<string, any>> {
    /**
     * Field values from `FormModel.getData()`, serialized as JSON. Dates are strings and sub-forms
     * are arrays of objects. A field with no value is `null`, or left out if it was `undefined`.
     */
    values: T;
    /** True when every field is known to be valid. False while validation is pending. */
    isValid: boolean;
    isDirty: boolean;
    isValidationPending: boolean;
    readonly: boolean;
    disabled: boolean;
    /** State of each top-level field, by name. Sub-forms have their own `FormModel` and testId. */
    fields: Record<string, FormFieldState>;
}

/**
 * Drives a Hoist `Form`, found by the `testId` given to the `form()` component.
 *
 * `Form` renders no element of its own, so {@link root} finds nothing. Hoist derives an id for each
 * `FormField` from the form's: `${testId}-${fieldName}` on the field, with `-input` on its input
 * and `-readonly-display` on its read-only display. The locators here use those ids. Hoist
 * registers the `FormModel` under the form's testId while the form is mounted.
 *
 * Actions go through the DOM. State and setup go through the model. Methods that change state
 * through the model say so in their name, e.g. {@link setValuesViaModelAsync}.
 */
export class FormHelper extends HoistComponent<FormModel> {
    //------------------
    // Locators
    //------------------
    /** A field's `FormField`, which holds its label, input and messages. */
    field(name: string): Locator {
        return this.sub(name);
    }

    /**
     * A field's input. Most inputs put the id on their native `input` or `textarea`. `Select` and
     * `SegmentedControl` put it on their outer element. Drive a `Select` with {@link select}. A
     * `SegmentedControl` gives each option the sub-id `-input-${value}`.
     */
    input(name: string): Locator {
        return this.sub(`${name}-input`);
    }

    /** Helper for a field whose input is a `Select`. */
    select(name: string): SelectHelper {
        return this.app.select(`${this.testId}-${name}-input`);
    }

    /** Helper for a field whose input is a `SwitchInput` or `Checkbox`. */
    switchInput(name: string): SwitchHelper {
        return this.app.switchInput(`${this.testId}-${name}-input`);
    }

    /** What a field shows in place of its input when it is read-only. */
    readonlyDisplay(name: string): Locator {
        return this.sub(`${name}-readonly-display`);
    }

    /**
     * The validation message shown below a field. Hoist gives it no testId, so this finds it by
     * class inside the field. It shows the first message of the most severe results. A form with
     * `minimal` fields shows messages in a tooltip instead, and this finds nothing.
     */
    validationMessage(name: string): Locator {
        return this.field(name).locator('.xh-form-field__inner__validation-msg');
    }

    //------------------
    // State
    //------------------
    /** Read the form's state from its model, in one round trip. */
    async getStateAsync<T = Record<string, any>>(): Promise<FormState<T>> {
        return this.withModelAsync(model => {
            const fields = {};
            model.fieldList.forEach(field => {
                const results = field.validationDisplayed ? field.validationResults : [],
                    messages = (severity: string) =>
                        results.filter(it => it.severity === severity).map(it => it.message),
                    errors = messages('error');
                fields[field.name] = {
                    errors,
                    warnings: errors.length ? [] : messages('warning'),
                    validationDisplayed: field.validationDisplayed,
                    isValidationPending: field.isValidationPending,
                    isRequired: field.isRequired,
                    disabled: field.disabled,
                    readonly: field.readonly
                };
            });
            return {
                // JSON keeps types like LocalDate as their string form.
                values: JSON.parse(JSON.stringify(model.getData())),
                isValid: model.isValid,
                isDirty: model.isDirty,
                isValidationPending: model.isValidationPending,
                readonly: !!model.readonly,
                disabled: !!model.disabled,
                fields
            };
        });
    }

    //------------------
    // Actions
    //------------------
    /**
     * Type into a text-like input - text, text area, number or date - and commit by moving focus
     * away, as a user would. The blur also shows the field's validation. Pass `''` to clear it.
     */
    async fillAsync(name: string, text: string): Promise<void> {
        const input = this.input(name);
        // Some inputs render their value another way while focused, e.g. a number without its
        // unit label. Focus first, so that render does not move the caret after fill selects all.
        await input.focus();
        await input.fill(text);
        await input.blur();
    }

    //------------------
    // Setup through the model
    //------------------
    /**
     * Set field values through the model, with `FormModel.setValues()`. Values cross from the test
     * as JSON, so set a field that needs another type, such as a date, through its input.
     */
    async setValuesViaModelAsync(values: Record<string, any>): Promise<void> {
        await this.withModelAsync((model, vals) => model.setValues(vals), values);
    }
}
