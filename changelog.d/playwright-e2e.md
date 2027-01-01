### Technical

* Added a Playwright end-to-end suite in `playwright/`. Its smoke crawl visits every route of every
  client app in light and dark themes, and fails on console errors, HTTP errors and error dialogs.
  Behavior specs drive the grid, form and tab demos through new `testId`s on those pages. The
  app-agnostic toolkit in `playwright/hoist/` is meant to move into `@xh/hoist`.
