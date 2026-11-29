### New Features

* Added an OpenUI Lab to the Chat Kit tab - a testbed where a model answers in OpenUI Lang and
  `@xh/hoist-chat-kit` renders each program with Hoist components as it streams. A live page asks
  Claude through the Toolbox server, with tools that read the sample portfolio and show large
  results by reference. A replay page streams scripted or pasted programs with no model.
  * Programs run with state: inputs bind `$variables`, `Query()` reads the data tools again when
    one changes, and forms send their values as a message. A program cannot change data.
  * An inspector beside each chat shows the prompt, each program of the latest reply with what
    rendered, fell back or was dropped, and a log of the tool calls that programs made.

### Libraries

* @openuidev/lang-core `1.1.0` - new, at the exact version that `@xh/hoist-chat-kit` takes as a
  peer
* zod `4.6` - new, as the peer that `@openuidev/lang-core` requires
