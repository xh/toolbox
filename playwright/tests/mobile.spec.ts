import {defineSmokeCrawl} from '../hoist/SmokeCrawl';

// Runs in the `mobile` project, on a phone device profile. Every mobile route is its own top-level
// section, so the crawl is split into parts rather than sections.
defineSmokeCrawl({
    app: 'mobile',
    tags: ['@mobile'],
    parts: 2,
    // Values that exist on a fresh server: customer 1 of the bundled customer data, and the
    // bundled hoist-react docs. The doc reader is mounted under every example. One mount is
    // enough, so the others stay skipped.
    routeParams: {
        'default.grid.gridDetail': {id: '1'},
        'default.zoneGrid.gridDetail': {id: '1'},
        'default.docs.corpus': {source: 'hoist-react'},
        'default.docs.search.doc': {source: 'hoist-react', docId: 'docs~README.md'}
    }
});
