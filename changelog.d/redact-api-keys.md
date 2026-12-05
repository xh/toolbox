### Technical

* Kept API keys out of request URLs in errors and traces. `WeatherService` now sets `redactUrls` on
  its `JSONClient`, as OpenWeatherMap only takes its key in the URL. `NewsService` now sends its key
  in the `X-Api-Key` header instead of the URL.
