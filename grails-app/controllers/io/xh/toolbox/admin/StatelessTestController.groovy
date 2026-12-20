package io.xh.toolbox.admin

import io.xh.hoist.cluster.ClusterService
import io.xh.hoist.security.AccessRequiresRole
import io.xh.hoist.security.Stateless
import io.xh.toolbox.BaseController

/** Serves the Stateless tests in the Admin app, authenticated from the caller's ID token. */
@Stateless
@AccessRequiresRole('HOIST_ADMIN_READER')
class StatelessTestController extends BaseController {

    def whoAmI() {
        renderJSON(
            username: username,
            hasSession: request.getSession(false) != null,
            instance: ClusterService.instanceName
        )
    }
}
