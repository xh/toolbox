package io.xh.toolbox.admin

import io.xh.hoist.security.AccessRequiresRole
import io.xh.toolbox.BaseController

/**
 * Hands out access tokens for Admin > Tests > Stateless Requests, which calls
 * {@link StatelessApiTestController} with them.
 */
@AccessRequiresRole('HOIST_ADMIN')
class StatelessTestController extends BaseController {

    StatelessTestService statelessTestService

    /** A new access token for Toolbox's API, as the outside service gets one. */
    def token() {
        renderJSON(token: statelessTestService.accessToken)
    }
}
