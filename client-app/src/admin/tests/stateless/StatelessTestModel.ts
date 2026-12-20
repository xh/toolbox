import {GridModel} from '@xh/hoist/cmp/grid';
import {HoistModel, managed, XH} from '@xh/hoist/core';
import {Icon} from '@xh/hoist/icon';
import type {AuthModel} from '../../../core/AuthModel';

/**
 * Calls a `@Stateless` controller with and without a stateless token and the session cookie, to show
 * that Hoist authenticates it from the token alone and never from the session. The token is the
 * user's ID token, sent in a header that the app's own requests do not use.
 */
export class StatelessTestModel extends HoistModel {
    @managed gridModel: GridModel;

    constructor() {
        super();
        this.gridModel = new GridModel({
            emptyText: 'Run the checks to call the @Stateless controller.',
            columns: [
                {
                    field: 'passed',
                    headerName: '',
                    width: 40,
                    align: 'center',
                    renderer: v =>
                        v ? Icon.checkCircle({intent: 'success'}) : Icon.xCircle({intent: 'danger'})
                },
                {field: 'check', flex: 1},
                {field: 'expected', width: 220},
                {field: 'actual', width: 360}
            ]
        });
    }

    override async doLoadAsync() {
        const token = await this.getTokenAsync(),
            checks = [
                await this.checkAsync('Token, no cookie', {token}, r =>
                    r.status === 200 && !r.body.hasSession ? null : '200, with no session'
                ),
                await this.checkAsync('Token and session cookie', {token, cookie: true}, r =>
                    r.status === 200 ? null : '200'
                ),
                await this.checkAsync('Session cookie, no token', {cookie: true}, r =>
                    r.status === 401 ? null : '401'
                ),
                await this.checkAsync('Bad token', {token: 'bad'}, r =>
                    r.status === 401 ? null : '401'
                ),
                await this.checkInstancesAsync(token)
            ];
        this.gridModel.loadData(checks.map((it, idx) => ({id: idx, ...it})));
    }

    //------------------------
    // Implementation
    //------------------------
    private async checkAsync(
        check: string,
        opts: {token?: string; cookie?: boolean},
        failure: (r: CallResult) => string
    ) {
        const r = await this.callAsync(opts),
            expected = failure(r);
        return {check, passed: !expected, expected: expected ?? 'as expected', actual: format(r)};
    }

    private async checkInstancesAsync(token: string) {
        const results = await Promise.all([...Array(10)].map(() => this.callAsync({token}))),
            instances = new Set(results.map(r => r.body?.instance));
        return {
            check: 'Ten calls with the token',
            passed: results.every(r => r.status === 200),
            expected: 'all 200, on any instance',
            actual: `instances: ${[...instances].join(', ')}`
        };
    }

    private async callAsync({
        token,
        cookie
    }: {
        token?: string;
        cookie?: boolean;
    }): Promise<CallResult> {
        const resp = await fetch(XH.baseUrl + 'statelessTest/whoAmI', {
            headers: token ? {'X-Stateless-Token': token} : {},
            credentials: cookie ? 'include' : 'omit'
        });
        return {status: resp.status, body: resp.ok ? await resp.json() : null};
    }

    private async getTokenAsync(): Promise<string> {
        const {client} = XH.authModel as AuthModel;
        return client ? (await client.getIdTokenAsync()).value : null;
    }
}

interface CallResult {
    status: number;
    body: {username: string; hasSession: boolean; instance: string};
}

function format({status, body}: CallResult): string {
    return body
        ? `${status}, ${body.username}, session: ${body.hasSession}, ${body.instance}`
        : `${status}`;
}
