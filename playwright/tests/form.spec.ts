import type {Locator} from '@playwright/test';
import type {FormHelper} from '../hoist/FormHelper';
import type {HoistApp} from '../hoist/HoistApp';
import {expect, test} from '../hoist/test';

/**
 * Behavior of the new-hire form demo, `FormPanel.ts`. The rules under test live in
 * `FormPanelModel.ts`. Nothing here writes server state: the form never posts its data.
 */
test.describe('new-hire form', {tag: ['@behavior', '@forms', '@desktop']}, () => {
    let form: FormHelper;

    test.beforeEach(async ({hoist}) => {
        await hoist.openRouteAsync('app', 'default.forms.form');
        form = hoist.form('new-hire-form');
        await expect(form.input('firstName')).toBeVisible();
    });

    test('first and last name fill the full name and the panel title', async ({page}) => {
        const title = panelTitle(page.getByTestId('new-hire-panel'));
        await expect(title).toHaveText('New Hire');

        await form.fillAsync('firstName', 'Ada');
        await expect(form.readonlyDisplay('fullName')).toHaveText('Ada [???]');
        await expect(title).toHaveText('New Hire: Ada');

        await form.fillAsync('lastName', 'Lovelace');
        await expect(form).toHaveFieldValue('fullName', 'Ada Lovelace');
        await expect(form.readonlyDisplay('fullName')).toHaveText('Ada Lovelace');
        await expect(title).toHaveText('New Hire: Ada Lovelace');
    });

    test('submit on an empty form lists the errors, and an issue focuses its field', async ({
        hoist
    }) => {
        await form.sub('submit-btn').click();

        for (const [field, label] of Object.entries(REQUIRED_FIELDS)) {
            await expect(form).toHaveFieldErrors(field, [`${label} is required.`]);
        }
        await expect(form).toHaveFieldErrors('references', ['At least one reference is required.']);
        await expect(form.validationMessage('firstName')).toHaveText('First Name is required.');
        await expect(form.sub('references-error')).toHaveText(
            'At least one reference is required.'
        );

        // Every error shown counts, and nothing else does.
        const {fields} = await form.getStateAsync(),
            errCount = Object.values(fields).flatMap(it => it.errors).length;
        expect(errCount).toBe(Object.keys(REQUIRED_FIELDS).length + 1);
        await expect(hoist.toast()).toContainText(
            `Cannot submit - ${errCount} errors need attention.`
        );

        const issuesBtn = form.sub('issues-btn'),
            issuesMenu = form.sub('issues-menu');
        await expect(issuesBtn).toHaveText(`${errCount} errors`);
        await issuesBtn.click();
        await expect(issuesMenu.getByRole('menuitem')).toHaveCount(errCount);
        await issuesMenu.getByRole('menuitem', {name: /Job Title is required/}).click();
        await expect(form.input('title')).toBeFocused();
    });

    test('the async email rule flags a taken address and passes a free one', async () => {
        const email = form.field('email');

        await form.fillAsync('email', 'Support@xh.io');
        await expect(email).toContainText('Checking availability...');
        await expect(form.sub('status')).toContainText('Validating...');
        await expect(form).toHaveFieldErrors('email', [
            'Email is already in use by another employee.'
        ]);
        await expect(form.validationMessage('email')).toHaveText(
            'Email is already in use by another employee.'
        );
        await expect(email).toContainText('Checked against existing staff');

        await form.fillAsync('email', 'not-an-email');
        await expect(form).toHaveFieldErrors('email', [
            'Email is not a properly formatted email address.'
        ]);

        await form.fillAsync('email', 'ada.lovelace@xh.io');
        await expect
            .poll(async () => (await form.getStateAsync()).fields.email)
            .toMatchObject({isValidationPending: false, validationDisplayed: true, errors: []});
        await expect(form.validationMessage('email')).toBeHidden();
    });

    test('people manager requires years of experience, with an error and a warning', async () => {
        const years = form.field('yearsExperience'),
            isRequired = async () => (await form.getStateAsync()).fields.yearsExperience.isRequired;

        await expect.poll(isRequired).toBe(false);
        await form.switchInput('isManager').checkAsync();
        await expect(form).toHaveFieldValue('isManager', true);
        await expect.poll(isRequired).toBe(true);
        await expect(years).toHaveClass(/xh-form-field--required/);

        await form.fillAsync('yearsExperience', '5');
        await expect(form).toHaveFieldErrors('yearsExperience', [
            '10+ years required for managers.'
        ]);
        await expect(years).toHaveClass(/xh-form-field--invalid/);

        await form.fillAsync('yearsExperience', '12');
        await expect(form).toHaveFieldErrors('yearsExperience', []);
        await expect(form).toHaveFieldWarnings('yearsExperience', [
            '15+ years recommended for managers.'
        ]);
        await expect(years).toHaveClass(/xh-form-field--warning/);
        await expect(years).not.toHaveClass(/xh-form-field--invalid/);
        await expect(form.validationMessage('yearsExperience')).toHaveText(
            '15+ years recommended for managers.'
        );

        await form.fillAsync('yearsExperience', '20');
        await expect(form).toHaveFieldWarnings('yearsExperience', []);
        await expect(form.validationMessage('yearsExperience')).toBeHidden();

        await form.fillAsync('yearsExperience', '');
        await expect(form).toHaveFieldErrors('yearsExperience', ['Years Experience is required.']);

        // The rule applies only to managers.
        await form.switchInput('isManager').uncheckAsync();
        await expect(form).toHaveFieldErrors('yearsExperience', []);
        await expect.poll(isRequired).toBe(false);
    });

    test('contractor swaps the pay fields and needs an end date', async () => {
        const reason = form.select('reasonForLeaving'),
            {startDate} = (await form.getStateAsync<{startDate: string}>()).values,
            fieldState = async (name: string) => (await form.getStateAsync()).fields[name];

        await expect(form.field('baseSalary')).toBeVisible();
        await expect(form.field('hourlyRate')).toHaveCount(0);
        await expect(reason.input()).toBeDisabled();

        await form.sub('employmentType-input-contractor').click();
        await expect(form).toHaveFieldValue('employmentType', 'contractor');
        for (const name of ['baseSalary', 'bonusPct', 'totalComp']) {
            await expect(form.field(name)).toHaveCount(0);
        }
        await expect(form.field('hourlyRate')).toBeVisible();
        await expect(form.field('endDate')).toContainText('Contract End');
        await expect.poll(async () => (await fieldState('endDate')).isRequired).toBe(true);

        await form.fillAsync('hourlyRate', '10');
        await expect(form).toHaveFieldErrors('hourlyRate', [
            'Hourly Rate must be greater than or equal to 15.'
        ]);
        await form.fillAsync('hourlyRate', '85');
        await expect(form).toHaveFieldValue('hourlyRate', 85);
        await expect(form).toHaveFieldErrors('hourlyRate', []);

        // An end date enables the reason, and clearing it disables and clears the reason.
        const endDate = addDays(startDate, 90);
        await form.fillAsync('endDate', endDate);
        await expect(form).toHaveFieldValue('endDate', endDate);
        await expect(form).toHaveFieldErrors('endDate', []);
        await expect(reason.input()).toBeEnabled();
        await reason.selectAsync('Contract Ended');
        await expect(form).toHaveFieldValue('reasonForLeaving', 'Contract Ended');
        await expect.poll(() => reason.getValueLabelsAsync()).toEqual(['Contract Ended']);

        await form.sub('endDate-input-clear').click();
        await expect(form).toHaveFieldValue('endDate', null);
        await expect(form).toHaveFieldValue('reasonForLeaving', null);
        await expect(reason.input()).toBeDisabled();
        await expect(form).toHaveFieldErrors('endDate', ['End Date is required.']);

        await form.fillAsync('endDate', addDays(startDate, -1));
        await expect(form).toHaveFieldErrors('endDate', ['End Date must be after hire date.']);

        // Back to full-time, salary returns and the end date is optional again.
        await form.sub('employmentType-input-fullTime').click();
        await expect(form.field('baseSalary')).toBeVisible();
        await expect(form.field('hourlyRate')).toHaveCount(0);
        await expect(form.field('endDate')).toContainText('End Date');
        await expect.poll(async () => (await fieldState('endDate')).isRequired).toBe(false);
    });

    test('hire date defaults to today and must not be in the future', async () => {
        const today = todayIso();
        await expect(form).toHaveFieldValue('startDate', today);
        await expect(form.input('startDate')).toHaveValue(today);

        await form.fillAsync('startDate', addDays(today, 1));
        await expect(form).toHaveFieldErrors('startDate', ['Hire Date must not be after today.']);

        await form.fillAsync('startDate', addDays(today, -30));
        await expect(form).toHaveFieldValue('startDate', addDays(today, -30));
        await expect(form).toHaveFieldErrors('startDate', []);
    });

    test('number shorthand commits 150k, and total comp recomputes', async () => {
        const totalComp = form.readonlyDisplay('totalComp');
        await expect(form).toHaveFieldValue('bonusPct', 0.1);

        await form.fillAsync('baseSalary', '150k');
        await expect(form).toHaveFieldValue('baseSalary', 150_000);
        await expect(form.input('baseSalary')).toHaveValue('150,000');
        await expect(form).toHaveFieldValue('totalComp', 150_000 * (1 + 0.1));
        await expect(totalComp).toHaveText('$165,000');

        // Bonus target shows as a percent and stores a fraction.
        await form.fillAsync('bonusPct', '20');
        await expect(form).toHaveFieldValue('bonusPct', 0.2);
        await expect(form).toHaveFieldValue('totalComp', 150_000 * (1 + 0.2));
        await expect(totalComp).toHaveText('$180,000');

        await form.fillAsync('baseSalary', '1.2m');
        await expect(form).toHaveFieldValue('baseSalary', 1_200_000);
        await expect(form).toHaveFieldWarnings('baseSalary', [
            'Above the top of the band - needs VP sign-off.'
        ]);
        await expect(totalComp).toHaveText('$1,440,000');
    });

    test('selects pick, create, remove and clear values', async () => {
        const region = form.select('region'),
            skills = form.select('skills');

        await region.selectAsync('London');
        await expect(form).toHaveFieldValue('region', 'London');
        await expect.poll(() => region.getValueLabelsAsync()).toEqual(['London']);
        // The shown value moves from the input to its own element once focus leaves.
        await region.input().blur();
        await expect(region.singleValue()).toHaveText('London');
        await expect(form).toHaveFieldWarnings('region', [
            'Region is outside primary operating areas.'
        ]);
        await region.selectAsync('New York');
        await expect(form).toHaveFieldValue('region', 'New York');
        await expect(form).toHaveFieldWarnings('region', []);

        await skills.selectAsync('TypeScript', 'React');
        await expect(form).toHaveFieldValue('skills', ['TypeScript', 'React']);
        await skills.createAsync('Kotlin');
        await expect(form).toHaveFieldValue('skills', ['TypeScript', 'React', 'Kotlin']);
        await expect(skills.multiValues()).toHaveText(['TypeScript', 'React', 'Kotlin']);

        await skills.createAsync('C/C++');
        await expect(form).toHaveFieldErrors('skills', ['Skills must not include "/"']);
        await skills.removeAsync('C/C++');
        await skills.removeAsync('React');
        await expect(form).toHaveFieldValue('skills', ['TypeScript', 'Kotlin']);
        await expect(form).toHaveFieldErrors('skills', []);

        await skills.clearAsync();
        await expect(form).toHaveFieldValue('skills', null);
        await expect(skills.multiValues()).toHaveCount(0);
        await expect(form).toHaveFieldErrors('skills', ['Skills is required.']);
    });

    test('references add, fill and remove sub-forms', async ({hoist}) => {
        const addBtn = form.sub('references-add-btn'),
            ref0 = hoist.form('new-hire-form-references-0'),
            ref1 = hoist.form('new-hire-form-references-1');

        await addBtn.click();
        await expect(ref0.input('name')).toBeVisible();
        await expect(form).toHaveFieldValue('references', [{...NEW_REFERENCE}]);

        await ref0.fillAsync('name', 'Grace Hopper');
        await ref0.fillAsync('email', 'grace.hopper');
        await expect(ref0).toHaveFieldErrors('email', [
            'Email is not a properly formatted email address.'
        ]);
        await ref0.fillAsync('email', 'grace@example.com');
        await expect(ref0).toHaveFieldErrors('email', []);
        await ref0.select('relationship').selectAsync('Personal Contact');
        const grace = {name: 'Grace Hopper', email: 'grace@example.com', relationship: 'personal'};
        await expect(form).toHaveFieldValue('references', [grace]);

        await addBtn.click();
        await expect(ref1.input('name')).toBeVisible();
        await ref1.fillAsync('name', 'Alan Turing');
        await expect(form).toHaveFieldValue('references', [
            grace,
            {...NEW_REFERENCE, name: 'Alan Turing'}
        ]);

        // Ids follow position, so the second reference moves up to index 0.
        await form.sub('references-0-remove-btn').click();
        await expect(form).toHaveFieldValue('references', [
            {...NEW_REFERENCE, name: 'Alan Turing'}
        ]);
        await expect(ref0.input('name')).toHaveValue('Alan Turing');
        await expect(ref1.input('name')).toHaveCount(0);

        await form.sub('references-0-remove-btn').click();
        await expect(form).toHaveFieldValue('references', []);
        await expect(form).toHaveFieldErrors('references', ['At least one reference is required.']);
        await expect(form.sub('references-error')).toHaveText(
            'At least one reference is required.'
        );
    });

    test('reset clears a dirty form', async () => {
        const resetBtn = form.sub('reset-btn'),
            status = form.sub('status');
        await expect(resetBtn).toBeDisabled();
        await expect(status).toHaveCount(0);

        await form.fillAsync('firstName', 'Ada');
        await form.select('department').selectAsync('Engineering');
        await form.sub('employmentType-input-partTime').click();
        await expect.poll(async () => (await form.getStateAsync()).isDirty).toBe(true);
        await expect(status).toHaveText(/Unsaved changes/);
        await expect(resetBtn).toBeEnabled();

        await resetBtn.click();
        await expect.poll(async () => (await form.getStateAsync()).isDirty).toBe(false);
        await expect(form).toHaveFieldValue('firstName', null);
        await expect(form).toHaveFieldValue('department', null);
        await expect(form).toHaveFieldValue('employmentType', 'fullTime');
        await expect(form.input('firstName')).toHaveValue('');
        await expect(form.validationMessage('firstName')).toBeHidden();
        await expect(status).toHaveCount(0);
        await expect(resetBtn).toBeDisabled();
    });

    test('a valid form submits, shows its data, and resets', async ({hoist, page}) => {
        // Setup only: the inputs are covered above, and this test is about submit.
        await fillValidFormViaModelAsync(hoist, form);
        await expect.poll(async () => (await form.getStateAsync()).isValid).toBe(true);
        const {values} = await form.getStateAsync();

        await form.sub('submit-btn').click();
        await expect(page.getByTestId('new-hire-panel').locator('.xh-mask')).toContainText(
            'Saving...'
        );

        const message = hoist.message(/Submitted/);
        await expect(message).toBeVisible();
        const submitted = JSON.parse(await message.locator('pre').innerText());
        expect(submitted).toEqual(values);
        expect(submitted).toMatchObject({firstName: 'Ada', email: VALID_VALUES.email});

        await hoist.dismissMessageAsync();
        await expect.poll(async () => (await form.getStateAsync()).isDirty).toBe(false);
        await expect(form).toHaveFieldValue('firstName', null);
        await expect(form).toHaveFieldValue('references', []);
    });

    test('read-only mode shows the values as text', async ({hoist}) => {
        await fillValidFormViaModelAsync(hoist, form);
        const {values} = await form.getStateAsync<{startDate: string}>();

        await hoist.switchInput('new-hire-readonly-switch').checkAsync();
        await expect.poll(async () => (await form.getStateAsync()).readonly).toBe(true);

        await expect(form.input('firstName')).toHaveCount(0);
        await expect(form.readonlyDisplay('firstName')).toHaveText('Ada');
        await expect(form.readonlyDisplay('fullName')).toHaveText('Ada Lovelace');
        await expect(form.readonlyDisplay('region')).toHaveText('New York');
        await expect(form.readonlyDisplay('employmentType')).toHaveText('Full-time');
        await expect(form.readonlyDisplay('startDate')).toHaveText(values.startDate);
        await expect(form.readonlyDisplay('isManager')).toHaveText('No');
        await expect(form.readonlyDisplay('baseSalary')).toHaveText('$150,000');
        await expect(form.readonlyDisplay('bonusPct')).toHaveText('10%');
        await expect(form.readonlyDisplay('phone')).toHaveText('N/A');
        await expect(form.sub('references-add-btn')).toBeDisabled();
        await expect(hoist.form('new-hire-form-references-0').readonlyDisplay('name')).toHaveText(
            'Grace Hopper'
        );

        await hoist.switchInput('new-hire-readonly-switch').uncheckAsync();
        await expect(form.input('firstName')).toHaveValue('Ada');
        await expect(form.readonlyDisplay('firstName')).toHaveCount(0);
    });

    test('disabled mode disables every input', async ({hoist}) => {
        await hoist.switchInput('new-hire-disabled-switch').checkAsync();
        await expect.poll(async () => (await form.getStateAsync()).disabled).toBe(true);

        await expect(form.input('firstName')).toBeDisabled();
        await expect(form.input('baseSalary')).toBeDisabled();
        await expect(form.input('isManager')).toBeDisabled();
        await expect(form.select('region').input()).toBeDisabled();
        await expect(form.sub('employmentType-input-contractor')).toBeDisabled();
        await expect(form.sub('references-add-btn')).toBeDisabled();

        await hoist.switchInput('new-hire-disabled-switch').uncheckAsync();
        await expect(form.input('firstName')).toBeEnabled();
    });
});

