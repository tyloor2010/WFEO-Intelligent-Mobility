---
name: Leaflet map lifecycle
description: Avoid delayed Leaflet callbacks running after a map is removed.
---

Cancel delayed callbacks associated with a Leaflet map before removing the map during component cleanup.

**Why:** A delayed size invalidation can fire after teardown and raise a browser error while switching layers or navigating away.

**How to apply:** When a map effect schedules timers or other deferred work, retain the handles and cancel them in cleanup before calling `map.remove()`.
