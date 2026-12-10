# Verification report

**Date:** 2026-11-30

## Repeatable browser regression suite

The persistent Chromium suite covers the six module workflows (journey planning, traffic observations, incident review, driver sessions/events, road reports, and fleet comparisons) plus dashboard filters, refresh, CSV export, print, theme, and map-layer toggles. It also checks editable journey factors and segment math, bounded signal phase timing, incident response categories, the overspeed warning, server-side road-impact duplicate suppression, tanker route rejection, phone-width layouts, an empty activity state, and a failed road-report request.

### Run it

Start the development API and web workflows, then run:

```sh
pnpm --filter @workspace/scripts run test:mobility-browser
```

The defaults target the local development web app at `http://localhost:22817` and API at `http://localhost:8080/api`. Override them only with local development URLs:

```sh
WFEO_TEST_WEB_URL=http://localhost:22817 \
WFEO_TEST_API_URL=http://localhost:8080/api \
pnpm --filter @workspace/scripts run test:mobility-browser
```

Mutating browser checks require a signed-in Clerk test session. Set `WFEO_TEST_STORAGE_STATE` to a private local Playwright storage-state file; keep it out of Git and never reuse a production session. Without it, the runner stops before submitting writes and explains the missing session.

The test runner rejects non-loopback hosts, HTTPS targets, API URLs outside `/api`, and `NODE_ENV=production`. It uses the local Chromium executable at `/repl/tools/bin/chromium` by default; set `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH` if Chromium is installed elsewhere. Each run creates uniquely labeled demonstration records in the development database, including a completed driver session. Records are not deleted. Never point the development API at a production database.

## Previous verification report

## Results

- `pnpm -w run typecheck` — passed across the workspace.
- `PORT=5000 BASE_PATH=/mobility-platform pnpm -w run build` — passed across the workspace, including the API server, web app, and component preview.
- API health, summary, traffic, incident, driver-event/session, road-report, vehicle, and notification reads — returned successful responses.
- 48 API assertions passed: all read endpoints, valid creates and updates across the six workflows, read-after-write checks for fleet history and shared activity, validation failures (400), not-found responses (404), and active/completed driver-session conflict handling (409).
- Fleet comparison results now persist in a history endpoint and are included in the shared activity feed; saved journey and fleet options restore after reload, and older saved comparisons can be selected. Every fleet route is flagged for unverified road suitability, including older saved results.
- Preview was visually checked at desktop size for the homepage, architecture page, journey planner, fleet module, and dashboard, plus 402 × 874 mobile views of the journey planner, fleet module, and dashboard. The homepage retains its existing cinematic hero; architecture headings now have readable contrast.
- Browser preview logs showed no application errors. The React DevTools informational message is expected in development.
- Client loading is code-split: the public landing page does not eagerly load the map and chart bundles.

## Development records added during smoke testing

API checks wrote demonstration-only records to the development database: one `AUDIT ONLY` vehicle profile, one journey, one simulated traffic observation, one incident left under review, one completed simulated driver session with one linked event, one resolved road report, and one saved fleet comparison. An earlier test also moved a seeded road report to under review with three supporting observations. The test vehicle's cargo value was restored after its update check. No production data was changed.

## Scope limits

- Browser automation is targeted, not an exhaustive cross-browser or accessibility audit. Signed-in pages are tested only through the local test harness; the preview screenshot browser does not sign in.
- Google Maps may provide route distance and time when the server connector and regional coverage work; the development runtime previously fell back to modeled routes. Camera feeds, traffic sensors, transit schedules, official road restrictions, emergency dispatch, signal control, and phone sensors are not connected.
- Journey costs are unitless scenario values, not local fares or currency. Journey emissions use editable demonstration factors, not official local data. Signal phase intervals and fleet road profiles are simulations, not engineering approval or real-road clearance.
- Fleet routes remain unverified without official road restrictions. A sample profile that passes only means it is scenario-compatible. Real driver, incident, fleet, or agency data must not be entered.
- Every mobility API write requires a signed-in Clerk session and same-origin request. The public interface is read-only until sign-in; this is still a demonstration and not an operational data service.
- The map depends on public OpenStreetMap tile availability; all straight-line preview paths are illustrative, not navigable road routes.

## Production-readiness follow-up

