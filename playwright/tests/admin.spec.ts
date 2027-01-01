import {defineSmokeCrawl} from '../hoist/SmokeCrawl';

defineSmokeCrawl({
    app: 'admin',
    tags: ['@admin'],
    sections: [{name: 'tests', parts: 2}, 'general', 'monitors', 'clients', 'activity']
});
