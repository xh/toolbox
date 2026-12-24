package io.xh.toolbox.admin

import io.xh.hoist.config.ConfigService
import io.xh.hoist.security.AccessRequiresRole
import io.xh.toolbox.BaseController

import static grails.async.Promises.task

/**
 * Session side of Admin > Tests > Stateless Requests. Its stateless counterpart is
 * {@link StatelessApiTestController}.
 */
@AccessRequiresRole('HOIST_ADMIN')
class StatelessTestController extends BaseController {

    ConfigService configService

    /** The API key and user configured for stateless callers, for the test page to use. */
    def config() {
        renderJSON(
            apiKey: configService.getPwd('statelessApiKey'),
            username: configService.getString('statelessApiUser')
        )
    }

    def whoami() {
        renderJSON(username: username, asyncUsername: task { identityService.username }.get())
    }
}
