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
- `artifacts/mobility-platform/src/pages/platform-pages.tsx` — public engineering pages, prototype workbench, maps, and dashboard
- `artifacts/mobility-platform/src/index.css` — shared editorial and operations design system
- `artifacts/api-server/src/routes/mobility.ts` — validated application endpoints and persistence workflows
- `lib/api-spec/openapi.yaml` — source API contract; generated hooks and Zod schemas live in `lib/api-client-react` and `lib/api-zod`
- `lib/db/src/schema/` — shared PostgreSQL tables for mobility records

## Architecture decisions

- The application API is mounted at `/api`; OpenAPI paths omit that prefix.
- Route times, costs, fuel, and emissions are scenario calculations, not real routing or measured outcomes.
- Journey cost outputs are unitless scenario values, not local fares or currency; fleet route suitability remains unverified until road-network and restriction data are connected.
- Latest shared demonstration traffic changes modeled journey and fleet travel times; road reports remain map context because route geometry is not verified.
- Map route lines are straight-line illustrations between editable sample coordinates, not road-network directions.
- Public map imagery uses OpenStreetMap tiles; cameras, transit schedules, phone sensors, dispatch, and signal control are not connected.
- API write workflows are unauthenticated and intended only for public demonstration use; do not put real driver, incident, or operational data in the app.

## Product

The site introduces the mobility concept, documents its engineering approach, and provides six connected demonstration workflows: journey planning, traffic intelligence, incident review, driver safety, road-condition reporting, and fleet optimization. A shared dashboard summarizes persisted records, activity, and sample geography.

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