- The full workspace typecheck and build passed. The exact static-artifact build command, with its required `PORT` and `/` base path, also passed.
- The rendered homepage was checked at desktop and mobile sizes. Direct navigation to `/about`, `/platform`, `/prototype/traffic`, and `/dashboard` worked; `/dashboard` loaded API-backed records.
- Route metadata was checked in a browser for the homepage, a public page, a prototype page, the dashboard, and a nonexistent route. Titles, descriptions, canonical links, and 404 `noindex` behavior matched expectations.
- The 1200×630 social image, SVG/PNG/ICO favicon set, Apple icon, Android icons, and web manifest all exist and returned successful local responses.
- The production build generated `robots.txt` and a 20-route sitemap for the currently verified published domain. `VITE_SITE_URL` can override that base for a custom domain or path prefix.
- API root readiness and `/api/healthz` returned 200 in development and production mode. Production-mode responses included baseline security headers and did not grant CORS access to an unrelated origin; same-origin website requests remained functional.
- Automated dependency, static-analysis, and privacy/dataflow scans returned no findings after upgrading the moderate `postcss-selector-parser` advisory to a fixed version.
- No new production deployment was made during these checks. Publish the updated build before expecting the live site or third-party link-preview caches to show these assets and metadata.

## Team page verification

- The new `/team` route returned 200 directly; the homepage also returned 200 after the web workflow restarted.
- The team page was visually checked at desktop (1280 × 900) and mobile (402 × 874) sizes. The homepage was checked to confirm its approved hero composition remained intact; only the requested Team navigation link was added.
- The home navigation, site footer, and public-page Project dropdown link to the team page. The page includes the four supplied member profiles, the separately labeled Project Mentor, and the confirmed spelling “Alaa Hany.”
- The full workspace typecheck and production build passed. The build includes a separate team-page code chunk and the 20-route sitemap entry for `/team`.
- The page sets route-specific title and description metadata through the shared SEO helper. No new production deployment was made during these checks.

## Dashboard UI bug fix

- The toolbar controls were not disabled: their shared secondary-button rule forced dark text, which became nearly invisible on the dashboard's dark surface. The compact tablet breakpoint also placed six metrics in two columns, creating a tall three-row block before the charts.
- Added explicit dark-theme button, metric, and focus colors. The metric grid now uses three columns at intermediate widths and returns to two columns on narrow phones; no fixed-height workaround was added.
- Verified all six metric widgets and chart panels mounted with API data. Print styling hides navigation and toolbar controls; the print-to-PDF path generated a PDF successfully. The Light control toggled back to the light theme.
- Checked dark mode at 914 × 596, the compact 457 CSS-pixel layout at 2× device scale, and the light dashboard at 402 × 874. No browser application errors appeared.

## Functionality completion audit

- All 20 declared routes returned HTTP 200 when opened directly: the homepage, public engineering pages, team page, prototype overview, six module routes, and dashboard.
- The local route-selection smoke test passed 25 assertions. It verified journey and fleet route alternatives, valid and invalid route selections, persistence after list reload, selected-route activity details, and the selected journey emissions flowing into the shared summary.
- Local Chromium interaction checks passed 39 assertions across all six modules and the dashboard: forms, route comparison/selection, traffic and road filters, incident and maintenance status changes, driver session start/event/end, dashboard refresh/theme/map layer/filters/CSV/print, and empty states.
- Responsive screenshots covered the homepage on desktop and phone, journey planner on desktop, traffic/fleet/incident/driver pages on phone, and road monitoring on tablet. Browser logs contained no application errors.
- The latest test run therefore passed 64 assertions (25 API, 39 browser); the earlier 48-assertion API run listed above was not rerun as part of this final pass.
- Smoke testing added ten test-labeled demonstration records to the local development database: one journey, traffic observation, incident, driver session and event, road report, vehicle, and fleet comparison, plus one route-selection comparison pair. The driver session was completed; no records were deleted or production data changed. The API test refuses non-local hosts.
- `PORT=5000 BASE_PATH=/mobility-platform pnpm -w run build` — passed after the final code and smoke-test additions; it includes the full workspace typecheck and production builds for the API and web artifacts.

### Verification limits

- The browser regression suite covers targeted paths, not an exhaustive cross-browser or accessibility audit. Mutating checks require an authenticated local test state; the no-session screenshot browser cannot submit signed-in changes.

## Current engineering update

- `pnpm run typecheck` — passed across the workspace after the API contract and application changes.
- `PORT=5000 BASE_PATH=/mobility-platform pnpm -w run build` — passed for the API, web app, and component-preview packages.
- API calculation tests — 10 passed, covering segment emissions math, signal timing bounds and interval ordering, incident response categories, speed-warning threshold/cooldown, road-impact classification, and fleet restriction selection.
- API access-control tests — 6 passed, including authenticated-write boundaries and audit-data minimization.
- Visual snapshots were inspected for the full dashboard, the new Cost Efficiency page, and the road-conditions module at 402 × 874. The dashboard showed shared records and the new operational-readiness boundary; public pages retained the existing editorial style.
- The mutation browser suite did not complete because this environment has no signed-in Clerk test session. The anonymous preview correctly disables writes. The runner now accepts a private local Playwright state file through `WFEO_TEST_STORAGE_STATE`; that file must not be committed or be a production session.
- No real camera, phone-sensor, dispatch, signal-controller, official road-restriction, or local fares/emissions integration was tested or enabled.

