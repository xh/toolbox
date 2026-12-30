import {HoistModel, XH} from '@xh/hoist/core';
import {bindable, bindableRef} from '@xh/hoist/mobx';
import {usStates} from '../../core/data/USStates';

export class SelectPageModel extends HoistModel {
    // Global toggle applied to every select on the page.
    @bindable accessor disabled: boolean = false;

    @bindable accessor region: string = 'California';
    @bindable accessor state: string = null;
    @bindable accessor customer: number = null;
    @bindable accessor tag: string = null;
    @bindableRef accessor states: string[] = ['New York', 'Texas'];
    @bindable accessor city: string = null;

    readonly regionOptions = ['California', 'London', 'Montreal', 'New York'];
    readonly stateOptions = usStates;
    readonly tagOptions = ['Urgent', 'Review', 'Later'];

    async queryCustomersAsync(query: string) {
        const results = await XH.fetchJson({url: 'customer', params: {query}});
        return results.map(it => ({value: it.id, label: it.company}));
    }
}
