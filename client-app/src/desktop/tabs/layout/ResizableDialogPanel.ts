import {button} from '@xh/hoist/cmp/button';
import {dialog, DialogModel} from '@xh/hoist/cmp/dialog';
import {switchInput} from '@xh/hoist/cmp/input';
import {div, filler, p} from '@xh/hoist/cmp/layout';
import type {PersistOptions} from '@xh/hoist/core';
import {creates, hoistCmp, HoistModel, persist, uses, XH} from '@xh/hoist/core';
import {panel} from '@xh/hoist/desktop/cmp/panel';
import {Icon} from '@xh/hoist/icon';
import {action, bindable, observableRef} from '@xh/hoist/mobx';
import {fmtNumber} from '@xh/hoist/format';
import {wrapper, wrapperOption} from '../../common/Wrapper';
import './DialogPanel.scss';

class ResizableDialogPanelModel extends HoistModel {
    override persistWith: PersistOptions = {localStorageKey: 'resizableDialogExampleOptions'};

    @bindable accessor isOpen = false;

    @bindable @persist accessor resizable = true;
    @bindable @persist accessor draggable = true;
    @bindable @persist accessor maximizable = true;
    @bindable @persist accessor persist = false;

    /** Rebuilt when an option changes, as a DialogModel's config is fixed. */
    @observableRef accessor dialogModel: DialogModel = null;

    constructor() {
        super();
        this.addReaction({
            track: () => [this.resizable, this.draggable, this.maximizable, this.persist],
            run: () => this.createDialogModel(),
            fireImmediately: true
        });
    }

    override destroy() {
        XH.safeDestroy(this.dialogModel);
        super.destroy();
    }

    @action
    private createDialogModel() {
        const {resizable, draggable, maximizable, persist} = this;
        XH.safeDestroy(this.dialogModel);
        this.dialogModel = new DialogModel({
            resizable,
            draggable,
            maximizable,
            persistWith: persist ? {localStorageKey: 'resizableDialogExample'} : null
        });
    }
}

export const resizableDialogPanel = hoistCmp.factory({
    displayName: 'ResizableDialogPanel',
    model: creates(ResizableDialogPanelModel),

    render({model}) {
        return wrapper({
            title: 'Resizable Dialog',
            icon: Icon.expand(),
            description: [
                'Give a `Dialog` a `DialogModel` to let the user resize it from its edges and',
                'corners, move it by its title bar, and toggle it to full screen from a title bar',
                'button or a double-click on the title.',
                '',
                'All three are off by default. The user size wins over the `width` and `height`',
                'props, while `minWidth`, `maxWidth`, `minHeight` and `maxHeight` still limit it.',
                'This dialog is 520px wide, between 360px and 900px.',
                '',
                'Set `persistWith` to save the size, position and full screen state.'
            ],
            links: [
                {
                    url: '$TB/client-app/src/desktop/tabs/layout/ResizableDialogPanel.ts',
                    notes: 'This example.'
                },
                {url: '$HR/cmp/dialog/DialogModel.ts', notes: 'Hoist DialogModel.'}
            ],
            options: [
                wrapperOption({
                    label: 'Resizable',
                    propName: 'DialogConfig.resizable',
                    control: switchInput({model, bind: 'resizable'}),
                    info: 'Resize from the edges and corners.'
                }),
                wrapperOption({
                    label: 'Draggable',
                    propName: 'DialogConfig.draggable',
                    control: switchInput({model, bind: 'draggable'}),
                    info: 'Move by the title bar.'
                }),
                wrapperOption({
                    label: 'Maximizable',
                    propName: 'DialogConfig.maximizable',
                    control: switchInput({model, bind: 'maximizable'}),
                    info: 'Toggle full screen from a title bar button.'
                }),
                wrapperOption({
                    label: 'Persist',
                    propName: 'DialogConfig.persistWith',
                    control: switchInput({model, bind: 'persist'}),
                    info: 'Save the state in local storage. Reopen the dialog or reload to see it restored.'
                })
            ],
            children: panel({
                title: 'Resizable Dialog',
                icon: Icon.expand(),
                className: 'tb-dialog-panel',
                width: 760,
                maxWidth: '100%',
                children: [
                    div({
                        className: 'tb-dialog-panel__body',
                        children: button({
                            text: 'Open Dialog',
                            icon: Icon.window(),
                            size: 'large',
                            outlined: true,
                            onClick: () => (model.isOpen = true)
                        })
                    }),
                    resizableDialog()
                ]
            })
        });
    }
});

const resizableDialog = hoistCmp.factory<ResizableDialogPanelModel>({
    model: uses(ResizableDialogPanelModel),
    render({model}) {
        const {dialogModel} = model,
            close = () => (model.isOpen = false);
        return dialog({
            model: dialogModel,
            isOpen: model.isOpen,
            onClose: close,
            title: 'Resizable Dialog',
            icon: Icon.expand(),
            width: 520,
            minWidth: 360,
            maxWidth: 900,
            minHeight: 200,
            children: panel({
                contentBoxProps: {padding: true},
                scrollable: true,
                children: [
                    p('Drag an edge or corner to resize. Drag the title bar to move.'),
                    p('Double-click the title, or use its button, to toggle full screen.'),
                    stateReadout()
                ],
                bbar: [
                    button({
                        text: 'Reset',
                        icon: Icon.reset(),
                        onClick: () => dialogModel.reset()
                    }),
                    filler(),
                    button({text: 'Close', onClick: close})
                ]
            })
        });
    }
});

const stateReadout = hoistCmp.factory<ResizableDialogPanelModel>({
    model: uses(ResizableDialogPanelModel),
    render({model}) {
        const {width, height, x, y, isMaximized} = model.dialogModel,
            px = (v: number) => (v == null ? 'auto' : fmtNumber(v, {precision: 0}) + 'px');
        return p(
            `Width ${px(width)}, height ${px(height)}, offset ${px(x)} / ${px(y)}` +
                (isMaximized ? ', full screen' : '')
        );
    }
});
