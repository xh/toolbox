import type {Page} from '@playwright/test';
import type {RouteDiscovery, RouteInfo, SkippedRoute} from './Types';

/** Plain-data copy of one node of an app's route config, as read from the browser. */
export interface RouteNode {
    name: string;
    path: string;
    forwardTo?: string;
    children: RouteNode[];
}

/**
 * Read the app's route config from the running app and flatten it to visitable leaf routes.
 *
 * Reads `XH.appModel.getRoutes()` - the same config Hoist registers with router5. Apps without
 * routes return an empty discovery.
 */
export async function discoverRoutesAsync(
    page: Page,
    routeParams: RouteParams = {}
): Promise<RouteDiscovery> {
    const tree = await page.evaluate(() => {
        const copy = (r: any): any => ({
            name: String(r.name),
            path: String(r.path ?? ''),
            forwardTo: typeof r.forwardTo === 'string' ? r.forwardTo : undefined,
            children: (r.children ?? []).map(copy)
        });
        return (window.XH.appModel.getRoutes() ?? []).map(copy);
    });
    return flattenRoutes(tree as RouteNode[], routeParams);
}

/** Path parameter values by full route name, for routes the crawl should visit with them. */
export type RouteParams = Record<string, Record<string, string>>;

/**
 * Flatten a route tree to the leaves a crawl can visit without parameters.
 *
 * - A route whose own path needs a parameter (`:id`, `;matrix`, `*splat`) is skipped, with its
 *   subtree, unless `routeParams` has values for it. Optional query parameters (`?foo`) do not
 *   need values. A child inherits the values given for its parents.
 * - A route with `forwardTo` is skipped, as visiting it lands elsewhere by design.
 * - A route counts as a leaf when none of its children can be visited, so a list route whose only
 *   child is a parameterized detail route is still visited.
 */
export function flattenRoutes(tree: RouteNode[], routeParams: RouteParams = {}): RouteDiscovery {
    const leaves: RouteInfo[] = [],
        skipped: SkippedRoute[] = [],
        seen = new Set<string>();

    const walk = (
        node: RouteNode,
        parentName: string,
        parentPath: string,
        parentParams: Record<string, string>
    ) => {
        const name = parentName ? `${parentName}.${node.name}` : node.name;
        seen.add(name);
        const path = parentPath + node.path,
            given = routeParams[name],
            params = given ? {...parentParams, ...given} : parentParams,
            info: RouteInfo = {name, path, ...(isEmpty(params) ? {} : {params})};

        if (needsParams(node.path) && !given) {
            skipped.push({name, path, reason: 'path needs parameters'});
            return;
        }
        if (node.forwardTo) {
            skipped.push({...info, reason: `forwards to '${node.forwardTo}'`});
            return;
        }

        const leafCount = leaves.length;
        node.children.forEach(child => walk(child, name, path, params));

        // No child could be visited, so this route is the deepest place the crawl can land.
        if (leaves.length === leafCount) leaves.push(info);
    };

    tree.forEach(it => walk(it, '', '', {}));
    const unknownParams = Object.keys(routeParams).filter(it => !seen.has(it));
    return {leaves, skipped, unknownParams};
}

/** Section a route belongs to: the first name segment below a shared root such as `default`. */
export function sectionOf(routeName: string, rootName: string | null): string {
    const parts = routeName.split('.');
    return rootName && parts[0] === rootName && parts.length > 1 ? parts[1] : parts[0];
}

/** The single root route name if every route sits under it, e.g. `default`, else null. */
export function sharedRootName(routes: RouteInfo[]): string | null {
    const roots = new Set(routes.map(it => it.name.split('.')[0]));
    if (roots.size !== 1) return null;
    const [root] = roots;
    return routes.every(it => it.name !== root) ? root : null;
}

function isEmpty(obj: object): boolean {
    return Object.keys(obj).length === 0;
}

function needsParams(path: string): boolean {
    const pathPart = path.split('?')[0];
    return /[:;*<]/.test(pathPart);
}
