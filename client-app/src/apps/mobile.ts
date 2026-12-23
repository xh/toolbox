import '../Bootstrap';

import {XH} from '@xh/hoist/core';
import {AppContainer} from '@xh/hoist/mobile/appcontainer';
import {GroupingChooser} from '@xh/hoist/mobile/cmp/grouping';
import {Icon} from '@xh/hoist/icon';
import {AppComponent} from '../mobile/AppComponent';
import {AppModel} from '../mobile/AppModel';
import {AuthModel} from '../core/AuthModel';

GroupingChooser.defaults.icon = Icon.stack();

XH.renderApp({
    clientAppCode: 'mobile',
    clientAppName: 'Toolbox',
    componentClass: AppComponent,
    modelClass: AppModel,
    containerClass: AppContainer,
    authModelClass: AuthModel,
    isMobileApp: true,
    enableLogout: true,
    checkAccess: () => true
});
