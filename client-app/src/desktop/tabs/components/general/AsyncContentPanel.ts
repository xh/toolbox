import {badge} from '@xh/hoist/cmp/badge';
import {button} from '@xh/hoist/cmp/button';
import {asyncContent} from '@xh/hoist/cmp/content';
import {segmentedControl} from '@xh/hoist/desktop/cmp/input';
import {switchInput} from '@xh/hoist/cmp/input';
import {div, hbox, placeholder, pre, vbox} from '@xh/hoist/cmp/layout';
import {mask} from '@xh/hoist/cmp/mask';
import {text} from '@xh/hoist/cmp/text';
import type {Content, HoistProps, LoadSpec} from '@xh/hoist/core';
import {creates, hoistCmp, HoistModel, XH} from '@xh/hoist/core';
import {Icon} from '@xh/hoist/icon';
import {action, bindable, observable, observableRef, runInAction} from '@xh/hoist/mobx';
import {wait} from '@xh/hoist/promise';
import {elementFromContent} from '@xh/hoist/utils/react';
import {groupBy, map, orderBy, sumBy, take} from 'lodash';
import {demoFrame, demoGrid, demoPanel, demoPlayground, demoSection} from '../../../common/Demo';
import {wrapper, wrapperAction, wrapperOption, wrapperOptionGroup} from '../../../common/Wrapper';
import {SectorLimitService} from './asynccontent/SectorLimitService';
import {sectorLimitsView} from './asynccontent/SectorLimitsView';
import './AsyncContentPanel.scss';

type MaskMode = 'default' | 'message' | 'none';

export const asyncContentPanel = hoistCmp.factory({
    displayName: 'AsyncContentPanel',
    model: creates(() => AsyncContentPanelModel),

    render({model}) {
        return wrapper({
            title: 'AsyncContent',
            icon: Icon.cloudDownload(),
            description: [
                '`asyncContent()` creates the `content` of a tab, dash view, dock view or page from',
                'an async function. The function runs when the view first shows. Hoist shows a mask',
                'while it runs, and an error with a Retry button if it fails.',
                '',
                "Use it to load a view's code from its own chunk, or to do other one-time setup",
                'that the rest of the app should not wait for.',
                '',
                'The function runs once and Hoist keeps the result, so load data in a model instead.'
            ],
            links: [
                {
                    url: '$TB/client-app/src/desktop/tabs/components/general/AsyncContentPanel.ts',
                    notes: 'This example.'
                },
                {
                    url: '$HR/cmp/tab/README.md#load-a-tabs-code-on-demand',
                    text: 'Load code on demand',
                    notes: 'Guide, in the Tab package docs.'
                },
                {url: '$HR/cmp/content/AsyncContent.ts', notes: 'Hoist function.'}
            ],
            options: [
                wrapperOptionGroup({
                    label: 'Playground',
                    icon: Icon.experiment(),
                    intent: 'primary',
                    children: [
                        wrapperOption({
                            label: 'Mask',
                            propName: 'AsyncContentOptions.mask',
                            control: segmentedControl({
                                bind: 'maskMode',
                                options: [
                                    {value: 'default', label: 'Default'},
                                    {value: 'message', label: 'Message'},
                                    {value: 'none', label: 'None'}
                                ]
                            })
                        }),
                        wrapperOption({
                            label: 'Added delay',
                            info: 'Stands in for a slow network.',
                            control: segmentedControl({
                                bind: 'delay',
                                options: [
                                    {value: 0, label: 'None'},
                                    {value: 1500, label: '1.5s'},
                                    {value: 4000, label: '4s'}
                                ]
                            })
                        }),
                        wrapperOption({
                            label: 'Fail next load',
                            info: 'Turns off after one failure, so that Retry works.',
                            control: switchInput({bind: 'failNextLoad'})
                        }),
                        wrapperAction({
                            text: 'Load from Scratch',
                            icon: Icon.play(),
                            intent: 'primary',
                            onClick: () => model.loadFromScratch()
                        })
                    ]
                })
            ],
            children: demoPanel({
                children: [
                    demoSection({
                        title: 'Playground',
                        intent: 'primary',
                        children: playground()
                    }),
                    demoSection({
                        title: 'Set Up a Service First',
                        note: 'The app starts without this service. The first view to need it installs it.',
                        children: serviceExample()
                    }),
                    demoSection({
                        title: 'One Load, Many Views',
                        note: 'Views that show during a load share it. Each host passes its own props.',
                        children: sharedExample()
                    })
                ]
            })
        });
    }
});

