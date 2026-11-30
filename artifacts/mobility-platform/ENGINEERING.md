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

- **Journey planning:** compares estimated walking, public-transport, car, and bicycle options. The planner records a saved scenario and selected option, and explains missing schedule, fare, route, and accessibility data.
- **Traffic intelligence:** accepts sample density and vehicle counts, stores an observation, provides search and density filters for history and map points, and returns a signal-timing recommendation for review. It never controls a signal.
- **Incident review:** creates an unverified sample incident and lets an operator advance its review status. Response text is advisory; no emergency or maintenance service is contacted.
- **Driver safety:** records explicitly simulated events and persistent session start/end times. Events may be linked to a session. GPS, speed sensors, accelerometers, and gyroscopes are not read.
- **Road conditions:** records sample reports, verification state, supporting-observation count, and maintenance-review priority. Search, issue-type, and workflow-status filters apply to both the map and maintenance register.
- **Fleet optimization:** compares modeled vehicle/time/fuel estimates using existing vehicle records and the latest shared traffic context; the selected comparison route is saved. Route suitability remains unverified and is shown as a caution.

The dashboard reads the shared summary and activity endpoints, supports search/source filtering, manual refresh, optional slow refresh, CSV exports, and browser print/PDF.

## Calculation boundaries

Journey and fleet outputs are scenario calculations, not directions or measured performance. They do not use a geocoder, road graph, live transit schedules, current fares, verified accessibility attributes, fuel prices, or a verified emissions inventory. Journey cost values are unitless scenario estimates, not local fares or currency. The latest shared traffic observation can change modeled journey/fleet durations, but observations are not spatially matched to a route. Road-condition reports are displayed as context and are not claimed to affect a route's suitability. Route suitability is unverified for all fleet scenarios because no road network or authority restriction feed is connected.

Route-preview lines are illustrative straight lines between editable sample coordinates. They are not turn-by-turn guidance, road geometry, or route-safety assessments. Sample coordinates in the seeded dataset are labeled as examples. Saved fleet route comparisons can be reviewed in the fleet module and shared activity feed; their routes remain illustrative, and suitability is not verified.

## External services and privacy

The map uses public OpenStreetMap tiles and includes attribution. Camera feeds, computer-vision inference, traffic sensors, dispatch, transit providers, phone sensors, and live signal-control integrations are not connected. All sample and simulated records are labeled in the interface and API responses. Do not enter real driver or incident data into the demonstration.

## Access control and operational boundary

- Landing pages, dashboard reads, and demonstration records remain publicly viewable. The public demonstration is read-only until a visitor signs in with the app's Clerk account.
- Every mobility API write requires a signed-in Clerk session and a same-origin browser request. An in-process limit of 30 writes per account per minute applies, and JSON request bodies are capped at 64 KB. Before running multiple API instances, replace the in-process limiter with a shared store.
- Existing write routes only create or update demonstration scenarios. Their source values and response labels remain simulated or user-submitted examples; there is no API route for real operational incidents, drivers, sessions, or fleet records.
- Any future operational write route must also use `requireOperationsRole`. Operator access is denied by default and is granted only to exact Clerk user IDs in the server-only `MOBILITY_OPERATIONS_USER_IDS` setting. Do not accept a client-provided role, mode, or source as proof of authorization.
- Authenticated write attempts produce structured audit log events containing the signed-in actor ID, action, record type and available record ID, changed field names, result status, and request correlation. Payload values and incident descriptions are not copied to the audit event. Audit log retention follows the workspace's log-retention settings.

## Data retention and privacy boundary

The shared database is a demonstration store, not a tenant-isolated operational system. Demonstration records remain until manually removed; this service does not currently apply an automatic expiry period. Audit metadata follows workspace log retention. No real driver, incident, or identifiable fleet data may be entered. Real-data use remains disabled until a separate operational data store, tenant/agency scoping, an approved deletion schedule, privacy review, and operator access provisioning are implemented.

These limits are covered by API access-control tests for public reads, unauthenticated write rejection, same-origin checks, per-account rate limits, allowlisted operator access, audit-field minimization, and the documented retention boundary.

## Important files

- `src/App.tsx` — public landing page, route definitions, lazy-loaded interior pages, and shared providers
- `src/pages/platform-pages.tsx` — page content, workbench interactions, and dashboard
- `src/index.css` — shared site and operations styles
- `../api-server/src/routes/mobility.ts` — validated API operations and persistence
- `../../lib/api-spec/openapi.yaml` — contract source
- `../../lib/db/src/schema/` — PostgreSQL schema source