//------------------
// Implementation
//------------------
/** Fields that are empty and required on a new form, with their display names. */
const REQUIRED_FIELDS = {
    firstName: 'First Name',
    lastName: 'Last Name',
    email: 'Email',
    region: 'Region',
    department: 'Department',
    title: 'Job Title',
    baseSalary: 'Base Salary',
    skills: 'Skills',
    notes: 'Onboarding Notes'
};

/** Values that pass every rule for a full-time hire, with the defaults the form starts with. */
const VALID_VALUES = {
    firstName: 'Ada',
    lastName: 'Lovelace',
    email: 'ada.lovelace@xh.io',
    region: 'New York',
    department: 'Engineering',
    title: 'Senior Engineer',
    baseSalary: 150_000,
    skills: ['TypeScript', 'React'],
    notes: 'Starts with the platform team.'
};

/** A sub-form as `Add reference` creates it. */
const NEW_REFERENCE = {name: null, email: null, relationship: 'professional'};

/** Fill the form with valid values through the models, including one reference. */
async function fillValidFormViaModelAsync(hoist: HoistApp, form: FormHelper): Promise<void> {
    await form.setValuesViaModelAsync(VALID_VALUES);
    await form.sub('references-add-btn').click();
    await hoist.form('new-hire-form-references-0').setValuesViaModelAsync({
        name: 'Grace Hopper',
        email: 'grace@example.com'
    });
}

/** The title of a panel's own header. Hoist gives the title no testId. */
function panelTitle(panel: Locator): Locator {
    return panel.locator('.xh-panel-header__title').first();
}

/** Today in the browser's time zone, which the test shares, as `YYYY-MM-DD`. */
function todayIso(): string {
    const now = new Date();
    return isoDate(new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())));
}

/** An ISO date `YYYY-MM-DD` moved by whole days. */
function addDays(iso: string, days: number): string {
    const date = new Date(`${iso}T00:00:00Z`);
    date.setUTCDate(date.getUTCDate() + days);
    return isoDate(date);
}

function isoDate(utcDate: Date): string {
    return utcDate.toISOString().slice(0, 10);
}
