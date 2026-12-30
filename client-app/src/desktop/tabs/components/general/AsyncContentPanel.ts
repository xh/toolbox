import {badge} from '@xh/hoist/cmp/badge';
import {button} from '@xh/hoist/cmp/button';
import {asyncContent} from '@xh/hoist/cmp/asynccontent';
import {segmentedControl} from '@xh/hoist/desktop/cmp/input';
import {switchInput} from '@xh/hoist/cmp/input';
import {div, hbox, placeholder, pre, vbox} from '@xh/hoist/cmp/layout';
import {mask} from '@xh/hoist/cmp/mask';
import {popover} from '@xh/hoist/cmp/popover';
import {text} from '@xh/hoist/cmp/text';
import type {Content, HoistProps, LoadSpec} from '@xh/hoist/core';
import {creates, hoistCmp, HoistModel, XH} from '@xh/hoist/core';
import {Icon} from '@xh/hoist/icon';
import {action, bindable, observable, observableRef, runInAction} from '@xh/hoist/mobx';
import {wait} from '@xh/hoist/promise';
import {elementFromContent} from '@xh/hoist/utils/react';
import {filter, map, sumBy, take, uniq} from 'lodash';
import {demoFrame, demoPanel, demoPlayground, demoSection} from '../../../common/Demo';
import {wrapper, wrapperAction, wrapperOption, wrapperOptionGroup} from '../../../common/Wrapper';
import {SectorLimitService} from './asynccontent/SectorLimitService';
import type {SectorDetailsProps} from './asynccontent/SectorDetails';
import {sectorDetails} from './asynccontent/SectorDetails';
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
                '`AsyncContent` renders the result of an async `contentFn`, as the `content` of a',
                'tab, dash view, dock view, page or popover. The function runs each time it mounts.',
                'Hoist shows a mask while it runs, and an error with a Retry button if it fails.',
                '',
                "Use it to load a view's code from its own chunk, to do setup that the rest of the",
                'app should not wait for, or to fetch a few details to show in a popover.',
                '',
                'If the data must refresh while it is on screen, load it in a model instead.'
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
                {url: '$HR/cmp/asynccontent/AsyncContent.ts', notes: 'Hoist component.'}
            ],
            options: [
                wrapperOptionGroup({
                    label: 'Playground',
                    icon: Icon.experiment(),
                    intent: 'primary',
                    children: [
                        wrapperOption({
                            label: 'Mask',
                            propName: 'AsyncContentProps.mask',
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
                        title: 'Details in a Popover',
                        note: 'No model needed. Each open fetches again, so the details are current.',
                        children: popoverExample()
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
    const {content, loadId, isShown, snippet} = model;
    return demoPlayground({
        instanceWidth: 440,
        showValue: false,
        config: snippet,
        caption: 'Hide the view, then show it again. The function runs again.',
        children: vbox({
            flex: 1,
            gap: true,
            children: [
                viewport({
                    isShown,
                    height: 280,
                    children: elementFromContent(content, {key: loadId})
                }),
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
const SERVICE_SNIPPET = `asyncContent({
    contentFn: async () => {
        if (!XH.sectorLimitService) {
            await XH.installServicesAsync(SectorLimitService, {span: null});
        }
        return sectorLimitsView;
    },
    mask: mask({
        isDisplayed: true,
        spinner: true,
        message: 'Starting limit service...'
    })
})`;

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
// Popover details
//------------------------------------------------------------------
const POPOVER_SNIPPET = `popover({
    children: button({text: sector}),
    content: asyncContent({
        contentFn: async () => {
            const details = await fetchDetailsAsync(sector);
            return sectorDetails(details);
        }
    })
})`;

const popoverExample = hoistCmp.factory<AsyncContentPanelModel>(({model}) => {
    const {sectors, detailLoads, failNextDetails} = model;
    return hbox({
        gap: true,
        children: [
            demoFrame({
                className: 'tb-async-content-panel__service',
                label: 'Click a sector',
                children: vbox({
                    gap: true,
                    alignItems: 'flex-start',
                    children: [
                        ...sectors.map(sector =>
                            popover({
                                key: sector,
                                position: 'right',
                                children: button({
                                    text: sector,
                                    icon: Icon.info(),
                                    minimal: false
                                }),
                                // Created inline. A render of this example does not load it again.
                                content: asyncContent({
                                    contentFn: async () => {
                                        const details = await model.fetchDetailsAsync(sector);
                                        return sectorDetails(details);
                                    }
                                })
                            })
                        ),
                        switchInput({
                            value: failNextDetails,
                            label: 'Fail next fetch',
                            onChange: v => (model.failNextDetails = v)
                        }),
                        text(`Fetches: ${detailLoads}`)
                    ]
                })
            }),
            demoFrame({
                className: 'tb-async-content-panel__source',
                label: 'The popover',
                children: pre({
                    className: 'tb-async-content-panel__code xh-text--code',
                    children: POPOVER_SNIPPET
                })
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
    /** Keys the content, so that a load from scratch replaces a view that is already shown. */
    @observable accessor loadId = 0;

    // Service setup
    @bindable accessor showLimits = false;
    @observable accessor hasLimitService = !!XH.sectorLimitService;
    limitsContent: Content = this.createLimitsContent();

    // Popover details
    @bindable accessor failNextDetails = false;
    @observable accessor detailLoads = 0;
    @observableRef accessor sectors: string[] = [];

    /** The call an app would write for the current options. */
    get snippet(): string {
        const {maskMode} = this,
            contentFn = `() => import('./SectorChartView').then(it => it.sectorChartView)`;
        if (maskMode === 'default') return `asyncContent({\n    contentFn: ${contentFn}\n})`;

        const maskCode =
            maskMode === 'none'
                ? 'false'
                : `mask({\n        isDisplayed: true,\n        spinner: true,\n        message: 'Loading sectors...'\n    })`;
        return `asyncContent({\n    contentFn: ${contentFn},\n    mask: ${maskCode}\n})`;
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

    /** Fetch the details for one sector, with a delay that stands in for a slow server. */
    async fetchDetailsAsync(sector: string): Promise<SectorDetailsProps> {
        runInAction(() => this.detailLoads++);
        await wait(1000);
        if (this.failNextDetails) {
            this.failNextDetails = false;
            throw XH.exception({message: 'Example failure fetching details.', isRoutine: true});
        }
        const positions = await XH.portfolioService.getPricedRawPositionsAsync({}),
            rows = filter(positions, {sector});
        return {
            sector,
            positions: rows.length,
            mktVal: sumBy(rows, 'mktVal'),
            pnl: sumBy(rows, 'pnl'),
            asOf: new Date()
        };
    }

    override async doLoadAsync(loadSpec: LoadSpec) {
        const positions = await XH.portfolioService.getPricedRawPositionsAsync({loadSpec});
        if (loadSpec.isStale) return;
        runInAction(() => (this.sectors = take(uniq(map(positions, 'sector')).sort(), 4)));
    }

    //------------------
    // Implementation
    //------------------
    @action
    private reset() {
        this.isShown = false;
        this.loadId++;
        this.content = this.createContent();
    }

    private createContent(): Content {
        const {maskMode} = this;
        return asyncContent({
            contentFn: () => this.loadChartAsync(),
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
        const {sectorChartView} = await import('./asynccontent/SectorChartView');
        return sectorChartView;
    }

    private createLimitsContent(): Content {
        return asyncContent({
            contentFn: async () => {
                if (!XH.sectorLimitService) {
                    await XH.installServicesAsync(SectorLimitService, {span: null});
                }
                runInAction(() => (this.hasLimitService = true));
                return sectorLimitsView;
            },
            mask: mask({isDisplayed: true, spinner: true, message: 'Starting limit service...'})
        });
    }
}
