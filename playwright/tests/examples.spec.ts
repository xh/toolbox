import {defineSmokeCrawl} from '../hoist/SmokeCrawl';

/** Standalone example apps, each served at `/<app>`. */
const EXAMPLE_APPS = [
    'contact',
    'todo',
    'portfolio',
    'news',
    'recalls',
    'fileManager',
    'weather',
    'favicons'
];

EXAMPLE_APPS.forEach(app => defineSmokeCrawl({app, tags: ['@examples', `@${app}`]}));
