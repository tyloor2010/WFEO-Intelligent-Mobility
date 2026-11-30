---
name: WFEO route-level bundles
description: Lazy-loading boundaries for heavyweight map and chart libraries in the mobility platform.
---

Keep Leaflet and Recharts behind lazy route or component imports rather than forced `manualChunks` assignments. In the current Vite build, manually assigned map and chart chunks were emitted as module preloads from the application entry, so public pages downloaded libraries they did not render.

**Why:** The homepage and public engineering content do not use interactive maps or dashboard charts; eager downloads increased transfer size and delayed initial rendering.

**How to apply:** Before adding or restoring manual chunk assignments, inspect `dist/public/index.html` for entry-level `modulepreload` links and compare the actual homepage resource requests. Keep maps and charts lazy unless a common route needs them.
