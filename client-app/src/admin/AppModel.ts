import {AppModel as HoistAdminAppModel} from '@xh/hoist/admin/AppModel';
import type {TabConfig, TabSwitcherConfig} from '@xh/hoist/cmp/tab';
import type {InitContext} from '@xh/hoist/core';
import {XH} from '@xh/hoist/core';
import {ViewManagerModel} from '@xh/hoist/cmp/viewmanager';
import {Icon} from '@xh/hoist/icon';
import {PortfolioService} from '../core/svc/PortfolioService';
import {asyncLoopTestPanel} from './tests/asyncLoops/AsyncLoopTestPanel';
import {columnChooserTestPanel} from './tests/columnChooser/ColumnChooserTestPanel';
import {storeColumnFilterTestPanel} from './tests/columnFilters/store/StoreColumnFilterTestPanel';
import {viewColumnFilterTestPanel} from './tests/columnFilters/view/ViewColumnFilterTestPanel';
import {cubeTestPanel} from './tests/cube/CubeTestPanel';
import {cubeGridTestPanel} from './tests/cubegrid/CubeGridTestPanel';
import {cubePerfMatrixTestPanel} from './tests/cubegrid/CubePerfMatrixTestPanel';
import {pivotInspectTestPanel} from './tests/cubegrid/PivotInspectTestPanel';
import {pivotViewTestPanel} from './tests/cubegrid/PivotViewTestPanel';
import {dataViewTestPanel} from './tests/dataview/DataViewTestPanel';
import {emailTestPanel} from './tests/email/EmailTestPanel';
import {fetchApiTestPanel} from './tests/fetch/FetchApiTestPanel';
import {formatterParityTestPanel} from './tests/gridFormatterParity/FormatterParityTestPanel';
import {gridTestPanel} from './tests/grids/GridTestPanel';
import {gridScrollingTestPanel} from './tests/gridScrolling/GridScrollingTestPanel';
import {localDateTestPanel} from './tests/localDate/LocalDateTestPanel';
import {panelResizingTestPanel} from './tests/panels/PanelResizingTestPanel';
import {selectTestPanel} from './tests/select/SelectTestPanel';
import {statelessTestPanel} from './tests/stateless/StatelessTestPanel';
import {viewManagerTestPanel} from './tests/viewmanager/ViewManagerTestPanel';
import {echoSocketTestPanel} from './tests/websocket/EchoSocketTestPanel';
import {subscriptionsTestPanel} from './tests/websocket/SubscriptionsTestPanel';

export class AppModel extends HoistAdminAppModel {
    static instance: AppModel;

    override async initAsync(ctx: InitContext) {
        await super.initAsync(ctx);
        await XH.installServicesAsync([PortfolioService], ctx);
    }

    //------------------------
    // Overrides
    //------------------------
    override getTabRoutes() {
        return [
            ...super.getTabRoutes(),
            {
                name: 'tests',
                path: '/tests',
                children: [
                    {name: 'grid', path: '/grid'},
                    {name: 'dataView', path: '/dataView'},
                    {name: 'gridScrolling', path: '/gridScrolling'},
                    {name: 'gridFormatterParity', path: '/gridFormatterParity'},
                    {name: 'storeColumnFilters', path: '/storeColumnFilters'},
                    {name: 'viewColumnFilters', path: '/viewColumnFilters'},
                    {name: 'columnChooser', path: '/columnChooser'},
                    {name: 'cubeGrid', path: '/cubeGrid'},
                    {name: 'cube', path: '/cube'},
                    {name: 'cubePerfMatrix', path: '/cubePerfMatrix'},
                    {name: 'pivotView', path: '/pivotView'},
                    {name: 'pivotInspect', path: '/pivotInspect'},
                    {name: 'email', path: '/email'},
                    {name: 'fetchAPI', path: '/fetchAPI'},
                    {name: 'webSockets', path: '/webSockets'},
                    {name: 'echoSocket', path: '/echoSocket'},
                    {name: 'asyncLoop', path: '/asyncLoop'},
                    {name: 'localDate', path: '/localDate'},
                    {name: 'panelResizing', path: '/panelResizing'},
                    {name: 'select', path: '/select'},
                    {name: 'statelessRequests', path: '/statelessRequests'},
                    {name: 'viewManager', path: '/viewManager'}
                ]
            }
        ];
    }

