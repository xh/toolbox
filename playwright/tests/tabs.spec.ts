import type {Locator} from '@playwright/test';
import type {HoistApp} from '../hoist/HoistApp';
import type {TabContainerHelper} from '../hoist/TabContainerHelper';
import {expect, test} from '../hoist/test';
import {KNOWN_ISSUES} from '../toolbox/knownIssues';

const ROUTE = 'default.layout.tabPanel';

/**
 * Behavior of the TabContainer demo. Its outer container is routed, and each of its tabs holds
 * one example. Nothing here writes server state: no container in the demo persists its state.
 */
test.describe('tab container', {tag: ['@behavior', '@tabs', '@desktop']}, () => {
    let outer: TabContainerHelper;

    test.beforeEach(async ({hoist}) => {
        await hoist.openRouteAsync('app', ROUTE);
        outer = hoist.tabContainer('tabs-demo');
        await expectActiveTab(outer, 'top');
    });

    test('a switcher click activates a tab, and model, switcher and content agree', async () => {
        await outer.activateAsync('bottom');
        await expectActiveTab(outer, 'bottom');
        await expect(outer.tab('bottom').getByTestId('bottom-example-tabs')).toBeVisible();

        // The default switcher sits above the content.
        const switcherBox = await boxOf(outer.switcher()),
            contentBox = await boxOf(outer.tab('bottom'));
        expect(switcherBox.y + switcherBox.height).toBeLessThanOrEqual(contentBox.y + 1);
    });

    test('the active tab follows the router, and the router follows the tab', async ({
        hoist,
        page
    }) => {
        await outer.activateAsync('left');
        await expectActiveTab(outer, 'left');
        await expectRoute(hoist, `${ROUTE}.left`);
        await expect(page).toHaveURL(/\/tabPanel\/left(\/|\?|$)/);

        await hoist.navigateAsync(`${ROUTE}.right`);
        await expectActiveTab(outer, 'right');
        await expect(page).toHaveURL(/\/tabPanel\/right(\/|\?|$)/);

        await page.goBack();
        await expectActiveTab(outer, 'left');
        await expectRoute(hoist, `${ROUTE}.left`);
    });

    test('arrow keys on the switcher move to the next tab, and wrap', async ({page}) => {
        const {tabs} = await outer.getStateAsync(),
            last = tabs[tabs.length - 1].id;

        await outer.switcherTab('top').click();
        await page.keyboard.press('ArrowRight');
        await expectActiveTab(outer, tabs[1].id);
        await page.keyboard.press('ArrowLeft');
        await expectActiveTab(outer, 'top');
        await page.keyboard.press('ArrowLeft');
        await expectActiveTab(outer, last);
    });

    test('lazy tabs mount on first view and stay mounted when hidden', async () => {
        const isRendered = async (id: string) =>
            (await outer.getStateAsync()).tabs.find(it => it.id === id).rendered;

        const {tabs} = await outer.getStateAsync();
        expect(tabs.every(it => it.renderMode === 'lazy')).toBe(true);
        expect(tabs.filter(it => it.rendered).map(it => it.id)).toEqual(['top']);
        await expect(outer.tab('bottom')).toHaveCount(0);

        await outer.activateAsync('bottom');
        await expectActiveTab(outer, 'bottom');
        await expect.poll(() => isRendered('bottom')).toBe(true);

        await outer.activateAsync('top');
        await expectActiveTab(outer, 'top');
        expect(await isRendered('bottom')).toBe(true);
        await expect(outer.tab('bottom')).toHaveCount(1);
        await expect(outer.tab('bottom')).toBeHidden();
        expect(await isRendered('error')).toBe(false);
    });

    for (const side of ['bottom', 'left', 'right'] as const) {
        test(`a switcher on the ${side} switches tabs`, async ({hoist}) => {
            await outer.activateAsync(side);
            const inner = hoist.tabContainer(`${side}-example-tabs`);
            await expectActiveTab(inner, 'people');

            await inner.activateAsync('places');
            await expectActiveTab(inner, 'places');
            await expectRoute(hoist, `${ROUTE}.${side}.places`);

            const s = await boxOf(inner.switcher()),
                c = await boxOf(inner.tab('places'));
            if (side === 'bottom') expect(s.y).toBeGreaterThanOrEqual(c.y + c.height - 1);
            if (side === 'left') expect(s.x + s.width).toBeLessThanOrEqual(c.x + 1);
            if (side === 'right') expect(s.x).toBeGreaterThanOrEqual(c.x + c.width - 1);
        });
    }

    test('a vertical switcher shows group headers above their tabs', async ({hoist}) => {
        await outer.activateAsync('groups');
        const groups = hoist.tabContainer('groups-example-tabs'),
            header = groups.sub('switcher-group-places');

        await expectActiveTab(groups, 'overview');
        await expect(groups.sub('switcher-group-people')).toHaveText('People');
        await expect(header).toHaveText('Places');
        const headerBox = await boxOf(header),
            officesBox = await boxOf(groups.switcherTab('offices'));
        expect(headerBox.y + headerBox.height).toBeLessThanOrEqual(officesBox.y + 1);

        await groups.activateAsync('offices');
        await expectActiveTab(groups, 'offices');
    });

    test('custom switchers bound to the model all drive and show the active tab', async ({
        hoist,
        page
    }) => {
        await outer.activateAsync('custom');
        const custom = hoist.tabContainer('custom-example-tabs'),
            {tabs} = await custom.getStateAsync(),
            title = (id: string) => tabs.find(it => it.id === id).title,
            segment = (id: string) => page.getByTestId(`custom-example-segmented-control-${id}`),
            groupButton = (id: string) => page.getByTestId(`custom-example-button-group-${id}`),
            select = page.getByTestId('custom-example-select');

        const expectShown = async (id: string) => {
            await expectActiveTab(custom, id);
            await expectRoute(hoist, `${ROUTE}.custom.${id}`);
            for (const tab of tabs) {
                const on = tab.id === id;
                await expect(segment(tab.id)).toHaveAttribute('aria-checked', String(on));
                await expect(groupButton(tab.id)).toHaveClass(
                    on ? /xh-button--active/ : /^(?!.*xh-button--active)/
                );
            }
            await expect(select).toContainText(title(id));
        };

        await expect(custom.switcher()).toHaveCount(0);
        await expectShown('people');

        await segment('places').click();
        await expectShown('places');

        await groupButton('things').click();
        await expectShown('things');

        await select.getByRole('combobox').click();
        await page.getByRole('option', {name: title('people'), exact: true}).click();
        await expectShown('people');
    });

    test('a disabled tab cannot be activated, and enabling it restores it', async ({
        hoist,
        page
    }) => {
        await outer.activateAsync('state');
        const state = hoist.tabContainer('state-example-tabs'),
            disabledSwitch = page.getByTestId('state-example-people-disabled');
        await expectActiveTab(state, 'people');

        // Disabling the active tab moves to the next enabled one.
        await setSwitchAsync(disabledSwitch, true);
        await expect.poll(() => tabOf(state, 'people')).toMatchObject({disabled: true});
        await expectActiveTab(state, 'places');
        await expect(state.switcherTab('people')).toHaveAttribute('aria-disabled', 'true');

        // A click on it does nothing. Force skips the check that it is enabled.
        await state.switcherTab('people').click({force: true});
        await hoist.settleAsync();
        expect((await state.getStateAsync()).activeTabId).toBe('places');

        await setSwitchAsync(disabledSwitch, false);
        await expect(state.switcherTab('people')).toHaveAttribute('aria-disabled', 'false');
        await state.activateAsync('people');
        await expectActiveTab(state, 'people');
    });

    test('an excluded tab leaves the switcher but still activates by route', async ({
        hoist,
        page
    }) => {
        await outer.activateAsync('state');
        const state = hoist.tabContainer('state-example-tabs');
        await state.activateAsync('places');
        await expectActiveTab(state, 'places');

        await setSwitchAsync(page.getByTestId('state-example-people-excluded'), true);
        await expect.poll(() => tabOf(state, 'people')).toMatchObject({excludeFromSwitcher: true});
        await expect(state.switcherTab('people')).toHaveCount(0);
        await expect(state.switcherTab('places')).toHaveAttribute('aria-selected', 'true');

        await hoist.navigateAsync(`${ROUTE}.state.people`);
        await expect.poll(async () => (await state.getStateAsync()).activeTabId).toBe('people');
        await expect(state.tab('people')).toBeVisible();
        await expect(state.switcher().getByRole('tab', {selected: true})).toHaveCount(0);
    });

    test('tab titles update in the switcher', async ({hoist, page}) => {
        await outer.activateAsync('state');
        const state = hoist.tabContainer('state-example-tabs'),
            titleInput = page.getByTestId('state-example-places-title');
        await expectActiveTab(state, 'people');

        await titleInput.fill('Locations');
        await titleInput.press('Enter');
        await expect.poll(() => tabOf(state, 'places')).toMatchObject({title: 'Locations'});
        await expect(state.switcherTab('places')).toHaveText('Locations');

        // The Things title starts as rich content with a badge.
        await expect(state.switcherTab('things')).toHaveText(/^Things\s*New$/);
        expect((await tabOf(state, 'things')).title).toBeNull();
        await setSwitchAsync(page.getByTestId('state-example-things-badge'), false);
        await expect.poll(() => tabOf(state, 'things')).toMatchObject({title: 'Things'});
        await expect(state.switcherTab('things')).toHaveText('Things');
    });

    test('dynamic tabs can be added, activated and removed', async ({hoist, page}) => {
        await outer.activateAsync('dynamic');
        const dynamic = hoist.tabContainer('dynamic-example-tabs'),
            tabIds = async () => (await dynamic.getStateAsync()).tabs.map(it => it.id),
            before = await dynamic.getStateAsync(),
            beforeIds = before.tabs.map(it => it.id),
            first = beforeIds[0];
        expect(beforeIds.length).toBeGreaterThan(0);

        await page.getByTestId('dynamic-example-add-btn').click();
        await expect.poll(async () => (await tabIds()).length).toBe(beforeIds.length + 1);
        const added = (await dynamic.getStateAsync()).tabs.find(it => !beforeIds.includes(it.id));
        await expectActiveTab(dynamic, added.id);
        await expect(dynamic.switcherTab(added.id)).toHaveText(added.title);
        await expect(dynamic.tab(added.id)).toContainText(`${added.title}:`);

        await dynamic.activateAsync(first);
        await expectActiveTab(dynamic, first);
        await dynamic.activateAsync(added.id);
        await expectActiveTab(dynamic, added.id);

        // Removing the active tab returns to the tab shown before it.
        await dynamic.removeAsync(added.id);
        await expect.poll(tabIds).toEqual(beforeIds);
        await expectActiveTab(dynamic, first);
        await expect(dynamic.switcherTab(added.id)).toHaveCount(0);
        await expect(dynamic.tab(added.id)).toHaveCount(0);
    });

    test('dynamic tabs can all be removed, and added again', async ({hoist, page}) => {
        await outer.activateAsync('dynamic');
        const dynamic = hoist.tabContainer('dynamic-example-tabs'),
            button = (name: string) => page.getByTestId(`dynamic-example-${name}-btn`);

        await page.getByTestId('dynamic-example-add-btn').click();
        await expect.poll(async () => (await dynamic.getStateAsync()).tabs.length).toBe(2);
        const {activeTabId} = await dynamic.getStateAsync();

        await button('remove-active').click();
        await expect(dynamic.switcherTab(activeTabId)).toHaveCount(0);
        await expect.poll(async () => (await dynamic.getStateAsync()).tabs.length).toBe(1);

        // With no tabs the container shows its empty text and no switcher.
        await button('clear').click();
        await expect(dynamic.root).toHaveText('No tabs to display.');
        await expect(dynamic.switcher()).toHaveCount(0);
        await expect(button('remove-active')).toBeDisabled();
        await expect(button('clear')).toBeDisabled();

        await button('add').click();
        await expect(dynamic.switcher().getByRole('tab')).toHaveCount(1);
        const {tabs} = await dynamic.getStateAsync();
        await expectActiveTab(dynamic, tabs[0].id);
    });

    test('a routed tab restores its own route params on return', async ({hoist, page}) => {
        await outer.activateAsync('routing');
        const routing = hoist.tabContainer('routing-example-tabs'),
            select = page.getByTestId('routing-example-people-select');
        await expectActiveTab(routing, 'people');

        await select.getByRole('combobox').click();
        await page.getByRole('option', {name: 'Bob', exact: true}).click();
        await expect(page).toHaveURL(/\/routing\/people\?item=Bob$/);

        await routing.activateAsync('places');
        await expectActiveTab(routing, 'places');
        await expect(page).toHaveURL(/\/routing\/places$/);

        await routing.activateAsync('people');
        await expectActiveTab(routing, 'people');
        await expect(page).toHaveURL(/\/routing\/people\?item=Bob$/);
        await expect(select).toContainText('Bob');
    });
});

