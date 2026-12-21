import {BaseAppModel} from '../../BaseAppModel';

export const PERSIST_APP = {sessionStorageKey: 'recallsAppState'};

export class AppModel extends BaseAppModel {
    static instance: AppModel;
}
