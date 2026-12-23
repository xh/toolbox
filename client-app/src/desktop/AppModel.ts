import {box, span, vbox} from '@xh/hoist/cmp/layout';
import type {TabConfig, TabSwitcherConfig} from '@xh/hoist/cmp/tab';
import {TabContainerModel} from '@xh/hoist/cmp/tab';
import type {InitContext, LoadSpec} from '@xh/hoist/core';
import {managed, XH} from '@xh/hoist/core';
import {
    autoRefreshAppOption,
    sizingModeAppOption,
    themeAppOption
} from '@xh/hoist/desktop/cmp/appOption';
import {radioCardInput} from '@xh/hoist/desktop/cmp/input';
import {switchInput} from '@xh/hoist/cmp/input';
import {lazyContent} from '@xh/hoist/cmp/lazy';
import {fmtDateTimeSec} from '@xh/hoist/format';
import {Icon} from '@xh/hoist/icon';
import {runInAction} from '@xh/hoist/mobx';
import type {ReactElement} from 'react';
import {isEmpty, isEqual} from 'lodash';
import {BaseAppModel} from '../BaseAppModel';
import {DocService} from '../core/svc/DocService';
import {GitHubService} from '../core/svc/GitHubService';
import {PortfolioService} from '../core/svc/PortfolioService';
import {chatKitRoutes, chatKitTab} from './tabs/chatkit/ChatKitTab';
import {homeTab} from './tabs/home/HomeTab';
import {ThemeTintModel} from './tabs/system/theme/ThemeTintModel';

// Tab-level stylesheets, previously carried as side-effect imports by the `tabs/grids`
// and `tabs/layout` barrels. This file was those barrels' only consumer, so importing
// them here preserves the prior load behavior exactly.
import './tabs/grids/GridsTab.scss';
import './tabs/layout/LayoutTab.scss';
import {githubIcon} from '../core/Icons';