test.describe('tab container error boundary', {tag: ['@behavior', '@tabs', '@desktop']}, () => {
    // An array option needs the tuple form here. Playwright reads a bare array whose second item
    // is an object as a [value, options] tuple.
    test.use({
        hoistKnownIssues: [
            [
                ...KNOWN_ISSUES,
                {
                    reason:
                        'Demo: the Error Boundary tab throws during render on the third click, and ' +
                        'the error boundary logs the error.',
                    type: 'console-error',
                    app: 'app',
                    route: `${ROUTE}.error`,
                    text: 'Too many clicks!'
                }
            ],
            {scope: 'test'}
        ]
    });

    test('an error in one tab shows in place, and the container still works', async ({
        hoist,
        page
    }) => {
        await hoist.openRouteAsync('app', `${ROUTE}.error`);
        const outer = hoist.tabContainer('tabs-demo'),
            button = page.getByTestId('error-example-click-btn'),
            // The tab's error boundary renders the message with no testId of its own.
            error = outer.tab('error').locator('.xh-error-message');
        await expectActiveTab(outer, 'error');

        for (let i = 1; i <= 3; i++) await button.click();
        await expect(error).toBeVisible();
        await expect(error).toContainText('Too many clicks!');
        await expect(button).toHaveCount(0);

        await outer.activateAsync('top');
        await expectActiveTab(outer, 'top');
        await outer.activateAsync('error');
        await expectActiveTab(outer, 'error');
        await expect(error).toBeVisible();

        // Retry mounts the content again, with a new model.
        await error.getByRole('button', {name: 'Retry'}).click();
        await expect(error).toHaveCount(0);
        await expect(button).toBeVisible();
        await expect(outer.tab('error')).toContainText('You have clicked me 0 times');
    });
});

