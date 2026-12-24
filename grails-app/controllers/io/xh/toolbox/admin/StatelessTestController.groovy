package io.xh.toolbox.admin

import io.xh.hoist.config.ConfigService
import io.xh.hoist.security.AccessRequiresRole
import io.xh.toolbox.BaseController

import static grails.async.Promises.task
import static io.xh.hoist.util.InstanceConfigUtils.getInstanceConfig

/**
 * Session side of Admin > Tests > Stateless Requests. Its stateless counterpart is
 * {@link StatelessApiTestController}.
 */
@AccessRequiresRole('HOIST_ADMIN')
class StatelessTestController extends BaseController {

    ConfigService configService

    /** The API key that stateless callers present, and the user they are served as, for the test page. */
    def config() {
        renderJSON(
            apiKey: configService.getPwd('statelessApiKey'),
            username: getInstanceConfig('bootstrapAdminUser')
        )
    }

    def whoami() {
        renderJSON(username: username, asyncUsername: task { identityService.username }.get())
    }
}
