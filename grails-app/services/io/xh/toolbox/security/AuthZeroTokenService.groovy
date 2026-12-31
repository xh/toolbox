package io.xh.toolbox.security

import io.xh.hoist.BaseService
import io.xh.hoist.config.ConfigService
import io.xh.hoist.http.JSONClient
import org.apache.hc.client5.http.classic.methods.HttpGet
import org.jose4j.jwk.JsonWebKeySet
import org.jose4j.jwk.VerificationJwkSelector
import org.jose4j.jws.JsonWebSignature

import static io.xh.hoist.json.JSONParser.parseObject
import static java.lang.System.currentTimeMillis

/**
 * Decodes and validates ID tokens issued by Auth0, the primary/default OAuth provider for Toolbox.
 */
class AuthZeroTokenService extends BaseService {

    String telemetryPrefix = 'toolbox.auth'

    static clearCachesConfigs = ['auth0Config']

    AuthenticationService authenticationService
    ConfigService configService

    private JsonWebKeySet _jwks

    Map getClientConfig() {
        return [
            provider: 'AUTH_ZERO',
            *: config.formatForJSON()
        ]
    }

    void init() {
        super.init()

        // Fetch JWKS eagerly so it's ready for potential burst of initial requests after startup.
        if (authenticationService.oauthProvider == 'AUTH_ZERO') {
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
                def jws = new JsonWebSignature()
                jws.setCompactSerialization(token)

                def selector = new VerificationJwkSelector(),
                    jwk = selector.select(jws, jsonWebKeySet.jsonWebKeys)
                if (!jwk?.key) throw new RuntimeException('Unable to select valid key for token from loaded JWKS')

                jws.setKey(jwk.key)
                if (!jws.verifySignature()) throw new RuntimeException('Token failed signature validation')
                def payload = parseObject(jws.payload)

                logDebug('Token parsed successfully', payload)

                if (payload.aud != clientId) {
                    throw new RuntimeException('Token aud value does not match expected value from clientId')
                }
                if (payload.exp * 1000L < currentTimeMillis()) {
                    throw new RuntimeException('Token has expired')
                }
                if (!payload.sub || !payload.email) {
                    throw new RuntimeException('Token is missing sub or email')
                }
                // Users are keyed by email, so accept only an email that Auth0 has verified.
                if (payload.email_verified != true) {
                    throw new RuntimeException('Token email has not been verified')
                }

                return new TokenValidationResult(
                    email: payload.email,
                    name: payload.name,
                    picture: payload.picture
                )
            }
        } catch (Exception e) {
            logDebug('Exception parsing JWT', e)
            return null
        }
    }

    //------------------------
    // Implementation
    //------------------------
    private JsonWebKeySet getJsonWebKeySet() {
        _jwks ?= createKeySet()
    }

    private JsonWebKeySet createKeySet() {
        def url = "https://$domain/.well-known/jwks.json"
        span('getAuth0JWKS')
            .logInfo(['Fetching JWKS', url])
            .run {
                def jwksJson = (new JSONClient()).executeAsString(new HttpGet(url)),
                    ret = new JsonWebKeySet(jwksJson)
                if (!ret.jsonWebKeys) {
                    throw new RuntimeException('Unable to build valid key set from remote JWKS endpoint.')
                }
                ret
            }
    }

    private Auth0Config getConfig() {
        configService.getObject(Auth0Config)
    }

    private String getClientId() {
        config.clientId
    }

    private String getDomain() {
        config.domain
    }

    void clearCaches() {
        super.clearCaches()
        _jwks = null
    }

    Map getAdminStats() {[
        config: configForAdminStats('auth0Config'),
        jwks: jsonWebKeySet.toJson()
    ]}
}