//------------------------------------------------------------------
// Playground
//------------------------------------------------------------------
const playground = hoistCmp.factory<AsyncContentPanelModel>(({model}) => {
    const {content, isShown, snippet} = model;
    return demoPlayground({
        instanceWidth: 440,
        showValue: false,
        config: snippet,
        caption: 'Hide the view, then show it again. It returns at once, with no second load.',
        children: vbox({
            flex: 1,
            gap: true,
            children: [
                viewport({isShown, height: 280, children: elementFromContent(content)}),
                button({
                    text: isShown ? 'Hide View' : 'Show View',
                    icon: isShown ? Icon.eyeSlash() : Icon.eye(),
                    minimal: false,
                    onClick: () => model.toggleShown()
                })
            ]
        })
    });
});

//------------------------------------------------------------------
// Service setup
//------------------------------------------------------------------
const SERVICE_SNIPPET = `asyncContent(
    async () => {
        if (!XH.sectorLimitService) {
            await XH.installServicesAsync(SectorLimitService, {span: null});
        }
        return sectorLimitsView;
    },
    {
        mask: mask({
            isDisplayed: true,
            spinner: true,
            message: 'Starting limit service...'
        })
    }
)`;

const serviceExample = hoistCmp.factory<AsyncContentPanelModel>(({model}) => {
    const {showLimits, hasLimitService, limitsContent} = model;
    return hbox({
        gap: true,
        children: [
            demoFrame({
                className: 'tb-async-content-panel__service',
                label: 'XH.sectorLimitService',
                info: badge({
                    intent: hasLimitService ? 'success' : null,
                    children: hasLimitService ? 'Installed' : 'Not installed'
                }),
                children: vbox({
                    gap: true,
                    children: [
                        viewport({
                            isShown: showLimits,
                            height: 260,
                            children: elementFromContent(limitsContent)
                        }),
                        button({
                            text: showLimits ? 'Hide Limits' : 'Show Limits',
                            icon: showLimits ? Icon.eyeSlash() : Icon.eye(),
                            minimal: false,
                            onClick: () => (model.showLimits = !showLimits)
                        }),
                        text({
                            type: 'description',
                            omit: !hasLimitService,
                            children: 'Reload the browser to see the service start again.'
                        })
                    ]
                })
            }),
            demoFrame({
                className: 'tb-async-content-panel__source',
                label: 'The content',
                children: pre({
                    className: 'tb-async-content-panel__code xh-text--code',
                    children: SERVICE_SNIPPET
                })
            })
        ]
    });
});

//------------------------------------------------------------------
// Shared load
//------------------------------------------------------------------
const sharedExample = hoistCmp.factory<AsyncContentPanelModel>(({model}) => {
    const {sharedContent, sharedLoads, topSectors, showShared} = model;
    return vbox({
        gap: true,
        children: [
            demoGrid({
                columns: 4,
                children: topSectors.map(it =>
                    viewport({
                        key: it.sector,
                        isShown: showShared,
                        height: 110,
                        children: elementFromContent(sharedContent, it)
                    })
                )
            }),
            hbox({
                alignItems: 'center',
                gap: true,
                children: [
                    button({
                        text: 'Load All Four',
                        icon: Icon.play(),
                        minimal: false,
                        onClick: () => model.loadShared()
                    }),
                    text(`Views shown: ${showShared ? topSectors.length : 0}`),
                    text(`Loader calls: ${sharedLoads}`)
                ]
            })
        ]
    });
});

