package io.xh.toolbox.admin

import io.xh.hoist.BaseService
import io.xh.hoist.config.ConfigService
import io.xh.hoist.exception.RoutineRuntimeException
import io.xh.hoist.http.JSONClient
import io.xh.toolbox.security.AuthenticationService
import io.xh.toolbox.security.EntraIdTokenService
import io.xh.toolbox.user.User
import org.apache.hc.client5.http.classic.methods.HttpPost
import org.apache.hc.client5.http.entity.UrlEncodedFormEntity
import org.apache.hc.core5.http.message.BasicNameValuePair

/**
 * Plays an outside service that calls Toolbox's `@Stateless` endpoints. It holds the credentials of
 * a separate Entra ID app registration, the caller, and gets app-only access tokens for Toolbox with
 * the client credentials flow. Toolbox serves the caller as
 * {@link AuthenticationService#STATELESS_USERNAME}, a user with no roles that this service creates. Used by Admin > Tests > Stateless Requests.
 *
 * Requires the `statelessTestCallerId` and `statelessTestCallerSecret` configs. The caller needs the
 * `Toolbox.StatelessTest` application permission on Toolbox's registration, with admin consent.
 */
class StatelessTestService extends BaseService {

    ConfigService configService
    EntraIdTokenService entraIdTokenService

    private JSONClient client = new JSONClient()

    void init() {
        User.withTransaction {
            def username = AuthenticationService.STATELESS_USERNAME
            if (!User.findByEmail(username)) new User(email: username, name: 'Stateless Test Caller').save()
        }
    }

    /** A new access token for Toolbox's API, issued to the caller. */
    String getAccessToken() {
        def callerId = configService.getString('statelessTestCallerId'),
            secret = configService.getPwd('statelessTestCallerSecret')
        if (callerId == 'UNCONFIGURED' || secret == 'UNCONFIGURED') {
            throw new RoutineRuntimeException('Set the statelessTestCallerId and statelessTestCallerSecret configs.')
        }

        def entra = entraIdTokenService.clientConfig,
            post = new HttpPost("${entra.authority}/oauth2/v2.0/token")
        post.setHeader('Content-type', 'application/x-www-form-urlencoded')
        post.entity = new UrlEncodedFormEntity([
            new BasicNameValuePair('grant_type', 'client_credentials'),
            new BasicNameValuePair('client_id', callerId),
            new BasicNameValuePair('client_secret', secret),
            new BasicNameValuePair('scope', "api://${entra.clientId}/.default")
        ])
        client.executeAsMap(post).access_token
    }
}
