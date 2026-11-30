# WFEO Intelligent Mobility Platform — Engineering Notes

## System overview

The web app serves the approved WFEO landing page, public engineering content, six connected mobility demonstrations, and an operational dashboard. The demonstration modules share a PostgreSQL data model through the application API.

```text
React + Wouter
  └─ generated React Query hooks
      └─ OpenAPI client
          └─ Express API (/api)
              ├─ Zod request/response validation
              └─ Drizzle ORM → PostgreSQL
```

The OpenAPI document in `lib/api-spec/openapi.yaml` is the API contract. Regenerate the React hooks and validators after changing it. Database schema definitions are in `lib/db/src/schema/`.

## Demonstration modules

- **Journey planning:** compares fastest, lowest-estimated-carbon, and lowest-estimated-cost alternatives across walking, transit, car, bicycle, and a transit/walk combination. Every segment exposes factor, occupancy, distance, duration, and unitless cost. Editable emissions factors begin as non-local examples.
- **Traffic intelligence:** accepts simulated density and vehicle counts, estimates a queue, and generates a bounded timing suggestion with yellow/all-red and pedestrian-clearance intervals. The example values are not local signal standards, and an authorized human must review any recommendation. No camera or controller is connected.
- **Incident review:** classifies a sample event, derives a recommended response category, creates a simulated notice, and lets a signed-in user advance review status. No emergency, fire, police, or maintenance service is contacted.
- **Driver safety:** records explicitly simulated events and persistent session start/end times. Speed warnings use a configurable demo threshold and a 30-second audio cooldown. GPS, speed sensors, accelerometers, and gyroscopes are not read.
- **Road conditions:** accepts user reports or simulated impact values, suppresses repeated sample-location events for 60 seconds, and tracks a possible issue through human verification and maintenance review. A single impact is not proof of a defect.
- **Fleet optimization:** synthetic road profiles can reject an option that conflicts with sample width, cargo, or hazardous-cargo rules. Google Maps may provide route distance/time, but it does not validate access, height, weight, condition, or authority restrictions. A fuel-truck route remains unapproved without route-specific evidence.

The dashboard reads the shared summary and activity endpoints, supports search/source filtering, manual refresh, optional slow refresh, CSV exports, and browser print/PDF.

## Calculation boundaries

