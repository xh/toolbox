import type {Locator} from '@playwright/test';
import {expect} from '@playwright/test';
import {HoistComponent} from './HoistComponent';

/**
 * Drives a Hoist `SwitchInput` or `Checkbox`, found by its `testId`. In a form, that is the field's
 * input id, e.g. `${formTestId}-${fieldName}-input`.
 *
 * Both put the testId on a native checkbox that their styled indicator covers, so Playwright's
 * `check()` on it fails: the indicator intercepts the click. This helper clicks the label that
 * wraps both, as a user would. Read the state from {@link root}, e.g. with `toBeChecked()`.
 */
export class SwitchHelper extends HoistComponent {
    /** The label that wraps the checkbox, its indicator and any label text. */
    control(): Locator {
        return this.root.locator('xpath=..');
    }

    /** Turn the input on or off, if it is not already, and wait until it shows the new state. */
    async setCheckedAsync(checked: boolean): Promise<void> {
        if ((await this.root.isChecked()) === checked) return;
        await this.control().click();
        await expect(this.root).toBeChecked({checked});
    }

    async checkAsync(): Promise<void> {
        await this.setCheckedAsync(true);
    }

    async uncheckAsync(): Promise<void> {
        await this.setCheckedAsync(false);
    }
}
