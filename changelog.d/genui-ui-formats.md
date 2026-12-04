### New Features

* Added an OpenUI Lab to the Chat Kit tab - a testbed where a model answers in OpenUI Lang and
  `@xh/hoist-chat-kit` renders each program with Hoist components as it streams. A live page asks
  Claude through the Toolbox server, with tools that read the sample portfolio and show large
  results by reference. A replay page streams scripted or pasted programs with no model.
  * Programs run with state: inputs bind `$variables`, `Query()` reads the data tools again when
    one changes, and forms send their values as a message. A program cannot change data.
  * An inspector beside each chat shows the prompt, each program of the latest reply with what
    rendered, fell back or was dropped, and a log of the tool calls that programs made.
  * A time series chart from the kit draws price history with a zoomable time axis. Replays show
    price, daily change colored by sign and volume in three panes, symbols compared in percent, a
    chart fed by a live `Query()`, and charts that say why they cannot draw, such as rows that
    repeat a day. A new `compare_prices` tool reads several symbols in one call, and price
    history adds each day's change. A volume pane shows its axis in thousands beside prices in
    currency.
  * A category chart from the kit draws values across sectors and funds. Replays show P&L by
    sector with its return as a line on a second axis, P&L split by fund and stacked, each fund's
    share of a sector, a waterfall of P&L by sector with subtotals and a total, a waterfall whose
    type a control switches to columns and back, a pie of gross exposure, a chart fed by a live
    `Query()` with a type the user picks, and charts that say why they cannot draw, such as rows
    that repeat a category. Positions now carry their gross market value and return.
* Gave the Chat Kit tab's Generative UI and Live Model pages every built-in component, from the
  callout and tree map to tab containers, cards and forms. A scripted risk picture shows a breach
  callout, a tree map of the book, sector detail in a tab container inside a card and a form whose
  button sends its values.
* Added a trade ticket with state to the Generative UI page. An adapter gives its document a
  `ChatUiStateSpec`, the inputs write the side and quantity through bindings, and its buttons run
  `state` actions, one with a `disabledReason`.
* Added a UI Formats page to the Chat Kit tab. One answer arrives over each wire the kit reads - a
  component tool, a tag in the text, a `show_ui` document, an `xh.chat.ui` data part, OpenUI Lang
  in the text or in a data part, and a custom protocol through a `ChatUiAdapter`. Each reply shows
  its wire, and the rail shows the prompt the catalog writes for each mode.
* Added a Shared State page to the Chat Kit tab. A scripted agent shares its plan as AG-UI state,
  a panel beside the chat renders it, and the user edits it between turns. The app's selected desk
  rides along with every run through `prepareAgentState`.

### Libraries

* @openuidev/lang-core `1.1` - new, at the exact version that `@xh/hoist-chat-kit` takes as a
  peer
* zod `4.6` - new, as the peer that `@openuidev/lang-core` requires
