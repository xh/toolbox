### Technical

* Moved saved state in demos, most example apps and admin tests from local storage and preferences
  to session storage. Layouts, favorites and #TODO tasks survive a reload, but reset to their
  defaults when the browser tab closes.
  * The Contact app still saves to a preference, and the docs viewer still uses local storage.
  * Removed the `todoTasks`, `mobileHomeWidgets` and `cubeTestUserDims` preferences.
