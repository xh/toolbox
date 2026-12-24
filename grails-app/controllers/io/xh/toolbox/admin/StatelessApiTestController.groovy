package io.xh.toolbox.admin

import io.xh.hoist.security.AccessRequiresRole
import io.xh.hoist.security.Stateless
import io.xh.toolbox.BaseController

import static grails.async.Promises.task

/**
 * Stateless side of Admin > Tests > Stateless Requests. Hoist authenticates every request to it with
 * `AuthenticationService.completeStatelessAuthentication`, never by session.
 */
@Stateless
@AccessRequiresRole('HOIST_ADMIN')
class StatelessApiTestController extends BaseController {

    def whoami() {
        renderJSON(
            username: username,
            asyncUsername: task { identityService.username }.get(),
            callerAppId: request.getAttribute('callerAppId')
        )
    }

    /** Logout changes the user, so it must fail here. */
    def logout() {
        identityService.logout()
        renderSuccess()
    }
}
