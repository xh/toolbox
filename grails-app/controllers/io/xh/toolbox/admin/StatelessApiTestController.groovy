package io.xh.toolbox.admin

import io.xh.hoist.security.AccessAll
import io.xh.hoist.security.Stateless
import io.xh.toolbox.BaseController

/**
 * Stateless side of Admin > Tests > Stateless Requests. Hoist authenticates every request to it with
 * `AuthenticationService.completeStatelessAuthentication`, never by session.
 */
@Stateless
@AccessAll
class StatelessApiTestController extends BaseController {

    def whoami() {
        renderJSON(username: username)
    }
}
