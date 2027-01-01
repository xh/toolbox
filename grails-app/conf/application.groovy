import grails.util.Environment
import io.xh.hoist.configuration.ApplicationConfig

ApplicationConfig.defaultConfig(this)

// Origins allowed for CORS and WebSocket connections. Must include Toolbox's own URL.
if (!Environment.developmentMode) {
    grails.cors.allowedOriginPatterns = ['https://*.xh.io']
}

hibernate {
    show_sql = false
}
