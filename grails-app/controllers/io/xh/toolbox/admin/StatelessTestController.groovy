package io.xh.toolbox.admin

import io.xh.hoist.security.AccessRequiresRole
import io.xh.toolbox.BaseController
import io.xh.toolbox.security.StatelessTestCallerService

import static grails.async.Promises.task
import static io.xh.hoist.util.InstanceConfigUtils.getInstanceConfig

/**
 * Session side of Admin > Tests > Stateless Requests. Its stateless counterpart is
 * {@link StatelessApiTestController}.
 */
@AccessRequiresRole('HOIST_ADMIN')
class StatelessTestController extends BaseController {

    StatelessTestCallerService statelessTestCallerService

    /** The user that stateless callers are served as. */
    def config() {
        renderJSON(username: getInstanceConfig('bootstrapAdminUser'))
    }

    /** A new access token for Toolbox's API, as the outside service gets one. */
    def token() {
        renderJSON(token: statelessTestCallerService.accessToken)
    }

    def whoami() {
        renderJSON(username: username, asyncUsername: task { identityService.username }.get())
    }
}
