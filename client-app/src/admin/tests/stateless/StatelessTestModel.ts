import {GridModel} from '@xh/hoist/cmp/grid';
import type {PlainObject} from '@xh/hoist/core';
import {HoistModel, managed, TaskObserver, XH} from '@xh/hoist/core';
import {Icon} from '@xh/hoist/icon';
import {bindable, observableRef, runInAction} from '@xh/hoist/mobx';

interface Check {
    name: string;
    expected: string;
    run: () => Promise<string>;
}

/**
 * Runs requests with and without the API key that `AuthenticationService` accepts as a bearer token
 * for `@Stateless` controllers and endpoints, and compares each outcome with the expected one. Requests use the browser's own `fetch`
 * and `WebSocket`, not `XH.fetch`, to control exactly which credentials each one sends.
 */
export class StatelessTestModel extends HoistModel {
    @bindable accessor apiKey: string = null;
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
        const {apiKey, username} = await XH.fetchJson({url: 'statelessTest/config'});
        runInAction(() => {
            this.apiKey = apiKey;
            this.apiUser = username;
        });
    }

    async runChecksAsync() {
        const {gridModel} = this;
        gridModel.clear();
        await this.runAllAsync().linkTo(this.runTask);
    }

    //------------------------
    // Implementation
    //------------------------
    private async runAllAsync() {
        for (const {name, expected, run} of this.createChecks()) {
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

    private createChecks(): Check[] {
        const {apiKey, apiUser} = this,
            sessionUser = XH.getUsername(),
            badKey = `${apiKey}-bad`,
            whoamiAs = (user: string) => `200 as ${user}, async ${user}`;

        return [
            {
                name: 'Key → stateless controller',
                expected: whoamiAs(apiUser),
                run: () => this.httpAsync('statelessApiTest/whoami', {key: apiKey})
            },
            {
                name: 'Key + session cookie → stateless controller',
                expected: whoamiAs(apiUser),
                run: () => this.httpAsync('statelessApiTest/whoami', {key: apiKey, cookie: true})
            },
            {
                name: 'Session cookie → session controller, session unchanged',
                expected: whoamiAs(sessionUser),
                run: () => this.httpAsync('statelessTest/whoami', {cookie: true})
            },
            {
                name: 'Bad key → stateless controller',
                expected: '401',
                run: () => this.httpAsync('statelessApiTest/whoami', {key: badKey})
            },
            {
                name: 'Session cookie → stateless controller',
                expected: '401',
                run: () => this.httpAsync('statelessApiTest/whoami', {cookie: true})
            },
            {
                name: 'Key → session controller (key ignored)',
                expected: '401',
                run: () => this.httpAsync('statelessTest/whoami', {key: apiKey})
            },
            {
                name: 'Key + session cookie → session controller (key ignored)',
                expected: whoamiAs(sessionUser),
                run: () => this.httpAsync('statelessTest/whoami', {key: apiKey, cookie: true})
            },
            {
                name: 'Key → stateless action that logs out',
                expected: '500',
                run: () => this.httpAsync('statelessApiTest/logout', {key: apiKey})
            },
            {
                name: 'Key → stateless socket',
                expected: `open: ${apiUser}: ping`,
                run: () => this.socketAsync('statelessEchoSocket', apiKey)
            },
            {
                name: 'Session cookie → stateless socket',
                expected: 'refused',
                run: () => this.socketAsync('statelessEchoSocket', null)
            },
            {
                name: 'Bad key → stateless socket',
                expected: 'refused',
                run: () => this.socketAsync('statelessEchoSocket', badKey)
            },
            {
                name: 'Key + session cookie → session socket (key ignored)',
                expected: `open: ${sessionUser}: ping`,
                run: () => this.socketAsync('echoSocket', apiKey)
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

    /** Browsers can't set headers on a handshake, so the key goes in the `apiKey` param. */
    private socketAsync(path: string, key: string): Promise<string> {
        const url = `${XH.baseUrl}${path}` + (key ? `?apiKey=${encodeURIComponent(key)}` : '');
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
