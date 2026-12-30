import '../Bootstrap';

import {XH} from '@xh/hoist/core';
import {AppContainer} from '@xh/hoist/desktop/appcontainer';
import {GroupingChooser} from '@xh/hoist/desktop/cmp/grouping';
import {Icon} from '@xh/hoist/icon';
import {AppComponent} from '../examples/portfolio/AppComponent';
import {AppModel} from '../examples/portfolio/AppModel';
import {AuthModel} from '../core/AuthModel';

GroupingChooser.defaults.icon = Icon.stack();

XH.renderApp({
    clientAppCode: 'portfolio',
    clientAppName: 'Portfolio',
    componentClass: AppComponent,
    modelClass: AppModel,
    containerClass: AppContainer,
    authModelClass: AuthModel,
    isMobileApp: false,
    enableLogout: true,
    checkAccess: () => true
});
