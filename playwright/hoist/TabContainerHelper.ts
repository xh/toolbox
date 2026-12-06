import type {Locator} from '@playwright/test';
import type {TabContainerModel} from '@xh/hoist/cmp/tab';
import type {RenderMode} from '@xh/hoist/core';
import {HoistComponent} from './HoistComponent';

/** One tab of a container, read in one round trip with {@link TabContainerState}. */
export interface TabState {
    id: string;
    /** The title when it is a string. Null for a rich title, e.g. one with a badge. */
    title: string | null;
    disabled: boolean;
    /** True for a tab the switcher leaves out. It can still be activated by the model or route. */
    excludeFromSwitcher: boolean;
    /** The tab's own render mode, or the container's if it has none. */
    renderMode: RenderMode;
    /** True while the tab's content is mounted, whether or not it is active. */
    rendered: boolean;
}

/** Container state read in one round trip. */
export interface TabContainerState {
    activeTabId: string;
    /** Tabs in model order. */
    tabs: TabState[];
}

/**
 * Drives a Hoist `TabContainer`, found by the `testId` given to the `tabContainer()` component.
 *
 * Actions go through the switcher in the DOM. State and setup go through the container's
 * `TabContainerModel`. Hoist does not register that model for a testId, only each `TabModel`,
 * under the sub-id of the tab's content, `${testId}-${tabId}`. The helper finds a mounted tab of
 * its own container and reads the container from it. The active tab is always mounted, so this
 * works whenever the container has a tab. A container with no tabs has no model to read.
 *
 * Hoist derives these sub-ids from the container's testId:
 * - `${testId}-switcher` - the switcher.
 * - `${testId}-switcher-${tabId}` - the title inside a switcher tab.
 * - `${testId}-switcher-${tabId}-remove-btn` - a tab's remove button.
 * - `${testId}-${tabId}` - a tab's content, while it is mounted.
 */
export class TabContainerHelper extends HoistComponent<TabContainerModel> {
    //------------------
    // Locators
    //------------------
    /** The container's own switcher. Finds nothing if the container shows none. */
    switcher(): Locator {
        return this.sub('switcher');
    }

    /**
     * A tab in the switcher. This is the element with the `tab` role, which carries the
     * `aria-selected` and `aria-disabled` states. Hoist puts the sub-id on the title inside it.
     */
    switcherTab(tabId: string): Locator {
        return this.switcher()
            .getByRole('tab')
            .filter({has: this.sub(`switcher-${tabId}`)});
    }

    /** A tab's content. Finds nothing while the content is not mounted. */
    tab(tabId: string): Locator {
        return this.sub(tabId);
    }

    /** A tab's remove button in the switcher, for a tab with `showRemoveAction`. */
    removeButton(tabId: string): Locator {
        return this.sub(`switcher-${tabId}-remove-btn`);
    }

    //------------------
    // State
    //------------------
    /** Read the container's state from its model and the DOM, in one round trip. */
    async getStateAsync(): Promise<TabContainerState> {
        return this.withModelAsync((model, testId) => {
            const root = document.querySelector(`[data-testid="${CSS.escape(testId)}"]`);
            return {
                activeTabId: model.activeTabId,
                tabs: model.tabs.map(tab => ({
                    id: tab.id,
                    title: typeof tab.title === 'string' ? tab.title : null,
                    disabled: tab.disabled,
                    excludeFromSwitcher: tab.excludeFromSwitcher,
                    renderMode: tab.renderMode,
                    // Hoist renders no element for a tab whose content is not mounted.
                    rendered: !!root?.querySelector(
                        `[data-testid="${CSS.escape(`${testId}-${tab.id}`)}"]`
                    )
                }))
            };
        }, this.testId);
    }

    //------------------
    // Actions
    //------------------
    /**
     * Click a tab in the switcher. A routed container activates the tab once the router has
     * moved, so check the result rather than assume it.
     */
    async activateAsync(tabId: string): Promise<void> {
        await this.switcherTab(tabId).click();
    }

    /** Click a tab's remove button in the switcher. */
    async removeAsync(tabId: string): Promise<void> {
        await this.removeButton(tabId).click();
    }

    //------------------
    // Implementation
    //------------------
    protected override get findModelInPage(): (testId: string) => unknown {
        return testId => {
            const root = document.querySelector(`[data-testid="${CSS.escape(testId)}"]`);
            if (!root) return null;
            // The id check skips tabs of nested containers whose testIds share the prefix.
            const prefix = `${testId}-`;
            for (const el of Array.from(root.querySelectorAll('[data-testid]'))) {
                const elId = el.getAttribute('data-testid');
                if (!elId.startsWith(prefix)) continue;
                const tab = window.XH.getModelByTestId<any>(elId);
                if (tab?.isTabModel && elId === prefix + tab.id) return tab.containerModel;
            }
            return null;
        };
    }

    protected override get noModelMessage(): string {
        return (
            `found no TabContainerModel for testId '${this.testId}'. The helper reads it from a ` +
            `mounted tab, which Hoist registers under '${this.testId}-<tabId>'. Check the ` +
            `testId, that the container is on screen, and that it has at least one tab.`
        );
    }
}
