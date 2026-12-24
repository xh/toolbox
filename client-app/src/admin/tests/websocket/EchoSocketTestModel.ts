import {HoistModel, XH} from '@xh/hoist/core';
import {action, bindable, observableRef} from '@xh/hoist/mobx';

/** Talks to the app-defined endpoint in `EchoSocketService.groovy`, not to Hoist's own socket. */
export class EchoSocketTestModel extends HoistModel {
    @bindable accessor text = 'Hello';
    @observableRef accessor replies: string[] = [];
    @observableRef accessor socket: WebSocket = null;

    get connected(): boolean {
        return !!this.socket;
    }

    connect() {
        const socket = new WebSocket(`${XH.baseUrl}echoSocket`);
        socket.onopen = () => this.setSocket(socket);
        socket.onclose = () => this.setSocket(null);
        socket.onmessage = ({data}) => this.addReply(data);
    }

    send() {
        this.socket.send(this.text);
    }

    override destroy() {
        this.socket?.close();
        super.destroy();
    }

    @action
    private setSocket(socket: WebSocket) {
        this.socket = socket;
    }

    @action
    private addReply(reply: string) {
        this.replies = [...this.replies, reply];
    }
}
