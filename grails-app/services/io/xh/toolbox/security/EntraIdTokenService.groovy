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
 * Decodes and validates ID tokens issued by Microsoft Entra ID, a secondary/optional OAuth provider
 * for Toolbox. We use Auth0 and {@link AuthZeroTokenService} by default, but we want Toolbox to be
 * able to process Entra Oauth flows w/MSAL for testing, as that's our most common / important IDP
 * for deployments at our enterprise clients.
 *
 * Activate Entra ID and this service by setting the `oauthProvider` instance config to `ENTRA_ID`.
 * For local dev, do this by setting `APP_TOOLBOX_OAUTH_PROVIDER=ENTRA_ID` in your .env file.
 */
class EntraIdTokenService extends BaseService {

    String telemetryPrefix = 'toolbox.auth'

    static final String STATELESS_TEST_ROLE = 'Toolbox.StatelessTest'

    static clearCachesConfigs = ['entraIdConfig']

    AuthenticationService authenticationService
    ConfigService configService

    private JsonWebKeySet _jwks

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
        if (authenticationService.oauthProvider == 'ENTRA_ID') {
            getJsonWebKeySet()
        }
    }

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

    /**
     * Validate an app-only access token, which a service gets for Toolbox's API with the client
     * credentials flow, and return the app ID of the caller. Exercised by Admin > Tests > Stateless
     * Requests. The calling app needs the `Toolbox.StatelessTest` app role of Toolbox's registration.
     *
     * Throws `NotAuthenticatedException` for an invalid token, and `NotAuthorizedException` for a
     * valid token without the app role.
     */
    String validateAccessToken(String token) {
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
        return payload.azp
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