//------------------------------------------------------------------
// Helpers
//------------------------------------------------------------------
/** A framed area that mounts its view only while shown, as a tab or dash view does. */
const viewport = hoistCmp.factory<HoistProps & {isShown: boolean; height: number}>(
    ({isShown, height, children}) =>
        div({
            className: 'tb-async-content-panel__viewport',
            style: {height},
            children: isShown ? children : placeholder(Icon.eyeSlash(), 'Not shown')
        })
);

class AsyncContentPanelModel extends HoistModel {
    // Playground
    @bindable accessor maskMode: MaskMode = 'default';
    @bindable accessor delay = 1500;
    @bindable accessor failNextLoad = false;
    @observable accessor isShown = false;
    @observableRef accessor content: Content = this.createContent();

    // Service setup
    @bindable accessor showLimits = false;
    @observable accessor hasLimitService = !!XH.sectorLimitService;
    limitsContent: Content = this.createLimitsContent();

    // Shared load
    @observable accessor showShared = false;
    @observable accessor sharedLoads = 0;
    @observableRef accessor sharedContent: Content = this.createSharedContent();
    @observableRef accessor topSectors: {sector: string; pnl: number}[] = [];

    /** The call an app would write for the current options. */
    get snippet(): string {
        const {maskMode} = this,
            loader = `() => import('./SectorChartView')`;
        if (maskMode === 'default') {
            return `asyncContent(\n    ${loader},\n    'sectorChartView'\n)`;
        }
        const maskCode =
            maskMode === 'none'
                ? 'false'
                : `mask({\n            isDisplayed: true,\n            spinner: true,\n            message: 'Loading sectors...'\n        })`;
        return `asyncContent(\n    ${loader},\n    {\n        contentKey: 'sectorChartView',\n        mask: ${maskCode}\n    }\n)`;
    }

    constructor() {
        super();
        this.addReaction({
            track: () => this.maskMode,
            run: () => this.reset()
        });
    }

    /** Replace the content with one that has not loaded yet, and show it. */
    @action
    loadFromScratch() {
        this.reset();
        this.toggleShown();
    }

    @action
    toggleShown() {
        this.isShown = !this.isShown;
    }

    /** Show four views of new content at once. */
    @action
    loadShared() {
        this.sharedLoads = 0;
        this.sharedContent = this.createSharedContent();
        this.showShared = true;
    }

    override async doLoadAsync(loadSpec: LoadSpec) {
        const positions = await XH.portfolioService.getPricedRawPositionsAsync({loadSpec}),
            sectors = map(groupBy(positions, 'sector'), (rows, sector) => ({
                sector,
                pnl: sumBy(rows, 'pnl')
            }));
        if (loadSpec.isStale) return;
        runInAction(() => (this.topSectors = take(orderBy(sectors, 'pnl', 'desc'), 4)));
    }

    //------------------
    // Implementation
    //------------------
    @action
    private reset() {
        this.isShown = false;
        this.content = this.createContent();
    }

    private createContent(): Content {
        const {maskMode} = this;
        return asyncContent(() => this.loadChartAsync(), {
            contentKey: 'sectorChartView',
            mask:
                maskMode === 'message'
                    ? mask({isDisplayed: true, spinner: true, message: 'Loading sectors...'})
                    : maskMode === 'default'
        });
    }

    private async loadChartAsync() {
        if (this.delay) await wait(this.delay);
        if (this.failNextLoad) {
            this.failNextLoad = false;
            // A routine exception is not logged on the server - this one exists only to be shown.
            throw XH.exception({message: 'Example failure loading this view.', isRoutine: true});
        }
        return import('./asynccontent/SectorChartView');
    }

    private createLimitsContent(): Content {
        return asyncContent(
            async () => {
                if (!XH.sectorLimitService) {
                    await XH.installServicesAsync(SectorLimitService, {span: null});
                }
                runInAction(() => (this.hasLimitService = true));
                return sectorLimitsView;
            },
            {
                mask: mask({isDisplayed: true, spinner: true, message: 'Starting limit service...'})
            }
        );
    }

    private createSharedContent(): Content {
        return asyncContent(async () => {
            runInAction(() => this.sharedLoads++);
            await wait(1000);
            return import('./asynccontent/SectorCardView');
        }, 'sectorCardView');
    }
}
