### New Features

* Added an OpenUI Lab to the Chat Kit tab - a testbed where a model answers in OpenUI Lang and
  `@xh/hoist-chat-kit` renders each program with Hoist components as it streams. A live page asks
  Claude through the Toolbox server, with tools that read the sample portfolio and show large
  results by reference. A replay page streams scripted or pasted programs with no model.
  * Programs run with state: inputs bind `$variables`, `Query()` reads the data tools again when
    one changes, and forms send their values as a message. A program cannot change data.
  * An inspector beside each chat shows the prompt, and each program of the latest reply with
    what rendered, fell back or was dropped.
  * Eight replays show what an app would draw: a portfolio brief by reference, fund cards with
    follow-up actions, a time series in three panes, a chart fed by a live `Query()`, a waterfall
    beside a pie, a risk view, a form, and buttons that set and reset state. A new
    `compare_prices` tool reads several symbols in one call.
* Grouped the Chat Kit tab's generative UI pages under a Generative UI heading, with the OpenUI
  Lab.
* Renamed the Generative UI page to Built-in Components. Its review now charts the book against
  its benchmark with the kit's time series chart, rebased to percent, and its follow-up flags a
  breach with a callout. The Live Model page gets every built-in component, including both new
  charts.
* Added an App Components page to the Chat Kit tab. A liquidity ladder, a `ChatUiComponentSpec`
  the app writes, shows how many days each position takes to sell at a share of its daily volume.
  The user switches the rate on the card through a state prop, and the ladder sorts and colors
  itself again.
* Added a Document State page with a trade ticket. An adapter gives its document a
  `ChatUiStateSpec`, the inputs write the side and quantity through bindings, and its buttons run
  `state` actions, one with a `disabledReason`.
* Added a UI Formats page to the Chat Kit tab. One answer arrives over each wire the kit reads - a
  component tool, a tag in the text, a `show_ui` document, an `xh.chat.ui` data part, OpenUI Lang
  in the text, and a custom protocol through a `ChatUiAdapter`. Each reply shows its wire, and the
  rail shows the prompt the catalog writes for each mode.
* Added a Shared State page to the Chat Kit tab. A scripted agent shares its plan as AG-UI state,
  a panel beside the chat renders it, and the user edits it between turns. The app's selected desk
  rides along with every run through `prepareAgentState`.

### Libraries

* @openuidev/lang-core `1.1` - new, at the exact version that `@xh/hoist-chat-kit` takes as a
  peer
* zod `4.6` - new, as the peer that `@openuidev/lang-core` requires
