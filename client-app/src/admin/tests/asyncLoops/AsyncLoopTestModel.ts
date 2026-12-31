import {HoistModel, managed} from '@xh/hoist/core';
import {fmtDateTime} from '@xh/hoist/format';
import {bindable, computed, observable, runInAction} from '@xh/hoist/mobx';
import {wait} from '@xh/hoist/promise';
import {forEachAsync, Timer, whileAsync} from '@xh/hoist/utils/async';
import {SECONDS} from '@xh/hoist/utils/datetime';
import {withDebug} from '@xh/hoist/utils/js';
import {times} from 'lodash';

/**
 * Test to demonstrate use of {@see whileAsync} and its more common cousin {@see forEachAsync}.
 */
export class AsyncLoopTestModel extends HoistModel {
    @bindable accessor iterations = 1000 * 1000;
    @bindable accessor loopType = 'forEachAsync';
    @bindable accessor refreshInterval = -1;
    @observable accessor lastRunDuration: number = null;

    @managed timer = Timer.create({
        runFn: () => this.refreshAsync(),
        interval: () => this.refreshInterval * SECONDS
    });

    @computed
    get collection() {
        return times(this.iterations, () => ({}));
    }

    override async doLoadAsync(loadSpec) {
        if (loadSpec.loadNumber === 0) return;

        const start = Date.now();
        await wait();
        await this.runLoopAsync();
        runInAction(() => (this.lastRunDuration = Date.now() - start));
    }

    testFn(obj) {
        obj.ignored = this.genRandomObject();
    }

    async runLoopAsync() {
        const {iterations, collection, loopType} = this;

        await withDebug(`Looping ${iterations} times with ${loopType}`, async () => {
            let i = 0;
            switch (loopType) {
                case 'forEachAsync':
                    return forEachAsync(collection, it => {
                        this.testFn(it);
                    });
                case 'whileAsync':
                    return whileAsync(
                        () => i < iterations,
                        () => {
                            this.testFn(collection[i++]);
                        }
                    );
                case 'forEach':
                    collection.forEach(it => {
                        this.testFn(it);
                    });
                    return;
                case 'while':
                    while (i < iterations) {
                        this.testFn(collection[i++]);
                    }
                    return;
            }
        });
    }

    genRandomObject() {
        const x = Math.random(),
            y = Math.random(),
            now = new Date(),
            fmtNow = fmtDateTime(now);

        return {x, y, now, fmtNow};
    }
}
