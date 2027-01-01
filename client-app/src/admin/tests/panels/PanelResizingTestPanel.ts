import {button} from '@xh/hoist/cmp/button';
import {switchInput} from '@xh/hoist/cmp/input';
import {box, hbox} from '@xh/hoist/cmp/layout';
import {relativeTimestamp} from '@xh/hoist/cmp/relativetimestamp';
import {creates, hoistCmp, XH} from '@xh/hoist/core';
import {panel} from '@xh/hoist/desktop/cmp/panel';
import {Icon} from '@xh/hoist/icon';
import {wrapperAction, wrapperOption, wrapperOptionGroup} from '../../../desktop/common/Wrapper';
import {testPanel} from '../common/TestPanel';
import {PanelResizingTestModel} from './PanelResizingTestModel';

export const panelResizingTestPanel = hoistCmp.factory({
    displayName: 'PanelResizingTestPanel',
    model: creates(PanelResizingTestModel),

    render({model}) {
        return testPanel({
            title: 'Panel Resizing',
            icon: Icon.window(),
            intro: INTRO,
            options: options(model),
            children: [
                panel({
                    title: 'Top Panel 1',
                    icon: Icon.arrowToBottom(),
                    model: model.topPanel1Model,
                    compactHeader: true,
                    children: box({
                        className: 'xh-pad',
                        children: `Collapsible Top (minSize: ${model.topPanel1Model.minSize}px)`
                    }),
                    headerItems: [
                        relativeTimestamp({
                            prefix: 'Rendered',
                            timestamp: Date.now(),
                            marginLeft: 4
                        }),
                        button({
                            icon: Icon.gear(),
                            minimal: true,
                            onClick: () => XH.toast({message: 'You clicked a Panel headerItem'})
                        })
                    ]
                }),
                panel({
                    title: 'Top Panel 2',
                    icon: Icon.arrowToBottom(),
                    model: model.topPanel2Model,
                    compactHeader: true,
                    children: box({
                        className: 'xh-pad',
                        children: `Collapsible Top (
                          maxSize: ${model.topPanel2Model.maxSize}px,
                          persistWith: {sessionStorageKey: 'adminPanelSizing', path: 'topPanel2'}
                          )`
                    })
                }),
                hbox({
                    flex: 1,
                    className: 'xh-border-top',
                    children: [
                        panel({
                            model: model.leftPanel1Model,
                            children: box({
                                className: 'xh-pad',
                                children:
                                    'Collapsible Left (no title or icon - collapses to a bare strip)'
                            })
                        }),
                        panel({
                            title: 'Left Panel 2',
                            icon: Icon.arrowToLeft(),
                            model: model.leftPanel2Model,
                            compactHeader: true,
                            children: box({
                                className: 'xh-pad',
                                children: `Collapsible Left (minSize: ${model.leftPanel2Model.minSize}px)`
                            })
                        }),
                        panel({
                            children: box({
                                className: 'xh-pad',
                                children: 'Center (fills the space that is left)'
                            })
                        }),
                        panel({
                            title: 'Right Panel 2',
                            icon: Icon.arrowToRight(),
                            model: model.rightPanel2Model,
                            compactHeader: true,
                            children: box({
                                className: 'xh-pad',
                                children: `Collapsible Right (defaultSize: ${model.rightPanel2Model.defaultSize})`
                            })
                        }),
                        panel({
                            title: 'Right Panel 1',
                            icon: Icon.disabled(),
                            model: model.rightPanel1Model,
                            compactHeader: true,
                            children: box({
                                className: 'xh-pad',
                                children: `Collapsible Right (minSize: ${model.rightPanel1Model.minSize}px)`
                            })
                        })
                    ]
                }),
                panel({
                    title: 'Bottom Panel 2',
                    icon: Icon.arrowToBottom(),
                    model: model.bottomPanel2Model,
                    compactHeader: true,
                    children: box({
                        className: 'xh-pad',
                        children: `Collapsible Bottom (
                          defaultSize: ${model.bottomPanel2Model.defaultSize},
                          minSize: ${model.bottomPanel2Model.minSize}px,
                          maxSize: ${model.bottomPanel2Model.maxSize}px,
                          persistWith: {sessionStorageKey: 'adminPanelSizing', path: 'bottomPanel2'}
                          )`
                    })
                }),
                panel({
                    title: 'Bottom Panel 1',
                    icon: Icon.arrowToBottom(),
                    model: model.bottomPanel1Model,
                    compactHeader: true,
                    children: box({
                        className: 'xh-pad',
                        children: 'Collapsible Bottom'
                    })
                })
            ]
        });
    }
});

const INTRO = [
    'Tests resizable and collapsible panels on all four sides.',
    '',
    'Drag the bar on the edge of a panel to resize it. By default the panel resizes when you',
    'release the bar.',
    '',
    '**What to check**',
    '',
    '- With Resize while dragging off, a bar should drag only as far as the far side of the next',
    '  sibling.',
    '- If the next sibling is itself resizable, it should not shrink. It should move over.',
    '- A panel with a `minSize` should not resize below it.',
    '- A panel with a `maxSize` should not resize above it.',
    '- The left-most panel has no title or icon. When collapsed, it shows a thin strip in place',
    '  of a header. Click the strip to expand it.'
];

const options = (model: PanelResizingTestModel) => [
    wrapperOption({
        label: 'Resize while dragging',
        propName: 'PanelConfig.resizeWhileDragging',
        control: switchInput({
            onChange: () => model.toggleResizeWhileDraggingOnAll(),
            value: model.resizeWhileDragging
        })
    }),
    wrapperOptionGroup({
        label: 'Actions',
        children: [
            wrapperAction({
                text: 'Expand All',
                icon: Icon.expand(),
                disabled: model.allExpanded,
                onClick: () => model.setCollapsedAll(false)
            }),
            wrapperAction({
                text: 'Collapse All',
                icon: Icon.collapse(),
                disabled: model.allCollapsed,
                onClick: () => model.setCollapsedAll(true)
            })
        ]
    })
];