Google Maps Routes API may supply route distance and duration when the server connector, mode, and region return a result. Coverage varies; provider failure or unsupported modes use explicitly labeled scenario fallbacks. The development API runtime did not expose a usable connector during local verification. Check the [Routes API coverage reference](https://developers.google.com/maps/documentation/routes/coverage) and [Google Maps Routes policies](https://developers.google.com/maps/documentation/routes/policies) before expanding supported regions or use cases. No local traffic density is blended into provider travel time.

Journey emissions are calculated per segment as `distance × factor ÷ occupancy`; the app exposes editable kg CO₂e per vehicle-kilometre assumptions. Defaults are demonstration examples, not official or local values. Walking and cycling factors cover direct operational emissions only. Journey costs and fleet scores are unitless scenario values—not local fares, currency, or validated production optimization. Fuel is modeled from the profile and distance.

Signal green suggestions are bounded by the displayed demonstration configuration and include fixed yellow, all-red, pedestrian-walk, and clearance intervals. They do not account for real intersection geometry, phase plans, legal standards, or field conditions. Human approval remains mandatory.

Synthetic fleet profiles can reject an illustrative option when sample width, cargo, or hazardous-cargo rules fail. Passing a sample rule means only scenario-compatible; it does not establish that a physical route is safe, legal, or accessible. Missing restriction evidence means unverified. Hazardous-cargo routes are not recommended from Google Maps route data alone.

When a Google route polyline is returned, the API decodes it in memory to match local traffic observations within 150 metres and unresolved road reports within 250 metres. Only spatially matched records are included in the current response; they are labeled as simulated or user-submitted context, do not change Google travel times or fleet scores, and are never saved with Google route data. The returned geometry is not exposed to the browser map.

OpenStreetMap route-preview lines remain straight-line illustrations between editable sample coordinates for scenario-only results. They are not turn-by-turn guidance, road geometry, or route-safety assessments. A Google Maps directions link opens the provider map instead of drawing Google content over OpenStreetMap. Saved journey and fleet records store modeled alternatives only; live Google Maps results and route selections remain in the current page state, are returned with `Cache-Control: no-store`, and are not persisted or cached.

## External services and privacy

The application uses the Replit Google Maps Platform connector from server-side code for Routes API requests when available; no Maps API key is placed in client code. Google receives the submitted origin and destination when a live route request is made. Its returned route data is not persisted, cached, or drawn over the OpenStreetMap map. Public OpenStreetMap tiles continue to use OSM attribution.

The connector was connected in the workspace, but the current development server runtime did not expose a usable Google Maps connection during implementation; route requests therefore returned the disclosed scenario fallback in local verification. Live data should be considered available only when the API response reports Google Maps as its source.

The public `/privacy` and `/terms` pages disclose the student-project status, contact, 18+ audience, processors, route-data handling, and that paid plans are planned but not active. The project has no registered legal entity or supplied jurisdiction, so these pages are explicitly drafts and require legal review before production or commercial use.

Camera feeds, computer-vision inference, physical traffic sensors, dispatch, phone sensors, official road restrictions, and live signal-control integrations are not connected. Local traffic and road reports are demonstrations or user submissions. The spoken warning is a local simulation triggered by a user action, not an in-motion safety system. Do not enter real driver, incident, or operational data.

## Access control and operational boundary

- Landing pages, dashboard reads, and demonstration records remain publicly viewable. The public demonstration is read-only until a visitor signs in with the app's Clerk account.
- Every mobility API write requires a signed-in Clerk session and a same-origin browser request. An in-process limit of 30 writes per account per minute applies, and JSON request bodies are capped at 64 KB. Before running multiple API instances, replace the in-process limiter with a shared store.
- Existing write routes only create or update demonstration scenarios. Their source values and response labels remain simulated or user-submitted examples; there is no API route for real operational incidents, drivers, sessions, or fleet records.
- Any future operational write route must also use `requireOperationsRole`. Operator access is denied by default and is granted only to exact Clerk user IDs in the server-only `MOBILITY_OPERATIONS_USER_IDS` setting. Do not accept a client-provided role, mode, or source as proof of authorization.
- Authenticated write attempts produce structured audit log events containing the signed-in actor ID, action, record type and available record ID, changed field names, result status, and request correlation. Payload values and incident descriptions are not copied to the audit event. Audit log retention follows the workspace's log-retention settings.

## Data retention and privacy boundary

The shared database is a demonstration store, not a tenant-isolated operational system. Demonstration records remain until manually removed; this service does not currently apply an automatic expiry period. Audit metadata follows workspace log retention. No real driver, incident, or identifiable fleet data may be entered. Real-data use remains disabled until a separate operational data store, tenant/agency scoping, an approved deletion schedule, privacy review, and operator access provisioning are implemented.

These limits are covered by API access-control tests for public reads, unauthenticated write rejection, same-origin checks, per-account rate limits, allowlisted operator access, audit-field minimization, and the documented retention boundary.

## Readiness summary

- **Implemented and testable:** six API-backed demonstration workflows; shared dashboard; editable journey assumptions and segment calculations; signal timing bounds and sequential sample interval check; simulated incident categories and notifications; simulated driver warning/cooldown; possible road-impact report and duplicate suppression; synthetic fleet restriction rejection; public cost-efficiency and scalability pages.
- **Simulated or modeled:** traffic counts/queues, signal timing, driver speed, road impacts, incident notices, fallback routes, fares/cost units, fuel, emissions factors, and synthetic road profiles. They are not operational measurements or approvals.
- **Future engineering:** official local fares and emission data, licensed transit schedules, camera inference, opt-in sensor pipeline, city configuration, tenant isolation, capacity testing, support and retention controls, official road restrictions, and provider-failure monitoring.
- **Requires external authorization, data, or hardware:** camera access, physical roadside sensors, emergency dispatch, signal-controller access, agency road restrictions, and fleet operational records. None is activated by this demonstration.

## Important files

- `src/App.tsx` — public landing page, route definitions, lazy-loaded interior pages, and shared providers
- `src/pages/platform-pages.tsx` — page content, workbench interactions, and dashboard
- `src/index.css` — shared site and operations styles
- `../api-server/src/routes/mobility.ts` — validated API operations and persistence
- `../../lib/api-spec/openapi.yaml` — contract source
- `../../lib/db/src/schema/` — PostgreSQL schema source
