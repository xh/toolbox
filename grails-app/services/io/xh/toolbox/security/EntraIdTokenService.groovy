package io.xh.toolbox.security

import io.xh.hoist.BaseService
import io.xh.hoist.config.ConfigService
import io.xh.hoist.exception.NotAuthenticatedException
import io.xh.hoist.exception.NotAuthorizedException
import io.xh.hoist.http.JSONClient
import org.apache.hc.client5.http.classic.methods.HttpGet
import org.jose4j.jwk.JsonWebKeySet
import org.jose4j.jwk.VerificationJwkSelector
import org.jose4j.jws.JsonWebSignature

import static io.xh.hoist.json.JSONParser.parseObject
import static java.lang.System.currentTimeMillis

/**
 * Validates tokens issued by Microsoft Entra ID, for two separate uses. Both check signatures against
 * the same Entra signing keys, for Toolbox's registration in the `entraIdConfig` soft config.
 *
 * 1. Browser login, by {@link #validateToken}. Entra ID is a secondary, optional OAuth provider for
 *    Toolbox: we use Auth0 and {@link AuthZeroTokenService} by default, but we want Toolbox to be
 *    able to process Entra OAuth flows with MSAL for testing, as that's our most common IDP for
 *    deployments at our enterprise clients. Activate it by setting the `oauthProvider` instance
 *    config to `ENTRA_ID`, or `APP_TOOLBOX_OAUTH_PROVIDER=ENTRA_ID` in your .env file for local dev.
 *    The client gets its settings from {@link #getClientConfig}, and sends Entra's ID token for the
 *    signed-in user.
 *
 * 2. Calls from other services to `@Stateless` endpoints, by {@link #validateAccessToken}. A service
 *    sends an app-only access token for Toolbox's API, which it gets with the client credentials
 *    flow. This works whatever the `oauthProvider`. Exercised by Admin > Tests > Stateless Requests.
 */
class EntraIdTokenService extends BaseService {

    String telemetryPrefix = 'toolbox.auth'

    /** App role that a calling service needs for {@link #validateAccessToken} to accept its token. */
    static final String STATELESS_TEST_ROLE = 'Toolbox.StatelessTest'

    static clearCachesConfigs = ['entraIdConfig']

    AuthenticationService authenticationService
    ConfigService configService

    private JsonWebKeySet _jwks

    /** Settings for the client to sign users in with Entra ID, for browser login. */
    Map getClientConfig() {
        return [
            provider: 'ENTRA_ID',
            authority: authority,
            *: config.formatForJSON()
        ]
    }

    void init() {
        super.init()

        // Fetch JWKS eagerly so it's ready for potential burst of initial requests after startup.
        // Otherwise it loads on the first call from a service.
        if (authenticationService.oauthProvider == 'ENTRA_ID') {
            getJsonWebKeySet()
        }
    }

    /**
     * Validate the ID token of a user who signed in with Entra ID, for browser login. Returns null
     * for a missing or invalid token.
     */
    TokenValidationResult validateToken(String token) {
        if (!token) {
            logTrace('Unable to validate - no token provided')
            return null
        }

        try {
            withTrace(['Validating token', token]) {
                def payload = verifiedPayload(token)

                if (payload.aud != clientId) {
                    throw new RuntimeException('Token aud value does not match expected value from clientId')
                }
                if (payload.exp * 1000L < currentTimeMillis()) {
                    throw new RuntimeException('Token has expired')
                }
                if (!payload.sub || !payload.email) {
                    throw new RuntimeException('Token is missing sub or email')
                }

                return new TokenValidationResult(
                    email: payload.email,
                    name: payload.name,
                    picture: null // would need to make a graph call to resolve
                )
            }
        } catch (Exception e) {
            logDebug('Exception parsing JWT', e)
            return null
        }
    }

    /** Entra's token endpoint, where another service gets an access token for Toolbox's API. */
    String getTokenUrl() {
        "${authority}/oauth2/v2.0/token"
    }

    /** The scope that another service requests for an access token for Toolbox's API. */
    String getApiScope() {
        "api://${clientId}/.default"
    }

    /**
     * Validate an app-only access token from another service, for a call to a `@Stateless` endpoint.
     * The service gets it for Toolbox's API with the client credentials flow, and needs the
     * {@link #STATELESS_TEST_ROLE} app role of Toolbox's registration.
     *
     * Throws `NotAuthenticatedException` for an invalid token, and `NotAuthorizedException` for a
     * valid token without the app role.
     */
    void validateAccessToken(String token) {
        Map payload
        try {
            payload = verifiedPayload(token)
        } catch (Exception e) {
            throw new NotAuthenticatedException("Invalid access token: ${e.message}")
        }

        long now = currentTimeMillis()
        if (payload.iss != "https://login.microsoftonline.com/${tenantId}/v2.0") {
            throw new NotAuthenticatedException('Access token is not a v2 token from the expected tenant')
        }
        if (payload.aud != clientId) {
            throw new NotAuthenticatedException('Access token is not for Toolbox')
        }
        if ((payload.exp as Long) * 1000L < now || (payload.nbf as Long) * 1000L > now) {
            throw new NotAuthenticatedException('Access token is expired or not yet valid')
        }
        if (payload.scp) {
            throw new NotAuthenticatedException('Access token was issued for a user, not an app')
        }
        if (!(payload.roles as List)?.contains(STATELESS_TEST_ROLE)) {
            throw new NotAuthorizedException("Calling app lacks the ${STATELESS_TEST_ROLE} app role")
        }
    }

    //------------------------
    // Implementation
    //------------------------
    /** The claims of a token, once its signature has been checked against Entra's keys. */
    private Map verifiedPayload(String token) {
        def jws = new JsonWebSignature()
        jws.setCompactSerialization(token)

        def selector = new VerificationJwkSelector(),
            jwk = selector.select(jws, jsonWebKeySet.jsonWebKeys)
        if (!jwk?.key) throw new RuntimeException('Unable to select valid key for token from loaded JWKS')

        jws.setKey(jwk.key)
        if (!jws.verifySignature()) throw new RuntimeException('Token failed signature validation')
        def payload = parseObject(jws.payload)
        logDebug('Token parsed successfully', payload)
        return payload
    }

    private JsonWebKeySet getJsonWebKeySet() {
        _jwks ?= createKeySet()
    }

    private JsonWebKeySet createKeySet() {
        def url = "https://login.microsoftonline.com/${tenantId}/discovery/keys?appid=${clientId}"
        span('getEntraJWKS')
            .logInfo(['Fetching JWKS', url])
            .run {
                def jwksJson = (new JSONClient()).executeAsString(new HttpGet(url)),
                    ret = new JsonWebKeySet(jwksJson)
                if (!ret.jsonWebKeys) {
                    throw new RuntimeException('Unable to build valid key set from remote JWKS endpoint.')
                }
                return ret
            }
    }

    private EntraIdConfig getConfig() {
        configService.getObject(EntraIdConfig)
    }

    private String getClientId() {
        config.clientId
    }

    private String getTenantId() {
        config.tenantId
    }

    private String getAuthority() {
        return "https://login.microsoftonline.com/${tenantId}"
    }

    void clearCaches() {
        super.clearCaches()
        _jwks = null
    }

    Map getAdminStats() {[
        config: configForAdminStats('entraIdConfig'),
        jwks: jsonWebKeySet.toJson()
    ]}

}