// Tab content other than the Home tab. Each loads from its own chunk when its tab is first shown,
// keeping its code - and any library only it imports - out of the app's initial bundle.
const categoryChartPanel = lazyContent(
        () => import('./tabs/components/charts/CategoryChartPanel'),
        'categoryChartPanel'
    ),
    gridTreeMapPanel = lazyContent(
        () => import('./tabs/components/charts/GridTreeMapPanel'),
        'gridTreeMapPanel'
    ),
    lineChartPanel = lazyContent(
        () => import('./tabs/components/charts/LineChartPanel'),
        'lineChartPanel'
    ),
    ohlcChartPanel = lazyContent(
        () => import('./tabs/components/charts/OHLCChartPanel'),
        'ohlcChartPanel'
    ),
    simpleTreeMapPanel = lazyContent(
        () => import('./tabs/components/charts/SimpleTreeMapPanel'),
        'simpleTreeMapPanel'
    ),
    splitTreeMapPanel = lazyContent(
        () => import('./tabs/components/charts/SplitTreeMapPanel'),
        'splitTreeMapPanel'
    ),
    timeSeriesChartPanel = lazyContent(
        () => import('./tabs/components/charts/TimeSeriesChartPanel'),
        'timeSeriesChartPanel'
    ),
    xyChartPanel = lazyContent(
        () => import('./tabs/components/charts/XYChartPanel'),
        'xyChartPanel'
    ),
    docsTab = lazyContent(() => import('./tabs/docs/DocsTab'), 'docsTab'),
    examplesTab = lazyContent(() => import('./tabs/examples/ExamplesTab'), 'examplesTab'),
    buttonGroupInputPanel = lazyContent(
        () => import('./tabs/forms/inputs/ButtonGroupInputPanel'),
        'buttonGroupInputPanel'
    ),
    codeInputsPanel = lazyContent(
        () => import('./tabs/forms/inputs/CodeInputsPanel'),
        'codeInputsPanel'
    ),
    dateInputPanel = lazyContent(
        () => import('./tabs/forms/inputs/DateInputPanel'),
        'dateInputPanel'
    ),
    dateRangePickerPanel = lazyContent(
        () => import('./tabs/components/choosers/DateRangePickerPanel'),
        'dateRangePickerPanel'
    ),
    fileChooserPanel = lazyContent(
        () => import('./tabs/components/choosers/FileChooserPanel'),
        'fileChooserPanel'
    ),
    formFieldItemsPanel = lazyContent(
        () => import('./tabs/forms/FormFieldItemsPanel'),
        'formFieldItemsPanel'
    ),
    formPanel = lazyContent(() => import('./tabs/forms/FormPanel'), 'formPanel'),
    inputsIndexPanel = lazyContent(
        () => import('./tabs/forms/inputs/InputsIndexPanel'),
        'inputsIndexPanel'
    ),
    iconPickerPanel = lazyContent(
        () => import('./tabs/forms/inputs/IconPickerPanel'),
        'iconPickerPanel'
    ),
    intentInputPanel = lazyContent(
        () => import('./tabs/forms/inputs/IntentInputPanel'),
        'intentInputPanel'
    ),
    colorInputPanel = lazyContent(
        () => import('./tabs/forms/inputs/ColorInputPanel'),
        'colorInputPanel'
    ),
    leftRightChooserPanel = lazyContent(
        () => import('./tabs/components/choosers/LeftRightChooserPanel'),
        'leftRightChooserPanel'
    ),
    numberInputPanel = lazyContent(
        () => import('./tabs/forms/inputs/NumberInputPanel'),
        'numberInputPanel'
    ),
    pickerPanel = lazyContent(() => import('./tabs/forms/inputs/PickerPanel'), 'pickerPanel'),
    radioCardInputPanel = lazyContent(
        () => import('./tabs/forms/inputs/RadioCardInputPanel'),
        'radioCardInputPanel'
    ),
    radioInputPanel = lazyContent(
        () => import('./tabs/forms/inputs/RadioInputPanel'),
        'radioInputPanel'
    ),
    segmentedControlPanel = lazyContent(
        () => import('./tabs/forms/inputs/SegmentedControlPanel'),
        'segmentedControlPanel'
    ),
    selectPanel = lazyContent(() => import('./tabs/forms/inputs/SelectPanel'), 'selectPanel'),
    sliderPanel = lazyContent(() => import('./tabs/forms/inputs/SliderPanel'), 'sliderPanel'),
    textAreaPanel = lazyContent(() => import('./tabs/forms/inputs/TextAreaPanel'), 'textAreaPanel'),
    textInputPanel = lazyContent(
        () => import('./tabs/forms/inputs/TextInputPanel'),
        'textInputPanel'
    ),
    togglesPanel = lazyContent(() => import('./tabs/forms/inputs/TogglesPanel'), 'togglesPanel'),
    toolbarFormPanel = lazyContent(
        () => import('./tabs/forms/ToolbarFormPanel'),
        'toolbarFormPanel'
    ),
    formFieldLabPanel = lazyContent(
        () => import('./tabs/forms/FormFieldLabPanel'),
        'formFieldLabPanel'
    ),
    agGridView = lazyContent(() => import('./tabs/grids/AgGridView'), 'agGridView'),
    columnChooserPanel = lazyContent(
        () => import('./tabs/grids/ColumnChooserPanel'),
        'columnChooserPanel'
    ),
    columnFilteringPanel = lazyContent(
        () => import('./tabs/grids/ColumnFilteringPanel'),
        'columnFilteringPanel'
    ),
    filterChooserPanel = lazyContent(
        () => import('./tabs/grids/FilterChooserPanel'),
        'filterChooserPanel'
    ),
    gridFindFieldPanel = lazyContent(
        () => import('./tabs/grids/GridFindFieldPanel'),
        'gridFindFieldPanel'
    ),
    groupingChooserPanel = lazyContent(
        () => import('./tabs/grids/GroupingChooserPanel'),
        'groupingChooserPanel'
    ),
    storeFilterFieldPanel = lazyContent(
        () => import('./tabs/grids/StoreFilterFieldPanel'),
        'storeFilterFieldPanel'
    ),
    columnGroupsGridPanel = lazyContent(
        () => import('./tabs/grids/ColumnGroupsGridPanel'),
        'columnGroupsGridPanel'
    ),
    dataViewPanel = lazyContent(() => import('./tabs/grids/DataViewPanel'), 'dataViewPanel'),
    inlineEditingPanel = lazyContent(
        () => import('./tabs/grids/InlineEditingPanel'),
        'inlineEditingPanel'
    ),
    restGridPanel = lazyContent(() => import('./tabs/grids/RestGridPanel'), 'restGridPanel'),
    standardGridPanel = lazyContent(
        () => import('./tabs/grids/StandardGridPanel'),
        'standardGridPanel'
    ),
    treeGridPanel = lazyContent(() => import('./tabs/grids/TreeGridPanel'), 'treeGridPanel'),
    selectionPanel = lazyContent(() => import('./tabs/grids/SelectionPanel'), 'selectionPanel'),
    treeGridWithCheckboxPanel = lazyContent(
        () => import('./tabs/grids/TreeGridWithCheckboxPanel'),
        'treeGridWithCheckboxPanel'
    ),
    gridExportPanel = lazyContent(() => import('./tabs/grids/GridExportPanel'), 'gridExportPanel'),
    cubeAggregatorsPanel = lazyContent(
        () => import('./tabs/grids/CubeAggregatorsPanel'),
        'cubeAggregatorsPanel'
    ),
    cubeGridPanel = lazyContent(() => import('./tabs/grids/CubeGridPanel'), 'cubeGridPanel'),
    cubePerformancePanel = lazyContent(
        () => import('./tabs/grids/CubePerformancePanel'),
        'cubePerformancePanel'
    ),
    zoneGridPanel = lazyContent(() => import('./tabs/grids/ZoneGridPanel'), 'zoneGridPanel'),
    cardPanel = lazyContent(() => import('./tabs/layout/CardPanel'), 'cardPanel'),
    dashCanvasPanel = lazyContent(
        () => import('./tabs/layout/dashCanvas/DashCanvasPanel'),
        'dashCanvasPanel'
    ),
    boxContainerPanel = lazyContent(
        () => import('./tabs/layout/BoxContainerPanel'),
        'boxContainerPanel'
    ),
    dashContainerPanel = lazyContent(
        () => import('./tabs/layout/dashContainer/DashContainerPanel'),
        'dashContainerPanel'
    ),
    dockContainerPanel = lazyContent(
        () => import('./tabs/layout/DockContainerPanel'),
        'dockContainerPanel'
    ),
    dialogPanel = lazyContent(() => import('./tabs/layout/DialogPanel'), 'dialogPanel'),
    drawerPanel = lazyContent(() => import('./tabs/layout/DrawerPanel'), 'drawerPanel'),
    tabPanelContainerPanel = lazyContent(
        () => import('./tabs/layout/tabContainer/TabPanelContainerPanel'),
        'tabPanelContainerPanel'
    ),
    tileFrameContainerPanel = lazyContent(
        () => import('./tabs/layout/TileFrameContainerPanel'),
        'tileFrameContainerPanel'
    ),
    mobileTab = lazyContent(() => import('./tabs/mobile/MobileTab'), 'mobileTab'),
    appNotificationsPanel = lazyContent(
        () => import('./tabs/system/UpdatesIdlePanel'),
        'appNotificationsPanel'
    ),
    appOptionsPanel = lazyContent(() => import('./tabs/system/AppOptionsPanel'), 'appOptionsPanel'),
    bannersPanel = lazyContent(() => import('./tabs/system/dialogs/BannersPanel'), 'bannersPanel'),
    messagesPanel = lazyContent(
        () => import('./tabs/system/dialogs/MessagesPanel'),
        'messagesPanel'
    ),
    toastPanel = lazyContent(() => import('./tabs/system/dialogs/ToastPanel'), 'toastPanel'),
    badgePanel = lazyContent(() => import('./tabs/components/general/BadgePanel'), 'badgePanel'),
    buttonsPanel = lazyContent(
        () => import('./tabs/components/general/ButtonsPanel'),
        'buttonsPanel'
    ),
    calloutPanel = lazyContent(
        () => import('./tabs/components/general/CalloutPanel'),
        'calloutPanel'
    ),
    chipPanel = lazyContent(() => import('./tabs/components/general/ChipPanel'), 'chipPanel'),
    textPanel = lazyContent(() => import('./tabs/components/general/TextPanel'), 'textPanel'),
    clockPanel = lazyContent(() => import('./tabs/components/general/ClockPanel'), 'clockPanel'),
    customPackagePanel = lazyContent(
        () => import('./tabs/system/CustomPackagePanel'),
        'customPackagePanel'
    ),
    dateFormatsPanel = lazyContent(
        () => import('./tabs/system/formats/DateFormatsPanel'),
        'dateFormatsPanel'
    ),
    errorMessagePanel = lazyContent(
        () => import('./tabs/components/general/ErrorMessagePanel'),
        'errorMessagePanel'
    ),
    exceptionHandlerPanel = lazyContent(
        () => import('./tabs/system/exceptions/ExceptionHandlerPanel'),
        'exceptionHandlerPanel'
    ),
    iconsPanel = lazyContent(() => import('./tabs/components/general/IconsPanel'), 'iconsPanel'),
    inspectorPanel = lazyContent(() => import('./tabs/system/InspectorPanel'), 'inspectorPanel'),
    jsxPanel = lazyContent(() => import('./tabs/system/JsxPanel'), 'jsxPanel'),
    markdownPanel = lazyContent(
        () => import('./tabs/components/general/MarkdownPanel'),
        'markdownPanel'
    ),
    numberFormatsPanel = lazyContent(
        () => import('./tabs/system/formats/NumberFormatsPanel'),
        'numberFormatsPanel'
    ),
    pdfViewerPanel = lazyContent(
        () => import('./tabs/components/general/PdfViewerPanel'),
        'pdfViewerPanel'
    ),
    pinPadPanel = lazyContent(() => import('./tabs/components/general/PinPadPanel'), 'pinPadPanel'),
    placeholderPanel = lazyContent(
        () => import('./tabs/components/general/PlaceholderPanel'),
        'placeholderPanel'
    ),
    progressBarPanel = lazyContent(
        () => import('./tabs/components/general/ProgressBarPanel'),
        'progressBarPanel'
    ),
    propertyTablePanel = lazyContent(
        () => import('./tabs/components/general/PropertyTablePanel'),
        'propertyTablePanel'
    ),
    separatorPanel = lazyContent(
        () => import('./tabs/components/general/SeparatorPanel'),
        'separatorPanel'
    ),
    sortableListPanel = lazyContent(
        () => import('./tabs/components/general/SortableListPanel'),
        'sortableListPanel'
    ),
    sparklinePanel = lazyContent(
        () => import('./tabs/components/general/SparklinePanel'),
        'sparklinePanel'
    ),
    statCardPanel = lazyContent(
        () => import('./tabs/components/general/StatCardPanel'),
        'statCardPanel'
    ),
    viewManagerPanel = lazyContent(
        () => import('./tabs/components/general/ViewManagerPanel'),
        'viewManagerPanel'
    ),
    relativeTimestampPanel = lazyContent(
        () => import('./tabs/components/general/relativetimestamp/RelativeTimestampPanel'),
        'relativeTimestampPanel'
    ),
    simpleRoutingPanel = lazyContent(
        () => import('./tabs/system/routing/SimpleRoutingPanel'),
        'simpleRoutingPanel'
    ),
    colorsPanel = lazyContent(() => import('./tabs/system/colors/ColorsPanel'), 'colorsPanel'),
    themePanel = lazyContent(() => import('./tabs/system/theme/ThemePanel'), 'themePanel'),
    bannerPanel = lazyContent(() => import('./tabs/layout/panels/BannerPanel'), 'bannerPanel'),
    basicPanel = lazyContent(() => import('./tabs/layout/panels/BasicPanel'), 'basicPanel'),
    loadingIndicatorPanel = lazyContent(
        () => import('./tabs/layout/panels/LoadingIndicatorPanel'),
        'loadingIndicatorPanel'
    ),
    maskPanel = lazyContent(() => import('./tabs/layout/panels/MaskPanel'), 'maskPanel'),
    panelSizingPanel = lazyContent(
        () => import('./tabs/layout/panels/PanelSizingPanel'),
        'panelSizingPanel'
    ),
    toolbarPanel = lazyContent(() => import('./tabs/layout/panels/ToolbarPanel'), 'toolbarPanel');

