# WFEO Intelligent Mobility Platform

An integrated mobility engineering website with a shared-data prototype and operational dashboard.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (requires `PORT`, set by its workflow)
- `pnpm run typecheck` — full typecheck across all packages
- `PORT=5000 BASE_PATH=/mobility-platform pnpm -w run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL` and `PORT` — Postgres connection string and workflow port
- Optional production env: `VITE_SITE_URL` overrides the verified published URL for canonical, social, and sitemap links; set it to the full public site base, including any path prefix. `CORS_ORIGIN` permits a specific cross-origin API caller in production; same-origin website requests need no CORS setting.

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- API: Express 5
- DB: PostgreSQL + Drizzle ORM
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec)
- Build: esbuild (CJS bundle)

## Where things live

- `artifacts/mobility-platform/src/App.tsx` — approved homepage, route table, and shared app providers
- `artifacts/mobility-platform/src/pages/public-pages.tsx` — public engineering pages
- `artifacts/mobility-platform/src/pages/platform-pages.tsx` — interactive prototype workbench
- `artifacts/mobility-platform/src/pages/dashboard-page.tsx` — operational dashboard
- `artifacts/mobility-platform/src/components/mobility-maps.tsx` — lazily loaded Leaflet maps
- `artifacts/mobility-platform/src/components/dashboard-chart.tsx` — lazily loaded dashboard charts
- `artifacts/mobility-platform/src/index.css` — shared editorial and operations design system
- `artifacts/api-server/src/routes/mobility.ts` — validated application endpoints and persistence workflows
- `lib/api-spec/openapi.yaml` — source API contract; generated hooks and Zod schemas live in `lib/api-client-react` and `lib/api-zod`
- `lib/db/src/schema/` — shared PostgreSQL tables for mobility records

## Architecture decisions

- The application API is mounted at `/api`; OpenAPI paths omit that prefix.
- Google Maps Routes API can supply route distance and travel time when the server connector returns a result; other values remain modeled. Connector failure or unsupported regional coverage must be visibly labeled and use scenario fallbacks.
- Journey costs are unitless scenario values, not local fares or currency. Emission factors and occupancy are editable demonstration assumptions, not local or official values.
- Traffic signal timing is bounded recommendation-only logic; preserve green, yellow/all-red, pedestrian-clearance, conflict-check, and human-approval requirements. Never imply controller access.
- Synthetic fleet profiles may reject sample restriction conflicts, but never present a passing profile as real-road clearance. Heavy or hazardous-cargo routing stays unverified until route-specific authority data is connected.
- Incident response categories and notices are simulated; do not contact emergency services. Driver/road sensor interactions are simulated, and the app does not read physical phone sensors.
- Unmatched shared traffic never changes route travel-time estimates. Match local traffic/report context against returned route geometry in memory before showing it; unverified context must not affect scores.
- Never persist or cache Google Routes results, and never draw Google route geometry over OpenStreetMap tiles. Use a Google Maps directions link for live route viewing.
- Scenario-only map lines are straight-line illustrations between editable sample coordinates, not road-network directions. Public map imagery uses OpenStreetMap tiles.
- Every mobility API write requires a signed-in Clerk session and same-origin request. Do not put real driver, incident, or operational data in the app.
- Public `/terms` and `/privacy` pages are legal drafts for a student project; no registered entity or jurisdiction is supplied. Do not describe them as final legal advice, and do not offer paid plans until payment terms and required legal review are complete.

## Product

The site introduces the mobility concept, documents its engineering approach, cost-efficiency strategy, and scalability limits, and provides six connected demonstration workflows: journey planning, traffic intelligence, incident review, driver safety, road-condition reporting, and fleet optimization. A shared dashboard summarizes persisted records, activity, and sample geography.

## User preferences

- Preserve the approved homepage and visual identity; extend the existing design language rather than replacing it.

## Gotchas

- Regenerate API clients after editing `lib/api-spec/openapi.yaml` with `pnpm --filter @workspace/api-spec run codegen`.
- Apply development database schema changes with `pnpm --filter @workspace/db run push`; do not run that command against production.
- Dashboard refresh is manual by default; optional automatic refresh must remain at least five minutes.

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
- See `artifacts/mobility-platform/ENGINEERING.md` for methodology and integration boundaries
- See `artifacts/mobility-platform/TESTING.md` for verified workflows and remaining limitations
