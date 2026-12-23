import {defineSmokeCrawl} from '../hoist/SmokeCrawl';

defineSmokeCrawl({
    app: 'app',
    title: 'desktop',
    tags: ['@desktop'],
    // Largest sections first, so workers start the long tests early. Sections with many routes are
    // split into parts that run in parallel.
    sections: [
        {name: 'layout', parts: 2},
        {name: 'components', parts: 2},
        'grids',
        'chatkit',
        'forms',
        'system',
        'home',
        'mobile',
        'docs',
        'examples'
    ],
    // Values that exist on a fresh server: record 1 of the bundled trade data, and the bundled
    // hoist-react docs.
    routeParams: {
        'default.system.simpleRouting.recordId': {recordId: '1'},
        'default.docs.docRef': {source: 'hoist-react', docId: 'docs~README.md'}
    }
});
