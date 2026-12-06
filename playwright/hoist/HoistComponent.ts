import type {Locator, Page} from '@playwright/test';
import type {HoistApp} from './HoistApp';

/**
 * Base class for helpers that drive one Hoist component, found by its `testId`.
 *
 * Subclasses act on the component through the DOM, as a user would. They read state, and do setup,
 * through the model Hoist registers for the testId - see `XH.getModelByTestId()`. Hoist registers
 * a model only for some types (`GridModel`, `DataViewModel`, `FormModel`, `TabModel` and
 * `ViewManagerModel`), and only while the component is mounted. A helper for a component with no
 * registered model, e.g. `SelectHelper`, leaves `M` unset and never calls `withModelAsync()`.
 *
 * Create helpers with a factory on {@link HoistApp}, e.g. `hoist.grid('positions-grid')`. A helper
 * holds no page state, so it is cheap to create and stays valid across navigations.
 */
export abstract class HoistComponent<M = unknown> {
    readonly app: HoistApp;
    readonly testId: string;
    /** The element that carries the component's `data-testid`. */
    readonly root: Locator;

    constructor(app: HoistApp, testId: string) {
        this.app = app;
        this.testId = testId;
        this.root = app.page.getByTestId(testId);
    }

    get page(): Page {
        return this.app.page;
    }

    /** Short name for messages, e.g. `GridHelper 'positions-grid'`. */
    get description(): string {
        return `${this.constructor.name} '${this.testId}'`;
    }

    /**
     * Locator for a sub-id that Hoist derives from this testId with `getTestId()`, i.e.
     * `${testId}-${suffix}`. Searches the whole page, because popovers, menus and dialogs render
     * in portals outside the root.
     */
    sub(suffix: string): Locator {
        return this.page.getByTestId(`${this.testId}-${suffix}`);
    }

    /**
     * Run `fn` in the page against the model registered for this testId, and return its result.
     *
     * `fn` is serialized and runs in the browser, so it can use only its arguments - pass values in
     * through `arg`. The result must be serializable. Runs through a `JSHandle` rather than an
     * evaluated string, so it also works under a CSP that forbids `eval`.
     *
     * Throws a readable error if no model is registered for the testId.
     */
    protected async withModelAsync<R, A = undefined>(
        fn: (model: M, arg: A) => R | Promise<R>,
        arg?: A
    ): Promise<R> {
        const handle = await this.page.evaluateHandle(this.findModelInPage, this.testId);
        try {
            if (await handle.evaluate(model => model == null)) {
                throw new Error(`${this.description}: ${this.noModelMessage}`);
            }
            return (await handle.evaluate(fn as any, arg)) as R;
        } finally {
            await handle.dispose().catch(() => {});
        }
    }

    /**
     * Finds the model for a testId, or returns null. Runs in the page, so it can use only its
     * argument. Override it for a component whose own model Hoist does not register.
     */
    protected get findModelInPage(): (testId: string) => unknown {
        return id => window.XH?.getModelByTestId(id) ?? null;
    }

    /** Why no model was found, for the error {@link withModelAsync} throws. */
    protected get noModelMessage(): string {
        return (
            `no model is registered for testId '${this.testId}'. Hoist registers a GridModel, ` +
            `DataViewModel, FormModel, TabModel or ViewManagerModel while its component is ` +
            `mounted with that testId. Check the testId, and that the component is on screen.`
        );
    }
}
