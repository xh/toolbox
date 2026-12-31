package io.xh.toolbox.security

import grails.testing.services.ServiceUnitTest
import io.xh.hoist.json.JSONSerializer
import io.xh.hoist.test.HoistUnitTest
import org.jose4j.jwk.JsonWebKeySet
import org.jose4j.jwk.RsaJsonWebKey
import org.jose4j.jwk.RsaJwkGenerator
import org.jose4j.jws.AlgorithmIdentifiers
import org.jose4j.jws.JsonWebSignature
import spock.lang.Shared
import spock.lang.Specification

/**
 * Tests which ID tokens {@link AuthZeroTokenService} accepts, with tokens signed by a local key that
 * stands in for Auth0's published signing key.
 */
class AuthZeroTokenServiceSpec extends Specification implements ServiceUnitTest<AuthZeroTokenService>, HoistUnitTest {

    @Shared RsaJsonWebKey signingKey = createKey()
    @Shared RsaJsonWebKey otherKey = createKey()

    def setup() {
        testConfigService.registerTypedConfig('auth0Config', Auth0Config)
        testConfigService.set('auth0Config', [clientId: 'test-client', domain: 'auth.example.com'])
        service._jwks = new JsonWebKeySet(signingKey)
    }

    def 'a valid token with a verified email is accepted'() {
        when:
        def result = service.validateToken(createToken())

        then:
        result.email == 'alice@example.com'
        result.name == 'Alice'
        result.picture == 'https://example.com/alice.png'
    }

    def 'a token is rejected when email_verified is #value'() {
        expect:
        service.validateToken(createToken(email_verified: value)) == null

        where:
        value << [false, null, 'false', 'true', 1]
    }

    def 'a token without an email_verified claim is rejected'() {
        given:
        def claims = defaultClaims()
        claims.remove('email_verified')

        expect:
        service.validateToken(sign(claims)) == null
    }

    def 'a token is rejected for #reason'() {
        expect:
        service.validateToken(createToken(overrides)) == null

        where:
        reason             | overrides
        'another audience' | [aud: 'other-client']
        'being expired'    | [exp: 1000]
        'a missing sub'    | [sub: null]
        'a missing email'  | [email: null]
    }

    def 'a token signed by another key is rejected'() {
        expect:
        service.validateToken(sign(defaultClaims(), otherKey)) == null
    }

    //------------------------
    // Implementation
    //------------------------
    private String createToken(Map overrides = [:]) {
        sign(defaultClaims() + overrides)
    }

    private Map defaultClaims() {
        [
            sub: 'auth0|alice',
            aud: 'test-client',
            exp: System.currentTimeMillis().intdiv(1000) + 3600,
            email: 'alice@example.com',
            email_verified: true,
            name: 'Alice',
            picture: 'https://example.com/alice.png'
        ]
    }

    private String sign(Map claims, RsaJsonWebKey key = signingKey) {
        def jws = new JsonWebSignature()
        jws.payload = JSONSerializer.serialize(claims)
        jws.algorithmHeaderValue = AlgorithmIdentifiers.RSA_USING_SHA256
        jws.keyIdHeaderValue = 'test-key'
        jws.key = key.privateKey
        jws.compactSerialization
    }

    private static RsaJsonWebKey createKey() {
        def ret = RsaJwkGenerator.generateJwk(2048)
        ret.keyId = 'test-key'
        ret
    }
}
