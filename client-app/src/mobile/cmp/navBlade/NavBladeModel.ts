import {HoistModel, XH} from '@xh/hoist/core';
import {Icon} from '@xh/hoist/icon';
import {action, bindable, observableRef} from '@xh/hoist/mobx';
import type {ReactElement} from 'react';
import {isEmpty} from 'lodash';
import {mobileTests} from '../../tests/TestsCatalog';

/** A single navigable leaf within the blade - maps to a fully-qualified app route. */
export interface NavBladeItem {
    text: string;
    /** Fully-qualified route name, e.g. `default.grid`. */
    route: string;
}

/** An expandable category of related examples, mirroring the desktop left sidebar grouping. */
export interface NavBladeGroup {
    id: string;
    text: string;
    icon: ReactElement;
    items: NavBladeItem[];
}

/** Route name of the standalone Home destination. */
const HOME_ROUTE = 'default';

/** Route name of the standalone Docs section (the corpus-chooser landing). */
const DOCS_ROUTE = 'default.docs';

/**
 * State + behavior for the mobile navigation blade (left drawer).
 *
 * Owns the open/closed state, the per-group expand/collapse state, and the static catalog of
 * navigable groups. Active-route detection reads `XH.routerState` so the blade can highlight the
 * user's current location. Built app-local for now; structured so it can later graduate into the
 * shared `@xh/hoist/mobile` kit.
 */
export class NavBladeModel extends HoistModel {
    @bindable accessor isOpen = false;

    /** Ids of the groups currently expanded in place. */
    @observableRef accessor expandedIds: string[] = [];

    get homeRoute(): string {
        return HOME_ROUTE;
    }

    get docsRoute(): string {
        return DOCS_ROUTE;
    }

    /** Example groups, plus a Tests group for users with access to the test harnesses. */
    get groups(): NavBladeGroup[] {
        const testSpecs = mobileTests(),
            mobileTestNavBladeGroup = isEmpty(testSpecs)
                ? []
                : [
                      {
                          id: 'tests',
                          text: 'Tests',
                          icon: Icon.stopwatch(),
                          items: testSpecs.map(it => ({text: it.title, route: `default.${it.id}`}))
                      }
                  ];
        return [
            {
                id: 'gridsAndData',
                text: 'Grids & Data',
                icon: Icon.grid(),
                items: [
                    {text: 'Grid', route: 'default.grid'},
                    {text: 'TreeGrid', route: 'default.treeGrid'},
                    {text: 'ZoneGrid', route: 'default.zoneGrid'},
                    {text: 'DataView', route: 'default.dataView'}
                ]
            },
            {
                id: 'charts',
                text: 'Charts',
                icon: Icon.chartLine(),
                items: [
                    {text: 'Chart', route: 'default.chart'},
                    {text: 'TreeMap', route: 'default.treeMap'}
                ]
            },
            {
                id: 'forms',
                text: 'Forms',
                icon: Icon.edit(),
                items: [
                    {text: 'Form', route: 'default.form'},
                    {text: 'Inputs', route: 'default.inputs'},
                    {text: 'Select', route: 'default.select'}
                ]
            },
            {
                id: 'layout',
                text: 'Layout',
                icon: Icon.layout(),
                items: [
                    {text: 'Containers', route: 'default.containers'},
                    {text: 'Dialog', route: 'default.dialog'},
                    {text: 'Drawer', route: 'default.drawer'},
                    {text: 'Panel', route: 'default.panel'},
                    {text: 'Tabs', route: 'default.tabs'}
                ]
            },
            {
                id: 'components',
                text: 'Components',
                icon: Icon.cube(),
                items: [
                    {text: 'Badges', route: 'default.badges'},
                    {text: 'Buttons', route: 'default.buttons'},
                    {text: 'Icons', route: 'default.icons'},
                    {text: 'Mask', route: 'default.mask'},
                    {text: 'PinPad', route: 'default.pinPad'},
                    {text: 'Popover', route: 'default.popover'},
                    {text: 'Popups', route: 'default.popups'},
                    {text: 'SortableList', route: 'default.sortableList'}
                ]
            },
            ...mobileTestNavBladeGroup
        ];
    }

    @action
    open() {
        this.isOpen = true;
        // Land the user oriented: ensure the group holding the active route is expanded.
        const activeGroup = this.groups.find(g => g.items.some(it => this.isRouteActive(it.route)));
        if (activeGroup && !this.expandedIds.includes(activeGroup.id)) {
            this.expandedIds = [...this.expandedIds, activeGroup.id];
        }
    }

    @action
    toggleGroup(id: string) {
        this.expandedIds = this.expandedIds.includes(id)
            ? this.expandedIds.filter(it => it !== id)
            : [...this.expandedIds, id];
    }

    isGroupExpanded(id: string): boolean {
        return this.expandedIds.includes(id);
    }

    /** Navigate to the given route and close the blade. */
    navigateTo(route: string) {
        XH.navigate(route);
        this.isOpen = false;
    }

    /** True if the given route is the user's current location (or an ancestor of it). */
    isRouteActive(route: string): boolean {
        const {name} = XH.routerState;
        if (route === HOME_ROUTE) return name === HOME_ROUTE;
        return name === route || name.startsWith(route + '.');
    }

    /**
     * True to show the app bar's menu button, or false for its back button. Pages reachable from the
     * blade show the menu, and so do all docs screens: they can be several levels deep, and have a
     * breadcrumb to go back up. Other drilldowns (e.g. a grid's single-record detail) show back.
     */
    get showMenuButton(): boolean {
        const {name} = XH.routerState;
        return (
            name === HOME_ROUTE ||
            name === DOCS_ROUTE ||
            name.startsWith(DOCS_ROUTE + '.') ||
            name.endsWith('.doc') ||
            this.groups.some(g => g.items.some(it => it.route === name))
        );
    }

    /** Title of the active section, shown in the app bar in place of the app name. */
    get activeTitle(): string {
        return this.getSectionTitle(XH.routerState.name);
    }

    /**
     * Title of the section holding the given route. Matches the nearest entry in the nav catalog, so
     * a drilldown route (e.g. a grid's single-record detail) takes its parent section's title.
     */
    getSectionTitle(route: string): string {
        const isWithin = (parent: string) => route === parent || route.startsWith(parent + '.');
        if (route === HOME_ROUTE) return 'Home';
        if (isWithin(DOCS_ROUTE)) return 'Docs';
        for (const group of this.groups) {
            const item = group.items.find(it => isWithin(it.route));
            if (item) return item.text;
        }
        return XH.clientAppName;
    }
}