export class AppModel extends BaseAppModel {
    /** Singleton instance reference - installed by XH upon init. */
    static instance: AppModel;

    /** Theme seed adjustments from the System > Theme demo, applied app-wide. */
    @managed
    themeTintModel = new ThemeTintModel();

    @managed
    tabModel: TabContainerModel = this.createTabContainerModel();

    override async initAsync(ctx: InitContext) {
        await super.initAsync(ctx);
        this.applyFont(XH.getPref('font'));
        await XH.installServicesAsync([DocService, GitHubService, PortfolioService], ctx);

        // Demo app-specific handling of EnvironmentService.serverVersion observable.
        this.addReaction({
            track: () => [XH.environmentService.serverVersion, XH.environmentService.serverBuild],
            run: ([serverVersion, serverBuild]) => {
                XH.toast({
                    message: `A new version of Toolbox has been deployed to the server with version ${serverVersion} and build ${serverBuild}.`
                });
            }
        });
    }

    override async doLoadAsync(loadSpec: LoadSpec) {
        await XH.gitHubService.loadAsync(loadSpec);
    }

    goHome() {
        this.tabModel.activateTab('home');
    }

    override getAppOptions() {
        return [
            // Theme, Font, and Grid sizing render as preview cards, then the compact switches.
            themeAppOption(),
            {
                name: 'font',
                refreshRequired: false,
                valueGetter: () => XH.getPref('font'),
                valueSetter: v => {
                    XH.setPref('font', v);
                    this.applyFont(v);
                },
                formField: {
                    label: 'Font',
                    children: radioCardInput({
                        options: [
                            {
                                value: 'IBM Plex Sans',
                                label: 'IBM Plex',
                                preview: this.fontSwatch('IBM Plex Sans')
                            },
                            {value: 'Inter', label: 'Inter', preview: this.fontSwatch('Inter')}
                        ]
                    })
                }
            },
            sizingModeAppOption(),
            autoRefreshAppOption(),
            {
                name: 'appMenuButtonWithUserProfile',
                valueSetter: v => {
                    runInAction(() => (this.renderWithUserProfile = v));
                    XH.setPref('appMenuButtonWithUserProfile', v);
                },
                valueGetter: () => XH.getPref('appMenuButtonWithUserProfile'),
                formField: {
                    label: 'Profile pic menu',
                    info: 'Render the App Menu button using your profile pic',
                    children: switchInput()
                }
            }
        ];
    }

