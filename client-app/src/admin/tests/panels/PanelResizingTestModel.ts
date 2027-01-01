import {HoistModel} from '@xh/hoist/core';
import {action, observable, observableRef} from '@xh/hoist/mobx';
import {PanelModel} from '@xh/hoist/desktop/cmp/panel';

export class PanelResizingTestModel extends HoistModel {
    @observable accessor resizeWhileDragging = false;

    @observableRef accessor topPanel1Model: PanelModel;
    @observableRef accessor topPanel2Model: PanelModel;
    @observableRef accessor leftPanel1Model: PanelModel;
    @observableRef accessor leftPanel2Model: PanelModel;
    @observableRef accessor rightPanel1Model: PanelModel;
    @observableRef accessor rightPanel2Model: PanelModel;
    @observableRef accessor bottomPanel1Model: PanelModel;
    @observableRef accessor bottomPanel2Model: PanelModel;

    resizablePanelNames = [
        'topPanel1Model',
        'topPanel2Model',
        'leftPanel1Model',
        'leftPanel2Model',
        'rightPanel1Model',
        'rightPanel2Model',
        'bottomPanel1Model',
        'bottomPanel2Model'
    ];

    constructor() {
        super();
        this.setPanelModels();
    }

    @action
    private setPanelModels() {
        this.topPanel1Model = new PanelModel({
            resizeWhileDragging: this.resizeWhileDragging,
            defaultSize: 100,
            minSize: 50,
            side: 'top'
        });

        this.topPanel2Model = new PanelModel({
            resizeWhileDragging: this.resizeWhileDragging,
            persistWith: {sessionStorageKey: 'adminPanelSizing', path: 'topPanel2'},
            defaultSize: 100,
            maxSize: 150,
            side: 'top'
        });

        this.leftPanel1Model = new PanelModel({
            resizeWhileDragging: this.resizeWhileDragging,
            defaultSize: 100,
            side: 'left'
        });

        this.leftPanel2Model = new PanelModel({
            resizeWhileDragging: this.resizeWhileDragging,
            defaultSize: 150,
            minSize: 50,
            side: 'left'
        });

        this.rightPanel1Model = new PanelModel({
            resizeWhileDragging: this.resizeWhileDragging,
            defaultSize: 100,
            minSize: 150,
            side: 'right'
        });

        this.rightPanel2Model = new PanelModel({
            resizeWhileDragging: this.resizeWhileDragging,
            defaultSize: '20%',
            side: 'right'
        });

        this.bottomPanel1Model = new PanelModel({
            resizeWhileDragging: this.resizeWhileDragging,
            defaultSize: 100,
            side: 'bottom'
        });

        this.bottomPanel2Model = new PanelModel({
            resizeWhileDragging: this.resizeWhileDragging,
            persistWith: {sessionStorageKey: 'adminPanelSizing', path: 'bottomPanel2'},
            defaultSize: '15%',
            minSize: 50,
            maxSize: 300,
            side: 'bottom'
        });
    }

    setCollapsedAll(collapsed: boolean) {
        this.resizablePanelNames.forEach(it => this[it].setCollapsed(collapsed));
    }

    @action
    toggleResizeWhileDraggingOnAll() {
        this.resizeWhileDragging = !this.resizeWhileDragging;
        this.setPanelModels();
    }

    get allExpanded() {
        return this.resizablePanelNames.every(it => this[it] && !this[it].collapsed);
    }

    get allCollapsed() {
        return this.resizablePanelNames.every(it => this[it] && this[it].collapsed);
    }
}
