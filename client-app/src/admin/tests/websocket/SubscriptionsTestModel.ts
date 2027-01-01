import {GridModel} from '@xh/hoist/cmp/grid';
import {HoistModel, managed, XH} from '@xh/hoist/core';
import {dateTextRenderer} from '@xh/hoist/format';
import {bindable} from '@xh/hoist/mobx';
import type {WebSocketSubscription} from '@xh/hoist/svc';

export class SubscriptionsTestModel extends HoistModel {
    @managed gridModel: GridModel;
    @managed updateSub: WebSocketSubscription;
    @bindable accessor subscribedLocal = false;
    @bindable accessor subscribedCluster = false;

    constructor() {
        super();
        this.gridModel = new GridModel({
            sortBy: [{colId: 'timestamp', sort: 'desc'}],
            emptyText: 'Subscribe to list each update here as it arrives.',
            hideEmptyTextBeforeLoad: false,
            columns: [
                {field: 'id', headerName: 'ID', width: 120},
                {field: 'timestamp', width: 200, textRenderer: dateTextRenderer({fmt: 'h:mm:ssa'})}
            ]
        });

        this.updateSub = XH.webSocketService.subscribe('mockUpdate', msg =>
            this.onUpdateMessage(msg)
        );
    }

    private onUpdateMessage(msg) {
        this.gridModel.updateData({add: [msg.data]});
    }

    async subscribeLocalAsync() {
        await XH.fetchJson({
            url: 'mockUpdates/subscribeLocal',
            method: 'POST',
            params: {channelKey: XH.webSocketService.channelKey}
        });

        XH.toast({message: 'Subscribed to updates from local server instance.'});
        this.subscribedLocal = true;
    }

    async unsubscribeLocalAsync() {
        await XH.fetchJson({
            url: 'mockUpdates/unsubscribeLocal',
            method: 'POST',
            params: {channelKey: XH.webSocketService.channelKey}
        });

        XH.toast({
            message: 'Unsubscribed from updates from local server instance.',
            intent: 'danger'
        });
        this.subscribedLocal = false;
    }

    async subscribeClusterAsync() {
        await XH.fetchJson({
            url: 'mockUpdates/subscribeCluster',
            method: 'POST',
            params: {channelKey: XH.webSocketService.channelKey}
        });

        XH.toast({message: 'Subscribed to updates from all servers in cluster.'});
        this.subscribedCluster = true;
    }

    async unsubscribeClusterAsync() {
        await XH.fetchJson({
            url: 'mockUpdates/unsubscribeCluster',
            method: 'POST',
            params: {channelKey: XH.webSocketService.channelKey}
        });

        XH.toast({
            message: 'Unsubscribed from updates from all servers in cluster.',
            intent: 'danger'
        });
        this.subscribedCluster = false;
    }
}