    override createTabs() {
        // Each group renders under a header in the vertical switcher. Give each tab the same title
        // as its page.
        const gridTabs: TabConfig[] = [
            {
                id: 'grid',
                title: 'Grid Perf',
                content: {
                    loadFn: async () => {
                        await this.initGridTestConfigAsync();
                        return gridTestPanel;
                    }
                }
            },
            {id: 'dataView', title: 'DataView', content: dataViewTestPanel},
            {id: 'gridScrolling', title: 'Grid Scrolling', content: gridScrollingTestPanel},
            {
                id: 'gridFormatterParity',
                title: 'Formatter Parity',
                content: formatterParityTestPanel
            },
            {
                id: 'storeColumnFilters',
                title: 'Store Column Filters',
                content: storeColumnFilterTestPanel
            },
            {
                id: 'viewColumnFilters',
                title: 'View Column Filters',
                content: viewColumnFilterTestPanel
            },
            {id: 'columnChooser', title: 'Column Chooser', content: columnChooserTestPanel}
        ].map(it => ({...it, group: 'grid'}));
        const cubeTabs: TabConfig[] = [
            {id: 'cubeGrid', title: 'CubeGrid', content: cubeGridTestPanel},
            {id: 'cube', title: 'Cube Perf', content: cubeTestPanel},
            {id: 'cubePerfMatrix', title: 'Cube Perf Matrix', content: cubePerfMatrixTestPanel},
            {id: 'pivotView', title: 'Pivot View', content: pivotViewTestPanel},
            {id: 'pivotInspect', title: 'Pivot Inspect', content: pivotInspectTestPanel}
        ].map(it => ({...it, group: 'cube'}));
        const webSocketTabs: TabConfig[] = [
            {id: 'echoSocket', title: 'Echo Socket', content: echoSocketTestPanel},
            {id: 'webSockets', title: 'Subscriptions', content: subscriptionsTestPanel}
        ].map(it => ({...it, group: 'webSocket'}));
        const otherTabs: TabConfig[] = [
            {id: 'asyncLoop', title: 'Async Loops', content: asyncLoopTestPanel},
            {id: 'email', title: 'Email', content: emailTestPanel},
            {id: 'fetchAPI', title: 'Fetch API', content: fetchApiTestPanel},
            {id: 'localDate', title: 'LocalDate API', content: localDateTestPanel},
            {id: 'panelResizing', title: 'Panel Resizing', content: panelResizingTestPanel},
            {id: 'select', title: 'Select', content: selectTestPanel},
            {id: 'statelessRequests', title: 'Stateless Requests', content: statelessTestPanel},
            {id: 'viewManager', title: 'ViewManager', content: viewManagerTestPanel}
        ].map(it => ({...it, group: 'other'}));
        const switcher: TabSwitcherConfig = {
            mode: 'static',
            groups: [
                {key: 'grid', title: 'Grid'},
                {key: 'cube', title: 'Cube/CubeGrid'},
                {key: 'webSocket', title: 'WebSockets'},
                {key: 'other', title: 'Other'}
            ]
        };
        return [
            ...super.createTabs(),
            {
                id: 'tests',
                icon: Icon.stopwatch(),
                content: {
                    switcher,
                    tabs: [...gridTabs, ...cubeTabs, ...webSocketTabs, ...otherTabs]
                }
            }
        ] as TabConfig[];
    }

    //------------------------
    // Implementation
    //------------------------
    // The Grid test tab needs its view manager before its model is created.
    private async initGridTestConfigAsync() {
        this.viewManagerModels.gridTestConfig ??= await ViewManagerModel.createAsync({
            type: 'gridTestConfig',
            typeDisplayName: 'config',
            // Benchmark configs should only change when explicitly saved - a silent auto-save
            // would quietly re-baseline a config mid-comparison.
            enableAutoSave: false
        });
    }
}
