package io.xh.toolbox.admin

import io.xh.hoist.BaseService
import io.xh.hoist.websocket.HoistWebSocketEndpoint
import org.springframework.web.socket.TextMessage
import org.springframework.web.socket.WebSocketHandler
import org.springframework.web.socket.WebSocketSession
import org.springframework.web.socket.handler.TextWebSocketHandler

import static io.xh.hoist.util.Utils.identityService

/** Minimal example of an app-defined WebSocket, independent of Hoist's own `/xhWebSocket`. */
class EchoSocketService extends BaseService implements HoistWebSocketEndpoint {

    String path = '/echoSocket'
    WebSocketHandler handler = new EchoHandler()

    private static class EchoHandler extends TextWebSocketHandler {
        @Override
        protected void handleTextMessage(WebSocketSession session, TextMessage message) {
            session.sendMessage(new TextMessage("${identityService.username}: ${message.payload}"))
        }
    }
}
