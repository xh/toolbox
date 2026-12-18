package io.xh.toolbox.app


import io.xh.hoist.BaseService
import io.xh.hoist.cachedvalue.CachedValue
import io.xh.hoist.config.ConfigService
import io.xh.hoist.http.JSONClient
import io.xh.toolbox.NewsItem
import org.apache.hc.client5.http.classic.methods.HttpGet
import org.springframework.web.util.HtmlUtils

import static io.xh.hoist.util.DateTimeUtils.getMINUTES


class NewsService extends BaseService {

    String telemetryPrefix = 'toolbox.news'

    static clearCachesConfigs = ['newsSources', 'newsApiKey']

    ConfigService configService

    /**
     * Example of a CachedValue being used for caching + expiry via `expireTime` directive.
     * No proactive Timer-based refresh in this service - instead the first caller who comes across
     * an empty or expired cache (on any instance) will trigger a refresh that is replicated to all.
     */
    private CachedValue<List<NewsItem>> _newsItems = createCachedValue(
        name: 'newsItems',
        expireTime: {configService.getInt('newsRefreshMins') * MINUTES},
        replicate: true
    )

    List<NewsItem> getNewsItems() {
        _newsItems.getOrCreate { loadNews() }
    }

    //------------------------
    // For status monitor
    //------------------------
    Date getLastTimestamp() {
        return newsItems ? newsItems[0].published : null
    }

    //------------------------
    // Implementation
    //------------------------
    private List<NewsItem> loadNews() {
        span('getNews').run {
            def sources = configService.getMap('newsSources').keySet().toList(),
                sourcesParam = sources.join(','),
                request = new HttpGet("https://newsapi.org/v2/top-headlines?sources=${sourcesParam}")
            request.setHeader('X-Api-Key', configService.getString('newsApiKey'))
            def response = client.executeAsMap(request)

            def articles = response.articles,
                ret = []
            articles.eachWithIndex { Map article, idx ->
                if (article.publishedAt) {
                    def cleanPubString = article.publishedAt.take(19) + 'Z'
                    ret << new NewsItem(
                        id: idx,
                        source: article.source.name,
                        title: cleanText(article.title),
                        author: article.author,
                        text: cleanText(article.description),
                        url: article.url,
                        imageUrl: article.urlToImage,
                        published: Date.parse("yyyy-MM-dd'T'HH:mm:ssX", cleanPubString)
                    )
                }
            }

            logDebug("Loaded ${ret.size()} news items.")

            return ret
        }
    }

    /**
     * Normalize free-text fields from the news feed for display: strip any embedded HTML markup
     * (some sources/aggregators include tags or list fragments in titles/descriptions), decode
     * HTML entities, and collapse runs of whitespace.
     */
    private static String cleanText(String raw) {
        if (!raw) return raw
        HtmlUtils.htmlUnescape(raw.replaceAll(/<[^>]*>/, ' ')).replaceAll(/\s+/, ' ').trim()
    }

    private JSONClient _jsonClient
    private JSONClient getClient() {
        _jsonClient ?= new JSONClient()
    }

    void clearCaches() {
        _jsonClient = null
        if (isPrimary) {
            _newsItems.clear()
        }
        super.clearCaches()
    }

    Map getAdminStats() {[
        config: configForAdminStats('newsSources', 'newsApiKey')
    ]}
}
