### New Features

* Added a Chat Kit tab to the desktop app, a tour of `@xh/hoist-chat-kit`, XH's new library of chat
  components for Hoist apps.
  * Each major component has a playground. Scripted conversations run without a server or model.
  * Integration pages show a full `chatWorkspace` and a live Claude chat with tools that act on
    the app.
  * Generative UI pages show built-in and app-defined components, document and shared state, and
    each UI format the kit reads.
  * The OpenUI Lab renders OpenUI Lang programs from a live model or a replay with Hoist
    components as they stream.
* Added the Chat Kit docs to the Docs tab.

### Technical

* Added `LlmService` to relay the Anthropic Messages API for the live Chat Kit demos. Access needs
  the `ACCESS_LLM_FEATURES` role. Configure it with the `llmApiKey` and `llmConfig` configs.

### Libraries

* @xh/hoist-chat-kit `3.1` - new
* @openuidev/lang-core `1.1` - new
* zod `4.6` - new