    /**
     * Apply the saved font preference by toggling the body class that activates IBM Plex Sans;
     * its absence falls back to Hoist's default Inter. See `tbox-font--plex` in App.scss.
     */
    private applyFont(font: string) {
        document.body.classList.toggle('tbox-font--plex', font === 'IBM Plex Sans');
    }

    /** A live type specimen rendered in the given face, used as a font-choice card preview. */
    private fontSwatch(font: 'IBM Plex Sans' | 'Inter'): ReactElement {
        const isPlex = font === 'IBM Plex Sans';
        return vbox({
            className: 'tbox-font-swatch',
            style: {
                fontFamily: isPlex
                    ? "'IBM Plex Sans', system-ui, sans-serif"
                    : 'InterVariable, system-ui, sans-serif',
                fontFeatureSettings: isPlex ? "'zero', 'ss01'" : 'normal'
            },
            children: [
                box({className: 'tbox-font-swatch__big', children: 'Aa'}),
                box({className: 'tbox-font-swatch__small', children: '0123'})
            ]
        });
    }

    override getRoutes() {
        // Child routes for the TabContainer example's nested people/places/things containers.
        const simpleTabRoutes = () =>
                ['people', 'places', 'things'].map(name => ({name, path: `/${name}`})),
            groupedTabRoutes = () =>
                ['overview', 'staff', 'customers', 'offices', 'warehouses', 'settings'].map(
                    name => ({
                        name,
                        path: `/${name}`
                    })
                );

        return [
            {
                name: 'default',
                path: '/app',
                children: [
                    {
                        name: 'home',
                        path: '/home'
                    },
                    {
                        name: 'layout',
                        path: '/layout',
                        children: [
                            {name: 'intro', path: '/intro'},
                            {name: 'toolbars', path: '/toolbars'},
                            {name: 'sizing', path: '/sizing'},
                            {name: 'mask', path: '/mask'},
                            {name: 'loadingIndicator', path: '/loadingIndicator'},
                            {name: 'banner', path: '/banner'},
                            {name: 'box', path: '/box'},
                            {name: 'card', path: '/card'},
                            {
                                name: 'tabPanel',
                                path: '/tabPanel',
                                children: [
                                    {name: 'top', path: '/top'},
                                    {name: 'bottom', path: '/bottom', children: simpleTabRoutes()},
                                    {name: 'left', path: '/left', children: groupedTabRoutes()},
                                    {name: 'right', path: '/right', children: groupedTabRoutes()},
                                    {name: 'custom', path: '/custom', children: simpleTabRoutes()},
                                    {name: 'state', path: '/state', children: simpleTabRoutes()},
                                    {name: 'dynamic', path: '/dynamic'},
                                    {
                                        name: 'routing',
                                        path: '/routing',
                                        children: [
                                            {name: 'people', path: '/people?item'},
                                            {name: 'places', path: '/places?item'}
                                        ]
                                    },
                                    {name: 'error', path: '/error'}
                                ]
                            },
                            {name: 'dock', path: '/dock'},
                            {name: 'dialog', path: '/dialog'},
                            {name: 'drawer', path: '/drawer'},
                            {name: 'tileFrame', path: '/tileFrame'},
                            {name: 'dashContainer', path: '/dashContainer'},
                            {name: 'dashCanvas', path: '/dashCanvas'}
                        ]
                    },
                    {
                        name: 'grids',
                        path: '/grids',
                        children: [
                            {name: 'standard', path: '/standard'},
                            {name: 'tree', path: '/tree?dims'},
                            {name: 'treeWithCheckBox', path: '/treeWithCheckBox'},
                            {name: 'selection', path: '/selection'},
                            {name: 'groupedRows', path: '/groupedRows'},
                            {name: 'groupedCols', path: '/groupedCols'},
                            {name: 'rest', path: '/rest'},
                            {name: 'inlineEditing', path: '/inlineEditing'},
                            {name: 'columnFiltering', path: '/columnFiltering'},
                            {name: 'gridExport', path: '/gridExport'},
                            {name: 'cubeGrid', path: '/cubeGrid'},
                            {name: 'cubeAggregators', path: '/cubeAggregators'},
                            {name: 'cubePerformance', path: '/cubePerformance'},
                            {name: 'zoneGrid', path: '/zoneGrid'},
                            {name: 'dataview', path: '/dataview'},
                            {name: 'agGrid', path: '/agGrid'},
                            {name: 'columnChooser', path: '/columnChooser'},
                            {name: 'filterChooser', path: '/filterChooser'},
                            {name: 'gridFindField', path: '/gridFindField'},
                            {name: 'groupingChooser', path: '/groupingChooser'},
                            {name: 'storeFilterField', path: '/storeFilterField'}
                        ]
                    },
                    {
                        name: 'forms',
                        path: '/forms',
                        children: [
                            {name: 'form', path: '/form'},
                            {name: 'toolbarForms', path: '/toolbarForms'},
                            {name: 'fieldItems', path: '/fieldItems'},
                            {name: 'formFieldLab', path: '/formFieldLab'},
                            {name: 'inputs', path: '/inputs'},
                            {name: 'textInput', path: '/textInput'},
                            {name: 'textArea', path: '/textArea'},
                            {name: 'numberInput', path: '/numberInput'},
                            {name: 'dateInput', path: '/dateInput'},
                            {name: 'select', path: '/select'},
                            {name: 'picker', path: '/picker'},
                            {name: 'segmentedControl', path: '/segmentedControl'},
                            {name: 'buttonGroupInput', path: '/buttonGroupInput'},
                            {name: 'radioInput', path: '/radioInput'},
                            {name: 'radioCardInput', path: '/radioCardInput'},
                            {name: 'toggles', path: '/toggles'},
                            {name: 'slider', path: '/slider'},
                            {name: 'intentInput', path: '/intentInput'},
                            {name: 'colorInput', path: '/colorInput'},
                            {name: 'iconPicker', path: '/iconPicker'},
                            {name: 'codeInputs', path: '/codeInputs'}
                        ]
                    },
                    {
                        name: 'components',
                        path: '/components',
                        children: [
                            {name: 'ohlc', path: '/ohlc'},
                            {name: 'line', path: '/line'},
                            {name: 'timeSeries', path: '/timeSeries'},
                            {name: 'categoryChart', path: '/categoryChart'},
                            {name: 'xyChart', path: '/xyChart'},
                            {name: 'simpleTreeMap', path: '/simpleTreeMap'},
                            {name: 'gridTreeMap', path: '/gridTreeMap'},
                            {name: 'splitTreeMap', path: '/splitTreeMap'},
                            {name: 'badge', path: '/badge'},
                            {name: 'buttons', path: '/buttons'},
                            {name: 'errorMessage', path: '/errorMessage'},
                            {name: 'icons', path: '/icons'},
                            {name: 'markdown', path: '/markdown'},
                            {name: 'pdfViewer', path: '/pdfViewer'},
                            {name: 'dateRangePicker', path: '/dateRangePicker'},
                            {name: 'leftRightChooser', path: '/leftRightChooser'},
                            {name: 'fileChooser', path: '/fileChooser'},
                            {name: 'clock', path: '/clock'},
                            {name: 'pinPad', path: '/pinPad'},
                            {name: 'timestamp', path: '/timestamp'},
                            {name: 'placeholder', path: '/placeholder'},
                            {name: 'statCard', path: '/statCard'},
                            {name: 'progressBar', path: '/progressBar'},
                            {name: 'propertyTable', path: '/propertyTable'},
                            {name: 'separator', path: '/separator'},
                            {name: 'sortableList', path: '/sortableList'},
                            {name: 'sparkline', path: '/sparkline'},
                            {name: 'callout', path: '/callout'},
                            {name: 'chip', path: '/chip'},
                            {name: 'text', path: '/text'},
                            {name: 'viewManager', path: '/viewManager'}
                        ]
                    },
                    {
                        name: 'mobile',
                        path: '/mobile'
                    },
                    {
                        name: 'system',
                        path: '/system',
                        children: [
                            {name: 'banners', path: '/banners'},
                            {name: 'updatesIdle', path: '/updatesIdle'},
                            {name: 'appOptions', path: '/appOptions'},
                            {name: 'customPackage', path: '/customPackage'},
                            {name: 'exceptionHandler', path: '/exceptionHandler'},
                            {name: 'formatDates', path: '/formatDates'},
                            {name: 'formatNumbers', path: '/formatNumbers'},
                            {name: 'inspector', path: '/inspector'},
                            {name: 'jsx', path: '/jsx'},
                            {name: 'messages', path: '/messages'},
                            {
                                name: 'simpleRouting',
                                path: '/simpleRouting',
                                children: [{name: 'recordId', path: '/:recordId'}]
                            },
                            {name: 'theme', path: '/theme'},
                            {name: 'colors', path: '/colors'},
                            {name: 'toast', path: '/toast'}
                        ]
                    },
                    chatKitRoutes(),
                    {
                        name: 'docs',
                        path: '/docs',
                        children: [{name: 'docRef', path: '/:source/:docId?section'}]
                    },
                    {
                        name: 'examples',
                        path: '/examples'
                    }
                ]
            }
        ];
    }

