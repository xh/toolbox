package io.xh.toolbox

import io.xh.hoist.BaseService
import io.xh.hoist.security.Stateless
import io.xh.hoist.websocket.HoistWebSocketEndpoint
import org.springframework.web.socket.TextMessage
import org.springframework.web.socket.WebSocketHandler
import org.springframework.web.socket.WebSocketSession
import org.springframework.web.socket.handler.TextWebSocketHandler

import static io.xh.hoist.util.Utils.identityService

/**
 * Stateless twin of {@link EchoSocketService}: accepts only handshakes authenticated by
 * `AuthenticationService.completeStatelessAuthentication`. Used by Admin > Tests > Stateless Requests.
 */
@Stateless
class StatelessEchoSocketService extends BaseService implements HoistWebSocketEndpoint {

    String path = '/statelessEchoSocket'
    WebSocketHandler handler = new EchoHandler()

    private static class EchoHandler extends TextWebSocketHandler {
        @Override
        protected void handleTextMessage(WebSocketSession session, TextMessage message) {
            session.sendMessage(new TextMessage("${identityService.username}: ${message.payload}"))
        }
    }
}
