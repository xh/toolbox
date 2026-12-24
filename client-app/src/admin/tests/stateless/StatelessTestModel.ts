import {GridModel} from '@xh/hoist/cmp/grid';
import type {PlainObject} from '@xh/hoist/core';
import {HoistModel, managed, TaskObserver, XH} from '@xh/hoist/core';
import {Icon} from '@xh/hoist/icon';

/** The user that Toolbox serves the outside service as, per `AuthenticationService.STATELESS_USERNAME`. */
const CALLER_USERNAME = 'stateless-test-caller@xh.io';

interface Check {
    name: string;
    expected: string;
    run: () => Promise<string>;
}

/**
 * Runs requests with and without an Entra ID access token, which `AuthenticationService` accepts for
 * `@Stateless` controllers, and compares each outcome with the expected one. The server
 * gets a fresh token for each run, as an outside service would. Requests use the browser's own
 * `fetch`, not `XH.fetch`, to control exactly which credentials each one sends.
 */
export class StatelessTestModel extends HoistModel {
    runTask = TaskObserver.trackLast();

    @managed
    gridModel = new GridModel({
        store: {idSpec: 'name', fields: [{name: 'pass', type: 'bool'}]},
        emptyText: 'Run the checks to see results.',
        sizingMode: 'compact',
        columns: [
            {
                field: 'pass',
                headerName: '',
                width: 40,
                align: 'center',
                renderer: v =>
                    v
                        ? Icon.checkCircle({className: 'xh-green'})
                        : Icon.xCircle({className: 'xh-red'})
            },
            {field: 'name', headerName: 'Request', width: 320},
            {field: 'expected', headerName: 'Expected', flex: 1},
            {field: 'actual', headerName: 'Actual', flex: 1}
        ]
    });

    async runChecksAsync() {
        this.gridModel.clear();
        await this.runAllAsync().linkTo(this.runTask).catchDefault();
    }

    //------------------------
    // Implementation
    //------------------------
    private async runAllAsync() {
        const {token} = await XH.fetchJson({url: 'statelessTest/token'});
        for (const {name, expected, run} of this.createChecks(token)) {
            let actual: string;
            try {
                actual = await run();
            } catch (e) {
                actual = `Error: ${e.message}`;
            }
            this.gridModel.store.updateData({
                add: [{name, expected, actual, pass: actual === expected}]
            });
        }
    }

    private createChecks(token: string): Check[] {
        return [
            {
                name: 'Token → stateless controller',
                expected: `200 as ${CALLER_USERNAME}`,
                run: () => this.httpAsync('statelessApiTest/whoami', {token})
            },
            {
                name: 'Tampered token → stateless controller',
                expected: '401',
                run: () => this.httpAsync('statelessApiTest/whoami', {token: tamper(token)})
            },
            {
                name: 'Session cookie → stateless controller',
                expected: '401',
                run: () => this.httpAsync('statelessApiTest/whoami', {cookie: true})
            }
        ];
    }

    private async httpAsync(
        path: string,
        {token, cookie = false}: {token?: string; cookie?: boolean}
    ): Promise<string> {
        const resp = await fetch(`${XH.baseUrl}${path}`, {
            headers: token ? {Authorization: `Bearer ${token}`} : {},
            credentials: cookie ? 'include' : 'omit'
        });
        if (resp.status !== 200) return `${resp.status}`;

        const body: PlainObject = await resp.json();
        return `200 as ${body.username}`;
    }
}

/**
 * The token with one character in the middle of its signature changed, so that it fails validation.
 * The last character of a signature can hold padding bits, so a change there may leave it valid.
 */
function tamper(token: string): string {
    const i = token.lastIndexOf('.') + 10;
    return token.slice(0, i) + (token[i] === 'A' ? 'B' : 'A') + token.slice(i + 1);
}