    override getAboutDialogItems() {
        const lastGitHubCommit = fmtDateTimeSec(
            XH.gitHubService.commitHistories.toolbox?.lastCommitTimestamp
        );
        return [
            ...super.getAboutDialogItems(),
            {
                label: span({
                    style: {display: 'inline-flex', alignItems: 'center', gap: 6},
                    children: [githubIcon(), 'Last Commit']
                }),
                value: lastGitHubCommit,
                omit: !lastGitHubCommit
            }
        ];
    }

    // -------------------------------
    // Implementation
    // -------------------------------
    private createTabContainerModel(): TabContainerModel {
        const switcher: TabSwitcherConfig = {
            mode: 'static',
            extraMenuItems: [
                {
                    text: 'Open Tab in New Window',
                    icon: Icon.openExternal(),
                    actionFn: (_, {tab}) => {
                        const {params} = XH.router.getState();
                        XH.openWindow(
                            window.origin +
                                XH.router.buildPath(tab.containerModel.route + '.' + tab.id, params)
                        );
                    }
                }
            ]
        };
        const tabs: TabConfig[] = [
            {id: 'home', icon: Icon.home(), content: homeTab},
            {
                id: 'grids',
                icon: Icon.grid(),
                content: {
                    switcher: {
                        ...switcher,
                        groups: [
                            {key: 'grid', title: 'Grid'},
                            {key: 'cube', title: 'Cube Grid'},
                            {key: 'variants', title: 'Other Variants'},
                            {key: 'helpers', title: 'Grid Helpers'}
                        ]
                    },
                    tabs: [
                        ...[
                            {id: 'standard', content: standardGridPanel},
                            {id: 'tree', content: treeGridPanel},
                            {
                                id: 'treeWithCheckBox',
                                title: 'Tree w/CheckBox',
                                content: treeGridWithCheckboxPanel
                            },
                            {id: 'selection', content: selectionPanel},
                            {
                                id: 'groupedCols',
                                title: 'Grouped Columns',
                                content: columnGroupsGridPanel
                            },
                            {
                                id: 'columnChooser',
                                title: 'Column Chooser',
                                content: columnChooserPanel
                            },
                            {id: 'columnFiltering', content: columnFilteringPanel},
                            {id: 'inlineEditing', content: inlineEditingPanel},
                            {id: 'gridExport', content: gridExportPanel}
                        ].map(it => ({...it, group: 'grid'})),
                        // CubeGrid over a Cube View - querying, aggregation and streaming updates.
                        ...[
                            {id: 'cubeGrid', title: 'Views', content: cubeGridPanel},
                            {
                                id: 'cubeAggregators',
                                title: 'Aggregators',
                                content: cubeAggregatorsPanel
                            },
                            {
                                id: 'cubePerformance',
                                title: 'Performance',
                                content: cubePerformancePanel
                            }
                        ].map(it => ({...it, group: 'cube'})),
                        // Components built on or around GridModel, each with its own API.
                        ...[
                            {id: 'zoneGrid', title: 'Zone Grid', content: zoneGridPanel},
                            {id: 'dataview', title: 'DataView', content: dataViewPanel},
                            {id: 'rest', title: 'REST Editor', content: restGridPanel},
                            {id: 'agGrid', title: 'AG Grid Wrapper', content: agGridView}
                        ].map(it => ({...it, group: 'variants'})),
                        // Controls that sit beside a grid to filter, group, or search its data.
                        ...[
                            {
                                id: 'filterChooser',
                                title: 'FilterChooser',
                                content: filterChooserPanel
                            },
                            {
                                id: 'gridFindField',
                                title: 'GridFindField',
                                content: gridFindFieldPanel
                            },
                            {
                                id: 'groupingChooser',
                                title: 'GroupingChooser',
                                content: groupingChooserPanel
                            },
                            {
                                id: 'storeFilterField',
                                title: 'StoreFilterField',
                                content: storeFilterFieldPanel
                            }
                        ].map(it => ({...it, group: 'helpers'}))
                    ]
                }
            },
            {
                id: 'layout',
                icon: Icon.layout(),
                content: {
                    switcher: {
                        ...switcher,
                        groups: [
                            {key: 'panels', title: 'Panels'},
                            {key: 'containers', title: 'Containers'},
                            {key: 'dashboards', title: 'Dashboards'}
                        ]
                    },
                    tabs: [
                        ...[
                            {id: 'intro', content: basicPanel},
                            {id: 'toolbars', content: toolbarPanel},
                            {id: 'sizing', content: panelSizingPanel},
                            {id: 'mask', content: maskPanel},
                            {id: 'loadingIndicator', content: loadingIndicatorPanel},
                            {id: 'banner', content: bannerPanel}
                        ].map(it => ({...it, group: 'panels'})),
                        ...[
                            {id: 'box', title: 'Box', content: boxContainerPanel},
                            {id: 'card', title: 'Card', content: cardPanel},
                            {id: 'dialog', title: 'Dialog', content: dialogPanel},
                            {id: 'dock', title: 'DockContainer', content: dockContainerPanel},
                            {id: 'drawer', title: 'Drawer', content: drawerPanel},
                            {
                                id: 'tabPanel',
                                title: 'TabContainer',
                                content: tabPanelContainerPanel
                            },
                            {id: 'tileFrame', title: 'TileFrame', content: tileFrameContainerPanel}
                        ].map(it => ({...it, group: 'containers'})),
                        ...[
                            {
                                id: 'dashContainer',
                                title: 'DashContainer',
                                content: dashContainerPanel
                            },
                            {id: 'dashCanvas', title: 'DashCanvas', content: dashCanvasPanel}
                        ].map(it => ({...it, group: 'dashboards'}))
                    ]
                }
            },
            {
                id: 'forms',
                title: 'Forms + Inputs',
                icon: Icon.edit(),
                content: {
                    switcher: {
                        ...switcher,
                        groups: [
                            {key: 'forms', title: 'Forms'},
                            {key: 'inputs', title: 'Inputs'}
                        ]
                    },
                    // Concepts first, then the Inputs index and one page per input.
                    tabs: [
                        {id: 'form', title: 'FormModel', group: 'forms', content: formPanel},
                        {
                            id: 'toolbarForms',
                            title: 'Forms in Toolbars',
                            group: 'forms',
                            content: toolbarFormPanel
                        },
                        {
                            id: 'fieldItems',
                            title: 'FormField Items',
                            group: 'forms',
                            content: formFieldItemsPanel
                        },
                        {
                            id: 'formFieldLab',
                            title: 'FormField Lab',
                            group: 'forms',
                            excludeFromSwitcher: true,
                            content: formFieldLabPanel
                        },
                        ...[
                            {
                                id: 'inputs',
                                title: 'Overview',
                                content: inputsIndexPanel
                            },
                            {id: 'textInput', title: 'TextInput', content: textInputPanel},
                            {id: 'textArea', title: 'TextArea', content: textAreaPanel},
                            {id: 'numberInput', title: 'NumberInput', content: numberInputPanel},
                            {id: 'dateInput', title: 'DateInput', content: dateInputPanel},
                            {id: 'select', title: 'Select', content: selectPanel},
                            {id: 'picker', title: 'Picker', content: pickerPanel},
                            {
                                id: 'segmentedControl',
                                title: 'SegmentedControl',
                                content: segmentedControlPanel
                            },
                            {
                                id: 'buttonGroupInput',
                                title: 'ButtonGroupInput',
                                content: buttonGroupInputPanel
                            },
                            {id: 'radioInput', title: 'RadioInput', content: radioInputPanel},
                            {
                                id: 'radioCardInput',
                                title: 'RadioCardInput',
                                content: radioCardInputPanel
                            },
                            {id: 'toggles', title: 'Checkbox & Switch', content: togglesPanel},
                            {id: 'slider', title: 'Slider', content: sliderPanel},
                            {id: 'intentInput', title: 'IntentInput', content: intentInputPanel},
                            {id: 'colorInput', title: 'ColorInput', content: colorInputPanel},
                            {id: 'iconPicker', title: 'IconPicker', content: iconPickerPanel},
                            {id: 'codeInputs', title: 'JsonInput & Code', content: codeInputsPanel}
                        ].map(it => ({...it, group: 'inputs'}))
                    ]
                }
            },
            {
                id: 'components',
                icon: Icon.cube(),
                content: {
                    switcher: {
                        ...switcher,
                        groups: [
                            {key: 'general', title: 'General'},
                            {key: 'charts', title: 'Charts'},
                            {key: 'choosers', title: 'Choosers & Pickers'}
                        ]
                    },
                    tabs: [
                        ...[
                            {id: 'badge', content: badgePanel},
                            {id: 'buttons', content: buttonsPanel},
                            {id: 'callout', content: calloutPanel},
                            {id: 'chip', content: chipPanel},
                            {id: 'clock', content: clockPanel},
                            {id: 'errorMessage', title: 'ErrorMessage', content: errorMessagePanel},
                            {id: 'icons', content: iconsPanel},
                            {id: 'markdown', content: markdownPanel},
                            {id: 'pdfViewer', title: 'PdfViewer', content: pdfViewerPanel},
                            {id: 'pinPad', title: 'PIN Pad', content: pinPadPanel},
                            {id: 'placeholder', title: 'Placeholder', content: placeholderPanel},
                            {id: 'progressBar', title: 'ProgressBar', content: progressBarPanel},
                            {
                                id: 'propertyTable',
                                title: 'PropertyTable',
                                content: propertyTablePanel
                            },
                            {id: 'separator', content: separatorPanel},
                            {id: 'sortableList', title: 'SortableList', content: sortableListPanel},
                            {id: 'sparkline', content: sparklinePanel},
                            {id: 'statCard', title: 'StatCard', content: statCardPanel},
                            {id: 'text', content: textPanel},
                            {id: 'timestamp', content: relativeTimestampPanel},
                            {id: 'viewManager', title: 'ViewManager', content: viewManagerPanel}
                        ].map(it => ({...it, group: 'general'})),
                        ...[
                            {id: 'line', content: lineChartPanel},
                            {id: 'ohlc', title: 'OHLC', content: ohlcChartPanel},
                            {id: 'timeSeries', title: 'Time Series', content: timeSeriesChartPanel},
                            {id: 'categoryChart', title: 'Category', content: categoryChartPanel},
                            {id: 'xyChart', title: 'XY (Scatter)', content: xyChartPanel},
                            {id: 'simpleTreeMap', title: 'TreeMap', content: simpleTreeMapPanel},
                            {id: 'gridTreeMap', title: 'Grid TreeMap', content: gridTreeMapPanel},
                            {id: 'splitTreeMap', title: 'Split TreeMap', content: splitTreeMapPanel}
                        ].map(it => ({...it, group: 'charts'})),
                        ...[
                            {
                                id: 'dateRangePicker',
                                title: 'DateRangePicker',
                                content: dateRangePickerPanel
                            },
                            {id: 'fileChooser', title: 'FileChooser', content: fileChooserPanel},
                            {
                                id: 'leftRightChooser',
                                title: 'LeftRightChooser',
                                content: leftRightChooserPanel
                            }
                        ].map(it => ({...it, group: 'choosers'}))
                    ]
                }
            },
            {id: 'mobile', icon: Icon.mobile(), content: mobileTab},
            {
                id: 'system',
                icon: Icon.boxFull(),
                content: {
                    switcher: {
                        ...switcher,
                        groups: [
                            {key: 'concepts', title: 'Concepts'},
                            {key: 'dialogs', title: 'Dialogs & Alerts'},
                            {key: 'format', title: 'Formatting'}
                        ]
                    },
                    tabs: [
                        ...[
                            {id: 'appOptions', title: 'App Options', content: appOptionsPanel},
                            {id: 'customPackage', content: customPackagePanel},
                            {
                                id: 'exceptionHandler',
                                title: 'Exception Handling',
                                content: exceptionHandlerPanel
                            },
                            {id: 'jsx', title: 'Factories vs. JSX', content: jsxPanel},
                            {id: 'inspector', content: inspectorPanel},
                            {id: 'simpleRouting', content: simpleRoutingPanel},
                            {id: 'theme', content: themePanel},
                            {id: 'colors', content: colorsPanel},
                            {
                                id: 'updatesIdle',
                                title: 'Updates & Idle',
                                content: appNotificationsPanel
                            }
                        ].map(it => ({...it, group: 'concepts'})),
                        ...[
                            {id: 'banners', content: bannersPanel},
                            {id: 'messages', content: messagesPanel},
                            {id: 'toast', content: toastPanel}
                        ].map(it => ({...it, group: 'dialogs'})),
                        ...[
                            {id: 'formatDates', content: dateFormatsPanel},
                            {id: 'formatNumbers', content: numberFormatsPanel}
                        ].map(it => ({...it, group: 'format'}))
                    ]
                }
            },
            chatKitTab(switcher),
            {id: 'docs', icon: Icon.book(), content: docsTab},
            {id: 'examples', title: 'Example Apps', icon: Icon.boxFull(), content: examplesTab}
        ];
        // Shared by `initialFavorites` and "Restore Defaults" menu item for consistent reset
        const defaultFavoriteTabIds = tabs.map(it => it.id);

        return new TabContainerModel({
            persistWith: {sessionStorageKey: 'tabStateV2'},
            route: 'default',
            track: true,
            tabs,
            switcher: {
                mode: 'dynamic',
                initialFavorites: defaultFavoriteTabIds,
                extraMenuItems: [
                    ...switcher.extraMenuItems,
                    '-',
                    {
                        text: 'More Tabs...',
                        prepareFn: me => {
                            const tabs = this.tabModel.tabs.filter(
                                ({id}) =>
                                    !this.tabModel.dynamicTabSwitcherModel.visibleTabs.some(
                                        it => it.id === id
                                    )
                            );
                            if (isEmpty(tabs)) {
                                me.hidden = true;
                            } else {
                                me.hidden = false;
                                me.items = tabs.map(tab => ({
                                    text: tab.title,
                                    icon: tab.icon,
                                    actionFn: () => this.tabModel.activateTab(tab)
                                }));
                            }
                        }
                    },
                    {
                        text: 'Restore Default Tabs',
                        icon: Icon.reset(),
                        // Disabled (rather than hidden) at defaults - the item stays discoverable
                        prepareFn: me => {
                            me.disabled = isEqual(
                                this.tabModel.dynamicTabSwitcherModel.favoriteTabIds,
                                defaultFavoriteTabIds
                            );
                        },
                        actionFn: () =>
                            this.tabModel.dynamicTabSwitcherModel.setFavoriteTabIds(
                                defaultFavoriteTabIds
                            )
                    }
                ]
            }
        });
    }
}