## Responsive, performance, and keyboard verification — 2026-12-06

- `PORT=5000 BASE_PATH=/mobility-platform pnpm -w run build` — passed. The full workspace typecheck also passed. API calculation tests passed 10/10 and access-control tests passed 6/6.
- `pnpm --filter @workspace/scripts run test:responsive` — passed 270/270 route-and-viewport combinations across 27 routes and 10 sizes: 320 × 640, 375 × 812, 431 × 932, 600 × 900, 768 × 1024, 1024 × 768, 1280 × 800, 1440 × 900, 1920 × 1080, and 844 × 390 landscape. No horizontal overflow, off-screen controls, touch targets under 44 × 44 px at tablet/mobile widths, broken images, or browser runtime errors were found. Public, dashboard, and workbench mobile menus were opened and used to navigate.
- `WFEO_TEST_ACCESSIBILITY_ONLY=1 WFEO_TEST_WEB_URL=http://127.0.0.1 WFEO_TEST_API_URL=http://localhost:8080/api pnpm --filter @workspace/scripts run test:mobility-browser` — passed 52 read-only accessibility assertions. The check verifies predictable tab order, visible focus rings, keyboard operation of refresh scheduling, theme and map-layer state, CSV export, and labeled dashboard filters. It performs no writes.
- The production-preview browser checks recorded no layout shifts above 0.0011. At 390 × 844, the homepage recorded 508 ms FCP, 624 ms LCP, and 0.0000 CLS; `/about` recorded 476 ms FCP, 816 ms LCP, and 0.0011 CLS; `/dashboard` recorded 376 ms FCP, 784 ms LCP, and 0.0002 CLS. These are single local Chromium samples, not production guarantees.
- Homepage app assets transferred 187 KB, compared with 390 KB in the earlier same-preview baseline (about 52% less). The homepage no longer downloads chart or map code; dashboard charts and Leaflet maps load only from routes/components that need them. The hero now serves responsive WebP variants (31 KB at 640 px and 79 KB at 1024 px); the original JPEG remains as a fallback.
- Repeated the build with the dashboard, public engineering, and prototype code in separate route chunks. The original homepage composition, navigation, and typography were not redesigned.
- The cost-efficiency page now labels the $200–$500 monthly pilot budget and potential >90% hardware-CAPEX reduction as estimates, defines a one-district/ten-intersection one-month pilot, lists excluded costs, and distinguishes future camera, offline-edge, accessibility, and revenue ideas from implemented functionality.
- This environment did not have Lighthouse installed, so no Lighthouse score or Total Blocking Time is claimed. The measurements above came from Chromium Performance APIs. This pass did not test a physical screen reader, signed-in mutations, or physical iOS, Android, Safari, Firefox, or Edge devices.

## Screen-reader verification — 2026-12-10

- Tested Orca 48.2 with Chrome for Testing / Chromium 124 through the AT-SPI accessibility bus. Orca detected the browser, and the eSpeak-NG speech engine initialized.
- Verified the dashboard tab order through the primary navigation and refresh controls, keyboard operation of the refresh menu, checked/pressed state for auto-refresh interval and theme, the traffic-layer name and state, and CSV download activation.
- Refreshed the dashboard and verified its polite live status changes. The live region now contains only the changing “last updated” text; the static data-source note is outside it to avoid repeating the full disclaimer.
- The browser/AT session validated accessible nodes and state changes, but this environment cannot provide a human listening assessment of the spoken phrasing. Physical VoiceOver/TalkBack testing remains outstanding.

### Repeat the responsive checks

Build the app, start a local production preview, then run the browser matrix:

```sh
PORT=5000 BASE_PATH=/mobility-platform pnpm -w run build
PORT=5000 BASE_PATH=/mobility-platform pnpm --filter @workspace/mobility-platform exec vite preview --host 127.0.0.1 --port 4173
pnpm --filter @workspace/scripts run test:responsive
```

Set `WFEO_TEST_WEB_URL` to another local preview URL when needed. The responsive runner rejects non-local hosts and uses the installed Chromium executable at `/repl/tools/bin/chromium` by default.

For the dashboard-only keyboard and accessible-name checks, run the read-only browser mode against the local app and API:

```sh
WFEO_TEST_ACCESSIBILITY_ONLY=1 \
WFEO_TEST_WEB_URL=http://127.0.0.1 \
WFEO_TEST_API_URL=http://localhost:8080/api \
pnpm --filter @workspace/scripts run test:mobility-browser
```