//------------------
// Implementation
//------------------
/**
 * Check that one tab is active, and that the model, the switcher and the content agree. Passes
 * for a container with no switcher, where it checks the model and content only.
 */
async function expectActiveTab(tc: TabContainerHelper, tabId: string): Promise<void> {
    await expect.poll(async () => (await tc.getStateAsync()).activeTabId).toBe(tabId);
    const {tabs} = await tc.getStateAsync(),
        hasSwitcher = (await tc.switcher().count()) > 0;
    for (const tab of tabs) {
        const on = tab.id === tabId;
        if (hasSwitcher && !tab.excludeFromSwitcher) {
            await expect(tc.switcherTab(tab.id)).toHaveAttribute('aria-selected', String(on));
        }
        if (on) {
            await expect(tc.tab(tab.id)).toBeVisible();
        } else {
            await expect(tc.tab(tab.id)).toBeHidden();
        }
    }
}

async function expectRoute(hoist: HoistApp, route: string): Promise<void> {
    await expect
        .poll(() => hoist.getRouteAsync())
        .toMatch(new RegExp(`^${route.replace(/\./g, '\\.')}(\\.|$)`));
}

/**
 * Turn a `SwitchInput` on or off. Hoist puts its testId on the hidden checkbox, which the label
 * covers, so click the label as a user would.
 */
async function setSwitchAsync(input: Locator, on: boolean): Promise<void> {
    if ((await input.isChecked()) !== on) await input.locator('xpath=..').click();
    await expect(input).toBeChecked({checked: on});
}

async function tabOf(tc: TabContainerHelper, tabId: string) {
    return (await tc.getStateAsync()).tabs.find(it => it.id === tabId);
}

async function boxOf(
    locator: Locator
): Promise<{x: number; y: number; width: number; height: number}> {
    const box = await locator.boundingBox();
    if (!box) throw new Error(`No bounding box for ${locator}`);
    return box;
}
