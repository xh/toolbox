import {lookup, XH} from '@xh/hoist/core';
import {computed} from '@xh/hoist/mobx';
import type {DocEntry} from '../../core/docs/types';
import {DocViewModel} from '../../core/docs/DocViewModel';
import {NavBladeModel} from '../cmp/navBlade/NavBladeModel';
import type {DocsCrumb} from './cmp/DocsBreadcrumb';

/**
 * Mobile Docs reader model. The reader mounts at a `doc` route segment that carries the doc params
 * directly (no `docRef` child as on desktop). That segment lives at three nodes - a browse drilldown
 * (`default.docs.corpus.category.doc`), a search result (`default.docs.search.doc`), and a deep-link
 * child of each example (`default.<example>.doc`) - so the reader always stacks on top of its origin
 * and the breadcrumb / edge-swipe returns there. All three end in `.doc`, and route write-backs
 * (e.g. following an in-content doc link) must stay on whichever one is current.
 */
export class DocsPageModel extends DocViewModel {
    @lookup(NavBladeModel) navBladeModel: NavBladeModel;

    /** Route this reader opened from. Fixed, as the live route moves on before the page slides away. */
    private readonly originRoute = XH.routerState.name.replace(/\.doc$/, '');

    /**
     * Breadcrumb: where the reader was opened from, then the doc's library and category. A browse
     * reader starts at "Docs". A reader opened from search or an example starts there instead, so
     * that its first crumb returns to the results or the example.
     */
    get crumbs(): DocsCrumb[] {
        const {originRoute, activeSource: source, activeCategory} = this,
            isBrowse = originRoute.startsWith('default.docs.corpus'),
            rootRoute = isBrowse ? 'default.docs' : originRoute,
            ret: DocsCrumb[] = [
                {
                    text:
                        originRoute === 'default.docs.search'
                            ? 'Search'
                            : this.navBladeModel.getSectionTitle(rootRoute),
                    onClick: () => XH.navigate(rootRoute)
                }
            ];

        if (source) {
            ret.push({
                text: XH.docService.getSourceLabel(source),
                onClick: () => XH.navigate('default.docs.corpus', {source})
            });
        }
        if (activeCategory) {
            ret.push({
                text: activeCategory.title,
                onClick: () =>
                    XH.navigate('default.docs.corpus.category', {
                        source,
                        categoryId: activeCategory.id
                    })
            });
        }
        return ret;
    }

    protected override isDocsRoute(name: string): boolean {
        return name.endsWith('.doc');
    }

    protected override get docRouteName(): string {
        return XH.routerState.name;
    }

    /**
     * Browse readers nest under a `category` segment whose `categoryId` param must be preserved on
     * write-back; the search/example readers do not carry it. Detect by route name so we never emit a
     * stray query param on the flatter routes.
     *
     * A pending section is written back too: the navigator rebuilds the reader page when its route
     * params change, so a section left out of the route would be lost before it is scrolled to.
     */
    protected override routeParamsForDoc(entry: DocEntry): Record<string, string> {
        const params = super.routeParamsForDoc(entry);
        if (XH.routerState.name.includes('.category.')) params.categoryId = entry.category;
        if (this.pendingScrollSection) params.section = this.pendingScrollSection;
        return params;
    }

    /** Index of the active doc within its category siblings, or -1. */
    @computed
    private get activeSiblingIdx(): number {
        const {activeDoc, activeCategorySiblings} = this;
        if (!activeDoc) return -1;
        return activeCategorySiblings.findIndex(
            d => d.id === activeDoc.id && d.source === activeDoc.source
        );
    }

    /** Previous doc in the current category, for the reader's pager (or null at the start). */
    @computed
    get prevDoc(): DocEntry | null {
        const idx = this.activeSiblingIdx;
        return idx > 0 ? this.activeCategorySiblings[idx - 1] : null;
    }

    /** Next doc in the current category, for the reader's pager (or null at the end). */
    @computed
    get nextDoc(): DocEntry | null {
        const {activeSiblingIdx: idx, activeCategorySiblings: sibs} = this;
        return idx >= 0 && idx < sibs.length - 1 ? sibs[idx + 1] : null;
    }

    navigatePrev() {
        const {prevDoc} = this;
        if (prevDoc) this.navigateToDoc(prevDoc.id, prevDoc.source);
    }

    navigateNext() {
        const {nextDoc} = this;
        if (nextDoc) this.navigateToDoc(nextDoc.id, nextDoc.source);
    }

    override afterLinked() {
        super.afterLinked();
        this.loadInitialDocFromRoute();
    }
}
