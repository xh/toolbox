import type {KnownIssue} from '../hoist/Types';

/** Lines of the trial-license banner AG Grid Enterprise logs when no license key is set. */
const AG_GRID_BANNER = new RegExp(
    [
        '^\\*+$',
        '^\\*+ (AG Grid Enterprise License|License Key Not Found) \\*+$',
        '^\\* All AG Grid Enterprise features are unlocked for trial',
        '^\\* If you want to hide the watermark'
    ].join('|')
);

/**
 * Accepted problems in Toolbox, as seen by the smoke crawl.
 *
 * Each entry says what is wrong and why it is accepted. Scope every entry to its app and, where
 * possible, its route. The run summary lists entries that never matched, so remove them once fixed.
 *
 * Reasons start with the cause:
 * - `Env` - the throwaway H2 server: empty database, no secrets, no external API keys.
 * - `Demo` - a demo that shows an error on purpose.
 * - `Toolbox bug`, `hoist-react bug`, `hoist-core bug` - real defects, accepted until fixed.
 *
 * Flag an entry `intermittent` when it does not show on every run - timing-dependent, external,
 * or tied to one build mode - so the run summary does not ask to remove it.
 */
export const KNOWN_ISSUES: KnownIssue[] = [
    //------------------------------------------------------------------
    // Environment
    //------------------------------------------------------------------
    {
        reason:
            'Env: no AG Grid license. `jsLicenses` defaults to `{agGrid: null}` on a fresh ' +
            'database, so AG Grid Enterprise logs its trial-license banner. It does not show ' +
            'when `APP_TOOLBOX_JS_LICENSES` sets a key.',
        type: 'console-error',
        url: /ag-grid-enterprise/,
        text: AG_GRID_BANNER,
        intermittent: true
    },
    {
        reason:
            'Env: GitHub data not loaded on the server. `gitHub/allCommits` and ' +
            '`gitHub/allReleases` answer 400 DataNotAvailableException (routine) while their ' +
            'server caches are empty. That is always the case with no `gitHubAccessToken`. With ' +
            'a token it lasts until the first load from GitHub ends, which can take minutes ' +
            'after a server start, and a load that fails leaves a cache empty.',
        type: 'http-error',
        app: ['app', 'mobile'],
        url: /\/api\/gitHub\/all(Commits|Releases)$/,
        text: 'DataNotAvailableException',
        intermittent: true
    },
    {
        reason:
            'Env: no News API key. `/api/news` fails with a 401 from newsapi.org, and the news ' +
            'panel shows the failed load in an exception dialog.',
        type: ['http-error', 'console-error', 'exception-dialog'],
        app: 'news',
        text: /Failure calling https:\/\/newsapi\.org\/.* 401/
    },
    {
        reason:
            'Env: no `weatherApiKey` config. The weather endpoints answer 400 ' +
            'DataNotAvailableException (routine) and the app shows it in an alert.',
        type: ['http-error', 'exception-dialog'],
        app: 'weather',
        text: 'Weather API key not configured'
    },
    {
        reason:
            'Env: the recalls app calls the external FDA API (api.fda.gov). An outage or error ' +
            'there is never a Toolbox regression, whatever its form - it answered 500 ' +
            'SERVER_ERROR on 2026-11-29.',
        app: 'recalls',
        text: /Failure calling https:\/\/api\.fda\.gov\//,
        intermittent: true
    },

    //------------------------------------------------------------------
    // Deliberate demo errors
    //------------------------------------------------------------------
    {
        reason:
            "Demo: the Clock demo includes a clock for the invalid zone 'NoSuchZone' to show " +
            'its error display, so the server answers 404 and the exception handler logs it.',
        type: ['http-error', 'console-error'],
        app: 'app',
        route: 'default.components.clock',
        text: 'Unknown timeZoneId'
    },

    //------------------------------------------------------------------
    // Bugs
    //------------------------------------------------------------------
    {
        reason:
            'hoist-core bug: concurrent first writes of the same user pref race. Two sessions ' +
            'of one user that both create a pref row hit the XH_USER_PREFERENCE unique index ' +
            'and `xh/setPrefs` answers 500. Seen with `xhSizingMode`, which SizingModeModel ' +
            'writes at startup. Only on the first run against a fresh database, when parallel ' +
            'workers start apps at once. Not route-scoped: the push is debounced by 5s.',
        type: 'http-error',
        url: /\/api\/xh\/setPrefs/,
        text: /DuplicateKeyException: .*XH_USER_PREFERENCE/,
        intermittent: true
    },
    {
        reason:
            'hoist-core bug: the client side of the setPrefs race above. PrefService pushes ' +
            'changed prefs in the background, and the exception handler logs the failed push to ' +
            'the console. A hoist-react build before the fix in xh/hoist-react#5120 leaves it ' +
            'as an unhandled rejection instead. First run on a fresh database only.',
        type: ['console-error', 'page-error'],
        text: /DuplicateKeyException: .*XH_USER_PREFERENCE/,
        intermittent: true
    },
    {
        reason:
            'hoist-core bug: concurrent first saves of ViewManager user state race. Two sessions ' +
            "of one user both create the 'xhUserState' JsonBlob for a view type, and the second " +
            '`xhView/updateState` answers 400 ValidationException. Can occur in any app that ' +
            'uses ViewManager - first seen in admin. First run on a fresh database only.',
        type: 'http-error',
        url: /\/api\/xhView\/updateState/,
        text: 'with value [xhUserState] must be unique',
        intermittent: true
    }
];
