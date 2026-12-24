import {GridModel} from '@xh/hoist/cmp/grid';
import type {PlainObject} from '@xh/hoist/core';
import {HoistModel, managed, TaskObserver, XH} from '@xh/hoist/core';
import {Icon} from '@xh/hoist/icon';
import {observableRef, runInAction} from '@xh/hoist/mobx';

interface Check {
    name: string;
    expected: string;
    run: () => Promise<string>;
}

/**
 * Runs requests with and without an Entra ID access token, which `AuthenticationService` accepts for
 * `@Stateless` controllers and endpoints, and compares each outcome with the expected one. The server
 * gets a fresh token for each run, as an outside service would. Requests use the browser's own
 * `fetch` and `WebSocket`, not `XH.fetch`, to control exactly which credentials each one sends.
 */
export class StatelessTestModel extends HoistModel {
    @observableRef accessor apiUser: string = null;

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

    override async doLoadAsync() {
        const {username} = await XH.fetchJson({url: 'statelessTest/config'});
        runInAction(() => (this.apiUser = username));
    }

    async runChecksAsync() {
        const {gridModel} = this;
        gridModel.clear();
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
        const {apiUser} = this,
            sessionUser = XH.getUsername(),
            badToken = tamper(token),
            whoamiAs = (user: string) => `200 as ${user}, async ${user}`;

        return [
            {
                name: 'Token → stateless controller',
                expected: whoamiAs(apiUser),
                run: () => this.httpAsync('statelessApiTest/whoami', {key: token})
            },
            {
                name: 'Token + session cookie → stateless controller',
                expected: whoamiAs(apiUser),
                run: () => this.httpAsync('statelessApiTest/whoami', {key: token, cookie: true})
            },
            {
                name: 'Session cookie → session controller, session unchanged',
                expected: whoamiAs(sessionUser),
                run: () => this.httpAsync('statelessTest/whoami', {cookie: true})
            },
            {
                name: 'Tampered token → stateless controller',
                expected: '401',
                run: () => this.httpAsync('statelessApiTest/whoami', {key: badToken})
            },
            {
                name: 'Session cookie → stateless controller',
                expected: '401',
                run: () => this.httpAsync('statelessApiTest/whoami', {cookie: true})
            },
            {
                name: 'Token → session controller (token ignored)',
                expected: '401',
                run: () => this.httpAsync('statelessTest/whoami', {key: token})
            },
            {
                name: 'Token + session cookie → session controller (token ignored)',
                expected: whoamiAs(sessionUser),
                run: () => this.httpAsync('statelessTest/whoami', {key: token, cookie: true})
            },
            {
                name: 'Token → stateless action that logs out',
                expected: '500',
                run: () => this.httpAsync('statelessApiTest/logout', {key: token})
            },
            {
                name: 'Token → stateless socket',
                expected: `open: ${apiUser}: ping`,
                run: () => this.socketAsync('statelessEchoSocket', token)
            },
            {
                name: 'Session cookie → stateless socket',
                expected: 'refused',
                run: () => this.socketAsync('statelessEchoSocket', null)
            },
            {
                name: 'Tampered token → stateless socket',
                expected: 'refused',
                run: () => this.socketAsync('statelessEchoSocket', badToken)
            },
            {
                name: 'Token + session cookie → session socket (token ignored)',
                expected: `open: ${sessionUser}: ping`,
                run: () => this.socketAsync('echoSocket', token)
            }
        ];
    }

    private async httpAsync(
        path: string,
        {key, cookie = false}: {key?: string; cookie?: boolean}
    ): Promise<string> {
        const resp = await fetch(`${XH.baseUrl}${path}`, {
            headers: key ? {Authorization: `Bearer ${key}`} : {},
            credentials: cookie ? 'include' : 'omit'
        });
        if (resp.status !== 200) return `${resp.status}`;

        const body: PlainObject = await resp.json();
        return `200 as ${body.username}, async ${body.asyncUsername}`;
    }

    /** Browsers can't set headers on a handshake, so the token goes in the `access_token` param. */
    private socketAsync(path: string, key: string): Promise<string> {
        const url =
            `${XH.baseUrl}${path}` + (key ? `?access_token=${encodeURIComponent(key)}` : '');
        return new Promise(resolve => {
            const socket = new WebSocket(url),
                done = (result: string) => {
                    socket.close();
                    resolve(result);
                };
            socket.onopen = () => socket.send('ping');
            socket.onmessage = ({data}) => done(`open: ${data}`);
            socket.onclose = () => done('refused');
            setTimeout(() => done('timeout'), 5000);
        });
    }
}

/** The token with one character of its signature changed, so that it fails validation. */
function tamper(token: string): string {
    const last = token.slice(-1);
    return token.slice(0, -1) + (last === 'A' ? 'B' : 'A');
}
