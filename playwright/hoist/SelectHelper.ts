import type {Locator} from '@playwright/test';
import {HoistComponent} from './HoistComponent';

/**
 * Drives a Hoist `Select`, found by its `testId`. In a form, that is the field's input id, e.g.
 * `${formTestId}-${fieldName}-input`.
 *
 * `Select` is built on react-select. Hoist puts the testId on its outer element, `-menu` on the
 * open menu and `-clear-btn` on the clear button. The menu renders in a portal outside the root.
 * `Select` registers no model, so read the value from the bound model, e.g. with `FormHelper`, or
 * from what the select shows.
 */
export class SelectHelper extends HoistComponent {
    //------------------
    // Locators
    //------------------
    /**
     * The text input that takes focus and filter text. Found by tag, not by role, as react-select
     * hides it from the accessibility tree while the select is disabled. It carries the disabled
     * state, for `toBeDisabled()`.
     */
    input(): Locator {
        return this.root.locator('input:not([type=hidden])');
    }

    /** The open menu of options. */
    menu(): Locator {
        return this.sub('menu');
    }

    /** An option in the open menu, by its full label. */
    option(label: string): Locator {
        return this.menu().getByRole('option', {name: label, exact: true});
    }

    /**
     * The value shown by a single-value select. A select with filtering, the desktop default,
     * hides it while it has focus and shows the value as the text of {@link input} instead.
     */
    singleValue(): Locator {
        return this.root.locator('.xh-select__single-value');
    }

    /** The labels of the values shown by a multi-value select. */
    multiValues(): Locator {
        return this.root.locator('.xh-select__multi-value__label');
    }

    /** The clear button, shown with `enableClear` while the select has a value. */
    clearButton(): Locator {
        return this.sub('clear-btn');
    }

    //------------------
    // State
    //------------------
    /**
     * Labels of the values the select shows, in order. Empty with no value. While a filtering
     * single-value select has focus, this reads the text of its input, which may be filter text.
     */
    async getValueLabelsAsync(): Promise<string[]> {
        return this.root.evaluate(el => {
            const text = (it: Element) => it.textContent.trim(),
                multi = Array.from(el.querySelectorAll('.xh-select__multi-value__label'));
            if (multi.length) return multi.map(text);
            const single = el.querySelector('.xh-select__single-value');
            if (single) return [text(single)];
            const input = el.querySelector('input');
            return input?.value && input === document.activeElement ? [input.value] : [];
        });
    }

    //------------------
    // Actions
    //------------------
    /** Open the menu, if it is not open, and wait for it. */
    async openAsync(): Promise<void> {
        if (await this.menu().isVisible()) return;
        // react-select opens its menu on mousedown on the control. The arrow key opens it too, and
        // works where the click lands on a value.
        await this.root.locator('.xh-select__control').click();
        if (!(await this.menu().isVisible())) await this.input().press('ArrowDown');
        await this.menu().waitFor();
    }

    /**
     * Pick options by label, in order. Each pick opens the menu first, as a pick closes it. A
     * multi-value select adds each one, a single-value select ends on the last.
     *
     * A select with `enableWindowedMode` renders only the options in view. To reach one further
     * down, type into {@link input} to filter first.
     */
    async selectAsync(...labels: string[]): Promise<void> {
        for (const label of labels) {
            await this.openAsync();
            await this.option(label).click();
        }
    }

    /**
     * Create a new value in a select with `enableCreate`: type the text, then pick the option
     * that offers to create it. `createLabel` is that option's label. The default matches Hoist's
     * default `createMessageFn`.
     */
    async createAsync(
        text: string,
        {createLabel = `Create "${text}"`}: {createLabel?: string} = {}
    ): Promise<void> {
        await this.input().fill(text);
        await this.option(createLabel).click();
    }

    /** Remove one value of a multi-value select, with the remove button on its tag. */
    async removeAsync(label: string): Promise<void> {
        await this.root
            .locator('.xh-select__multi-value')
            .filter({has: this.page.getByText(label, {exact: true})})
            .locator('.xh-select__multi-value__remove')
            .click();
    }

    /** Clear all values with the clear button. Needs `enableClear`. */
    async clearAsync(): Promise<void> {
        await this.clearButton().click();
    }
}
