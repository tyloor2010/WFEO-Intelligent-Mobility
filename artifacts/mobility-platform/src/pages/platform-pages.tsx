import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { Link, useLocation } from "wouter";
import { useQueryClient } from "@tanstack/react-query";
import { useAuth, useClerk } from "@clerk/react";
import { applyPageSeo } from "@/seo";
import { PublicNav } from "@/components/public-nav";
import { publicNavigationGroups as groups } from "@/public-navigation";
import {
  useGetPlatformSummary, useListPlatformActivity, useListJourneys, usePlanJourney,
  useGetTrafficSnapshot, useSimulateTrafficObservation, useListIncidents, useCreateIncident,
  useUpdateIncident, useListDriverEvents, useCreateDriverEvent, useListRoadReports,
  useCreateRoadReport, useUpdateRoadReport, useListVehicles, useCreateVehicle,
  useUpdateVehicle, useOptimizeFleetRoute, useListNotifications, useListDriverSessions,
  useCreateDriverSession, useUpdateDriverSession, useListFleetOperations,
  useUpdateJourney, useUpdateFleetOperation,
  getGetPlatformSummaryQueryKey, getListPlatformActivityQueryKey, getListJourneysQueryKey,
  getGetTrafficSnapshotQueryKey, getListIncidentsQueryKey, getListDriverEventsQueryKey,
  getListRoadReportsQueryKey, getListVehiclesQueryKey, getListNotificationsQueryKey,
  getListDriverSessionsQueryKey, getListFleetOperationsQueryKey,
} from "@workspace/api-client-react";
import type {
  Incident, RoadReport, Vehicle, TrafficObservation, JourneyPlan, FleetOptimization, DriverSession,
} from "@workspace/api-client-react";
import {
  Area, AreaChart, Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip,
  XAxis, YAxis,
} from "recharts";
import { ArrowRight, Check, ChevronDown, Download, Moon, Printer, RefreshCw, Sun } from "lucide-react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

const publicContent: Record<string, { section: string; title: string; lede: string; intro: string; heading: string; body: string; points: string[]; next: [string, string] }> = {
  "/about": { section: "Project / 01", title: "One mobility system. Many connected decisions.", lede: "WFEO Intelligent Mobility is a modular engineering demonstration for safer, more sustainable transport decisions.", intro: "The project connects passenger journeys, road intelligence, incident review, driver safety, maintenance reporting, and fleet planning through one shared application data surface.", heading: "A platform concept, not a city deployment", body: "Each workflow exposes its inputs, calculation assumptions, source labels, and limits. Real cameras, phone sensors, dispatch, and signal controllers remain outside the current demonstration.", points: ["Passengers compare modeled or provider-backed route distance and time.", "Drivers can explore simulated safety warnings without device monitoring.", "Authorities can review demonstration incidents and maintenance reports.", "Fleet operators can inspect route assumptions without treating sample road profiles as clearance."], next: ["Platform overview", "/platform"] },
  "/problem": { section: "Engineering case / 01", title: "Transport decisions depend on connected evidence.", lede: "A route, an intersection, a reported road hazard, and a vehicle restriction can affect the same journey—but only when the underlying data is current and trustworthy.", intro: "Separate tools can hide those relationships. Unverified records can also be mistaken for measured conditions or authorized instructions.", heading: "Where evidence can fail", body: "A single report is not proof of a road defect. A camera concept is not a connected camera. A route-time result does not establish truck access. Safety decisions need provenance, geographic relevance, freshness, and human authority.", points: ["Keep demonstration inputs distinct from live measurements.", "Match local observations to a route before showing them as context.", "Reject known mandatory violations instead of hiding them in a score.", "Treat missing or stale safety data as unknown—not as permission."], next: ["Proposed solution", "/solution"] },
  "/solution": { section: "Engineering case / 02", title: "A shared data layer makes the connections inspectable.", lede: "Six modular workflows separate collection, processing, decision support, and human review.", intro: "The current application uses validated API records and PostgreSQL for demonstration journeys, traffic observations, incidents, driver events, road reports, and fleet comparisons.", heading: "A bounded decision-support system", body: "The architecture can accept additional authorized sources through separate adapters. The present demonstration does not control signals, dispatch emergency units, access cameras, or collect phone sensor streams.", points: ["Journey alternatives show provider-backed distance/time only when available; other measures are labeled estimates.", "Traffic recommendations are bounded by demonstration constraints and require approval.", "Incident and road-report workflows remain simulated or user-submitted until verified.", "Fleet sample rules can reject an illustrative route; they do not certify real-road access."], next: ["Explore prototype", "/prototype"] },
  "/platform": { section: "Platform / 01", title: "Six workflows, one explicit evidence boundary.", lede: "The platform connects journey planning, traffic intelligence, road incidents, driver safety, road-condition reporting, and fleet optimization.", intro: "Shared API records support the dashboard and cross-module review. Every workflow distinguishes demonstration inputs from provider results and unverified operational data.", heading: "From collection to decision support", body: "The implementation is modular at the API and calculation layers, but currently uses a shared demonstration dataset rather than city-specific tenants or live agency feeds.", points: ["Journey planning — compare lowest-carbon, fastest, and lowest-estimated-cost options with editable assumptions.", "Traffic intelligence — simulate vehicle classes, queues, and bounded signal recommendations.", "Safety workflows — generate simulated incident notices, speed warnings, and possible road-impact reports.", "Fleet optimization — reject sample restriction conflicts and keep real road suitability unverified."], next: ["Open operational dashboard", "/dashboard"] },
  "/engineering": { section: "Engineering / 01", title: "Build the evidence chain before optimizing outcomes.", lede: "Every result should be reproducible from its input source, processing rule, assumptions, constraints, and limitations.", intro: "The workflow is: collect authorized data, validate its source and location, classify it, apply bounded rules, expose uncertainty, and present a reviewable recommendation.", heading: "Method and safeguards", body: "The demo uses editable example emission factors, example signal constraints, simulated sensor readings, and synthetic fleet road profiles. They illustrate methods and are not local standards or measured performance.", points: ["Journey emissions use distance × kg CO₂e per vehicle-kilometre ÷ assumed occupancy.", "Signal proposals include bounded green, yellow/all-red, pedestrian clearance, and a sequential sample interval overlap check—not a real intersection conflict matrix.", "Incident response categories derive from event type; notifications remain simulated.", "No sensor access, camera inference, live dispatch, or signal control is enabled."], next: ["System architecture", "/architecture"] },
  "/architecture": { section: "Engineering / 02", title: "A modular architecture with traceable hand-offs.", lede: "Sources feed domain processing, then bounded decision logic, then human-facing outputs.", intro: "The running demonstration uses React, generated API contracts, an Express service, and PostgreSQL records. External integrations remain independent and require authorization, regional coverage, and operational review.", heading: "Data flow and module links", body: "Traffic recommendations do not alter route times. Road reports appear as context only when spatially matched. A reported defect remains unverified until review, and no output directly changes public infrastructure.", points: ["Collection: authorized cameras or feeds, user inputs, maps, and opt-in devices in a future deployment.", "Processing: validation, geospatial matching, event classification, and scenario calculations.", "Decision engine: journey comparison, signal timing recommendation, incident response category, driver warning, road triage, and fleet restriction checks.", "Outputs: passenger options, dashboard summaries, simulated notices, review queues, and route comparisons."], next: ["Engineering methodology", "/engineering"] },
  "/sustainability": { section: "Impact / 01", title: "Make sustainability calculations inspectable.", lede: "The planner compares estimated emissions without presenting demonstration assumptions as local measurements.", intro: "For each segment, the current estimate is distance × editable kg CO₂e per vehicle-kilometre factor ÷ assumed occupancy. Combined journeys sum segment values.", heading: "What the comparison can and cannot say", body: "The starting factors are editable examples, not official Egyptian, city, or operator data. Walking and bicycle factors represent direct operational emissions only; they do not cover lifecycle impacts.", points: ["Each segment displays mode, distance, duration, unitless cost, factor, occupancy, and estimated CO₂e.", "The three comparisons show lowest estimated carbon, fastest journey, and lowest estimated cost.", "Google Maps may provide route distance and duration; its availability does not verify emission factors.", "A real impact claim requires locally sourced factors, calibrated samples, uncertainty bounds, and independent evaluation."], next: ["Explore journey planner", "/prototype/journey-planner"] },
  "/technology": { section: "Engineering / 03", title: "Composable technology with explicit service boundaries.", lede: "Typed API contracts connect a responsive web interface to shared records and domain calculations.", intro: "The current stack uses React, TypeScript, Wouter, TanStack Query, generated OpenAPI clients, Express, Drizzle ORM, PostgreSQL, Leaflet, OpenStreetMap tiles, and Recharts.", heading: "Implemented, simulated, and proposed", body: "The API and demo workflows are implemented. Camera inference, live transit schedules, physical sensor collection, authority road restrictions, emergency dispatch, and traffic-controller integration remain unconnected.", points: ["The UI consumes API-backed records and labels their source.", "Route geometry is not drawn over OpenStreetMap; sample map lines remain illustrative.", "Safety calculations are deterministic and covered by tests.", "New cities and providers should be added through versioned, authorized adapters."], next: ["View the prototype", "/prototype"] },
  "/future": { section: "Roadmap / 01", title: "Expand only when the evidence and authority are ready.", lede: "Future growth should add verified sources and local configuration—not turn the current demonstration into an unsupported claim of unlimited scale.", intro: "A pilot should begin with one bounded geography, an approved data agreement, an operator role, and explicit success and safety criteria.", heading: "A staged path forward", body: "Each additional mode, district, fleet operator, camera, sensor, or authority source needs its own coverage, privacy, freshness, and failure-handling review.", points: ["Source and validate official road restrictions before clearing heavy vehicles.", "Replace example fare and emissions values with licensed local factors.", "Test authorized camera and transit feeds against documented coverage.", "Add city configuration and tenant isolation before serving multiple agencies."], next: ["Scalability strategy", "/scalability"] },
  "/cost-efficiency": { section: "Engineering / 04", title: "Reuse existing infrastructure where it is authorized.", lede: "The concept prioritizes software and existing assets, but it is not a zero-cost deployment.", intro: "An initial pilot can use existing camera systems, available map data, smartphones, and current agency communication channels when access is granted and integration work is funded.", heading: "A staged cost model", body: "The current prototype requires a web/API environment and database. A real deployment also needs integration engineering, provider licensing, secure hosting, field validation, maintenance, training, and support.", points: ["Optional hardware: cameras or roadside sensors only where no usable authorized source exists.", "Optional services: routing, transit feeds, geocoding, emergency channels, and signal controllers.", "Start with simulated data and one bounded pilot area; do not assume citywide access.", "Estimate recurring cloud, data, security, maintenance, and staffing costs before procurement."], next: ["Engineering methodology", "/engineering"] },
  "/scalability": { section: "Engineering / 05", title: "Design extension points without claiming unlimited scale.", lede: "The architecture separates data adapters, domain calculations, API contracts, and visualization so new coverage can be added incrementally.", intro: "The current app is a shared demonstration, not a multi-city production service. It has no tenant isolation, city-specific policy packs, or scale-tested operating envelope.", heading: "What can expand—and what must change first", body: "Additional districts, modes, sensors, cameras, vehicle categories, operators, and emergency units can be represented by modular adapters and configuration. Each requires local authorization, data quality rules, capacity testing, and governance.", points: ["Keep geography and policy values in versioned configuration, not hardcoded assumptions.", "Add provider adapters behind stable, typed interfaces.", "Introduce tenant and agency boundaries before multi-operator use.", "Load-test storage, queues, observability, and failure recovery before adding coverage."], next: ["Future development", "/future"] },
  "/contact": { section: "Project / Information", title: "WFEO Intelligent Mobility Platform", lede: "Competition demonstration · Operational services are not connected unless explicitly identified.", intro: "This project demonstrates shared mobility workflows and calculation methods. Scenario records are for evaluation and are not operational guidance.", heading: "Current implementation limits", body: "Google Maps may supply route distance and time when its server connector and regional coverage are available. The development API runtime did not expose that connection during local verification, so the preview uses labeled fallback values.", points: ["Camera feeds and computer-vision inference: not connected.", "Emergency dispatch and real signal control: not connected.", "Phone-sensor collection: not enabled; road and driver events are simulated.", "Road restrictions, local fares, and official emissions factors: not connected."], next: ["Read engineering methodology", "/engineering"] },
};

const engineeringReference = [
  ["Problem statement", "Related journey, traffic, incident, infrastructure, and fleet decisions need shared context—but only when source, freshness, and geographic relevance are clear."],
  ["Project objectives", "Connect six mobility demonstrations while keeping sustainability, safety, accessibility, cost, and future expansion visible without claiming a live city deployment."],
  ["Proposed solution", "Typed API workflows share PostgreSQL demonstration records. Each module separates inputs, processing, outputs, assumptions, constraints, and required future integrations."],
  ["System architecture", "Data collection → domain processing → bounded decision engine → human-facing outputs. The web app calls a generated API client, Express service, validation schemas, and PostgreSQL."],
  ["Data flow", "A sample input is validated and stored with source/status, then shown in the relevant module and shared dashboard. Spatially unmatched context never affects route calculations."],
  ["Technology stack", "React, TypeScript, Wouter, TanStack Query, OpenAPI-generated Orval hooks and Zod schemas, Express 5, Drizzle ORM, PostgreSQL, Leaflet, OpenStreetMap, and Recharts."],
  ["Module descriptions", "Journey compares three priorities and exposes segment math; traffic estimates queues and safe recommendation bounds; incidents create simulated notices; driver and road events are simulated; fleet checks sample restrictions."],
  ["Journey calculation", "Estimated emissions = segment distance × editable kg CO₂e per vehicle-km factor ÷ assumed occupancy. Starting factors are demonstration examples, not local or official values; costs remain unitless."],
  ["Computer-vision methodology", "The interface shows sample vehicle classes and congestion scenarios. No authorized camera stream, trained model, image inference, or live vehicle detection is connected."],
  ["Signal safety methodology", "The demo constrains green duration, includes yellow/all-red and pedestrian intervals, checks phase conflicts, and requires human approval. Its example timing values are not local signal standards."],
  ["Incident response methodology", "Medical-emergency events recommend ambulance, fire events recommend fire and rescue, road hazards recommend maintenance review, and other events recommend traffic-authority review. Notifications are simulated; no service is contacted."],
  ["Driver and road-sensor methodology", "Speed and impact readings are user-entered simulations. Audio has a cooldown and is triggered only by a user action. No accelerometer, gyroscope, GPS, or background sensor collection is enabled."],
  ["Fleet route methodology", "Model profiles can reject a route that violates sample restrictions. Google Maps may provide distance/time, but does not verify width, road condition, access, cargo limits, or hazardous-material rules; tanker routes remain unapproved without evidence."],
  ["Sustainability assessment", "CO₂e and fuel values are estimates. A pilot needs licensed local factors, occupancy evidence, a defined baseline, matched trips, uncertainty bounds, and independent review."],
  ["Cost-efficiency strategy", "The concept can reuse authorized cameras, existing smartphones, maps, and agency channels. Integration, licensing, hosting, security, training, maintenance, and staff still incur costs."],
  ["Safety considerations", "Incidents stay unverified until review. Mandatory sample restriction failures are rejected. No emergency service is contacted, no traffic signal is controlled, and driver UI warns against in-motion interaction."],
  ["Privacy and security", "Clerk sign-in protects demonstration writes, but the shared store is not suitable for real driver or incident data. A deployment needs consent, tenant isolation, data minimization, retention, audits, and legal review."],
  ["Limitations", "No live cameras, physical sensors, transit schedules, local fare/emissions sources, official road restrictions, emergency dispatch, or signal-controller integration is enabled. Route data may fall back when the Maps connector is unavailable."],
  ["Scalability strategy", "The API and domain modules provide extension points; the current app is one shared demonstration, not a scale-tested or tenant-isolated multi-city service."],
  ["Future development", "Add integrations only after local agreements, privacy and safety reviews, data quality checks, provider failure handling, capacity tests, and explicit acceptance criteria."],
];

function ArchitectureDiagram() {
  const layers = [
    { id: "sources", title: "Data collection", nodes: ["Authorized maps", "User reports", "Demo traffic inputs", "Fleet profiles", "Opt-in sensors · future", "Approved cameras · future"], detail: "The current app uses demonstration inputs and an optional server-side route provider. Camera feeds, physical phone sensors, and agency datasets are not connected." },
    { id: "processing", title: "Data processing", nodes: ["Input validation", "Spatial matching", "Event classification", "Traffic analysis", "Segment calculations", "Restriction checks"], detail: "Every result carries a source and assumption boundary. Local route context is matched to provider geometry for display only; unmatched records do not alter scores or times." },
    { id: "applications", title: "Decision engine", nodes: ["Journey ranking", "Signal recommendation", "Incident classification", "Driver warning", "Road-report triage", "Fleet route checks"], detail: "The six modules produce estimates, simulated notices, and reviewable suggestions. A missing restriction source means a heavy-vehicle route remains unverified, not approved." },
    { id: "outputs", title: "Human-facing outputs", nodes: ["Journey alternatives", "Dashboard summaries", "Simulated notices", "Safety review queue", "Maintenance workflow", "Fleet comparisons"], detail: "Outputs do not control signals, call emergency services, or claim that an unverified road is suitable. Authorized people and systems remain responsible for operational decisions." },
  ];
  const [selected, setSelected] = useState("applications");
  const current = layers.find((layer) => layer.id === selected) ?? layers[0]!;
  return <section className="architecture-section" aria-labelledby="architecture-diagram-title">
    <div className="page-kicker">Interactive system map</div><h2 id="architecture-diagram-title" className="architecture-title">How the shared platform connects</h2>
    <div className="architecture-flow">{layers.map((layer) => <section key={layer.id} aria-label={layer.title}><h3>{layer.title}</h3>{layer.nodes.map((node) => <button type="button" className={`architecture-node${selected===layer.id?" is-selected":""}`} key={node} onClick={() => setSelected(layer.id)} aria-pressed={selected===layer.id} data-testid={`button-architecture-${layer.id}`}>{node}</button>)}</section>)}</div>
    <div className="architecture-detail" role="status" aria-live="polite"><strong>{current.title}</strong><p>{current.detail}</p><p>Shared paths: route-matched traffic context → display only · road reports → map and maintenance review · incidents → response recommendation and dashboard activity.</p></div>
  </section>;
}

export function PublicPage({ path }: { path: string }) {
  const page = publicContent[path] ?? publicContent["/about"];
  const navigationLabel = groups.flatMap(group => group.links).find(([, href]) => href === path)?.[0] ?? "Project";
  useEffect(() => {
    applyPageSeo({
      title: `${navigationLabel} | WFEO Intelligent Mobility`,
      description: page.lede,
      path,
    });
  }, [navigationLabel, page, path]);
  const modules = [
    ["01", "Sustainable journey planner", "Compare three journey priorities and inspect editable per-segment emissions assumptions.", "/prototype/journey-planner"],
    ["02", "Traffic intelligence", "Simulate traffic growth, queue estimates, vehicle classes, and bounded signal advice.", "/prototype/traffic"],
    ["03", "Road safety & incidents", "Classify a scenario event and review its simulated response notification.", "/prototype/incidents"],
    ["04", "Driver safety", "Submit a simulated driving event and test a cooldown-limited audio warning.", "/prototype/driver-safety"],
    ["05", "Road condition monitoring", "Generate a possible impact report and carry it through human verification.", "/prototype/road-conditions"],
    ["06", "Fleet optimization", "Compare scenario routes and reject sample restriction conflicts; real access stays unverified.", "/prototype/fleet"],
  ];
  return <div className="public-page"><PublicNav/><main className="page-main">
    <div className="page-kicker">{page.section}</div><h1 className="page-title">{page.title}</h1><p className="page-lede">{page.lede}</p>
    <div className="page-columns"><div>
      <section className="copy-block"><h2>{page.heading}</h2><p>{page.intro}</p><p>{page.body}</p></section>
      <section className="copy-block"><h2>{path === "/cost-efficiency" ? "Cost considerations" : path === "/scalability" ? "Extension requirements" : "Who shares the system"}</h2><ul>{page.points.map(p => <li key={p}>{p}</li>)}</ul></section>
      <Link className="page-cta" href={page.next[1]}>{page.next[0]} <ArrowRight size={15}/></Link>
    </div><aside>
      <div className="page-kicker">System boundary</div><div className="copy-block"><h2>Evidence before automation.</h2><p>Sources, assumptions, and review states remain visible. No demonstration output controls a real signal, contacts an emergency service, or certifies a road as safe.</p></div>
      <div className="copy-block"><h2>Shared operational surface</h2><p>Cross-module navigation exposes the same supported application records, so users can explore connections without implying unsupported integrations.</p><Link className="page-cta" href="/dashboard">Open operations <ArrowRight size={15}/></Link></div>
    </aside></div>
     {path === "/architecture" && <ArchitectureDiagram/>}
     {path === "/engineering" && <section className="engineering-reference"><div className="page-kicker">Engineering reference / implemented boundaries</div><h2 className="architecture-title">Methodology, assumptions, and next steps</h2>{engineeringReference.map(([title,detail],index)=><details className="engineering-doc-item" key={title}><summary><span>{String(index+1).padStart(2,"0")}</span>{title}<ChevronDown size={15}/></summary><p>{detail}</p></details>)}</section>}
    {(path === "/platform" || path === "/solution" || path === "/prototype" || path === "/engineering") && <div className="editorial-list">{modules.map(([n,title,desc,href])=><div className="editorial-row" key={href}><b>{n}</b><h3>{title}</h3><p>{desc}<br/><Link href={href}>Open module ↗</Link></p></div>)}</div>}
  </main><footer className="page-foot"><Link href="/">WFEO / Intelligent Mobility</Link><span>Engineering a connected perspective · <Link href="/privacy">Privacy</Link> · <Link href="/terms">Terms</Link></span></footer></div>;
}

type MapPoint = { lat: number; lng: number; title: string; detail: string; category?: "incident" | "road" | "traffic" };
function OperationsMap({ points }: { points: MapPoint[] }) {
  const hostRef = useRef<HTMLDivElement>(null);
  const [layers, setLayers] = useState({ traffic: true, incident: true, road: true });
  const pointsKey = JSON.stringify(points);
  useEffect(() => {
    if (!hostRef.current) return;
    const allPoints = JSON.parse(pointsKey) as MapPoint[];
    const mapPoints = allPoints.filter((point) => layers[point.category ?? "traffic"]);
    const map = L.map(hostRef.current, { scrollWheelZoom: true }).setView([0, 0], 2);
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", { attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors', maxZoom: 19 }).addTo(map);
    const colors = { incident: "#9d654f", road: "#687a65", traffic: "#726f64" };
    mapPoints.forEach((point) => {
      const marker = L.circleMarker([point.lat, point.lng], { radius: 8, color: colors[point.category ?? "traffic"], fillColor: colors[point.category ?? "traffic"], fillOpacity: .85 });
      marker.bindPopup(`<strong>${point.title.replace(/[<>&"]/g,"")}</strong><br>${point.detail.replace(/[<>&"]/g,"")}<br><small>Sample coordinate from demonstration record</small>`);
      marker.addTo(map);
      marker.on("click", () => marker.openPopup());
    });
    if (mapPoints.length === 1) map.setView([mapPoints[0]!.lat, mapPoints[0]!.lng], 13);
    else if (mapPoints.length > 1) {
      map.fitBounds(L.latLngBounds(mapPoints.map((point) => [point.lat, point.lng])), { padding: [28, 28], maxZoom: 13 });
    }
    const resize = () => map.invalidateSize();
    const resizeTimer = window.setTimeout(resize, 100);
    return () => { window.clearTimeout(resizeTimer); map.remove(); };
  }, [pointsKey, layers]);
  return <><div className="map-frame" ref={hostRef} aria-label="Interactive OpenStreetMap. Pan and zoom; select a sample data marker."/><div className="map-legend">
    {([["traffic","Traffic observation"],["incident","Incident"],["road","Road report"]] as const).map(([key,label])=><button className="map-layer-toggle" key={key} type="button" aria-pressed={layers[key]} onClick={()=>setLayers(current=>({...current,[key]:!current[key]}))} data-testid={`button-map-layer-${key}`}><span className={`map-key ${key}`}/>{label}</button>)}
  </div><p className="map-caption">OpenStreetMap tiles · Toggle layers or select markers for record details. Any coordinates displayed are sample coordinates from demonstration records, not verified events.</p></>;
}

type RoutePreview = { label: string; color: string };
type MapCoordinate = { latitude: number; longitude: number };

function RoutePreviewMap({ from, to, routes }: { from: MapCoordinate; to: MapCoordinate; routes: RoutePreview[] }) {
  const hostRef = useRef<HTMLDivElement>(null);
  const routesKey = JSON.stringify(routes);
  useEffect(() => {
    if (!hostRef.current) return;
    const routeOptions = JSON.parse(routesKey) as RoutePreview[];
    const map = L.map(hostRef.current, { scrollWheelZoom: true });
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      maxZoom: 19,
    }).addTo(map);
    const start: [number, number] = [from.latitude, from.longitude];
    const end: [number, number] = [to.latitude, to.longitude];
    L.circleMarker(start, { radius: 6, color: "#23251f", fillColor: "#f7f6f1", fillOpacity: 1 }).bindPopup("Sample origin coordinate").addTo(map);
    L.circleMarker(end, { radius: 6, color: "#23251f", fillColor: "#f7f6f1", fillOpacity: 1 }).bindPopup("Sample destination coordinate").addTo(map);
    const delta = routeOptions.length > 1 ? 0.0012 : 0;
    routeOptions.forEach((route, index) => {
      const offset = (index - (routeOptions.length - 1) / 2) * delta;
      const middle: [number, number] = [
        (from.latitude + to.latitude) / 2 + offset,
        (from.longitude + to.longitude) / 2 - offset,
      ];
      L.polyline([start, middle, end], { color: route.color, weight: 4, opacity: 0.82 })
        .bindPopup(`${route.label} · illustrative line only`)
        .addTo(map);
    });
    map.fitBounds(L.latLngBounds([start, end]), { padding: [32, 32], maxZoom: 14 });
    const resizeTimer = window.setTimeout(() => map.invalidateSize(), 100);
    return () => { window.clearTimeout(resizeTimer); map.remove(); };
  }, [from.latitude, from.longitude, routesKey, to.latitude, to.longitude]);
  return <><div className="map-frame" ref={hostRef} aria-label="Interactive route preview map. Pan and zoom; lines are illustrative straight-line scenarios, not turn-by-turn road routes."/><div className="map-legend">{routes.map(route=><span className="route-key" key={route.label} style={{"--legend-color":route.color} as CSSProperties}>{route.label}</span>)}</div><p className="map-caption">OpenStreetMap base · straight-line overlays are illustrative scenarios between sample coordinates, not road geometry, navigation, or verified route suitability.</p></>;
}

function exportCsv(name: string, rows: Record<string, string | number>[]) {
  if (!rows.length) return;
  const headers = Object.keys(rows[0]);
  const quote = (value: string | number) => `"${String(value).replaceAll('"','""')}"`;
  const csv = [headers.map(quote).join(","), ...rows.map(r => headers.map(h => quote(r[h])).join(","))].join("\n");
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  const a = document.createElement("a"); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

const timeFormat = (value?: string) => value ? new Date(value).toLocaleString() : "Time not provided";
const labelize = (value?: string) => (value ?? "unknown").replaceAll("-", " ");
const defaultCoordinate = { latitude: "30.0444", longitude: "31.2357" };
type NearbyRouteContextItem = JourneyPlan["options"][number]["nearbyContext"][number];

function googleMapsDirectionsUrl(origin: string, destination: string, mode = "driving") {
  const url = new URL("https://www.google.com/maps/dir/");
  url.searchParams.set("api", "1");
  url.searchParams.set("origin", origin);
  url.searchParams.set("destination", destination);
  url.searchParams.set("travelmode", mode);
  return url.toString();
}

function googleMapsModeForJourney(id: string) {
  const modes: Record<string, string> = {
    walk: "walking",
    transit: "transit",
    car: "driving",
    bicycle: "bicycling",
  };
  return modes[id] ?? "driving";
}

function ProviderNotice({ children }: { children: string }) {
  return <div className="provider-notice" role="status"><p>{children}</p></div>;
}

function NearbyRouteContext({ items }: { items: NearbyRouteContextItem[] }) {
  if (!items.length) return null;
  return <ul className="route-context-list" aria-label="Nearby mobility context">
    {items.map((item) => <li key={`${item.kind}-${item.id}`}>
      <strong>{item.label}</strong> · {item.distanceMeters} m from route · {item.detail}
      {item.influencesScore ? " · included in score" : " · context only"}
    </li>)}
  </ul>;
}

export function Workbench({ module = "prototype" }: { module?: string }) {
  const [location] = useLocation();
  const currentModule = module === "planner" ? "journey" : module;
  const { isLoaded, isSignedIn } = useAuth();
  const { signOut } = useClerk();
  const canWrite = isLoaded && Boolean(isSignedIn);
  const [menuOpen, setMenuOpen] = useState(false);
  const [notice, setNotice] = useState("");
  const queryClient = useQueryClient();
  const journeyQ = useListJourneys({ query: { enabled: currentModule === "journey", queryKey: getListJourneysQueryKey() } });
  const trafficQ = useGetTrafficSnapshot({ query: { enabled: currentModule === "traffic" || currentModule === "prototype" || currentModule === "road-conditions", queryKey: getGetTrafficSnapshotQueryKey() } });
  const incidentQ = useListIncidents({ query: { enabled: currentModule === "incidents" || currentModule === "prototype" || currentModule === "road-conditions", queryKey: getListIncidentsQueryKey() } });
  const driverQ = useListDriverEvents({ query: { enabled: currentModule === "driver-safety", queryKey: getListDriverEventsQueryKey() } });
  const sessionsQ = useListDriverSessions({ query: { enabled: currentModule === "driver-safety", queryKey: getListDriverSessionsQueryKey() } });
  const fleetOperationsQ = useListFleetOperations({ query: { enabled: currentModule === "fleet", queryKey: getListFleetOperationsQueryKey() } });
  const roadQ = useListRoadReports({ query: { enabled: currentModule === "road-conditions" || currentModule === "prototype", queryKey: getListRoadReportsQueryKey() } });
  const vehiclesQ = useListVehicles({ query: { enabled: currentModule === "fleet", queryKey: getListVehiclesQueryKey() } });
  const notifyQ = useListNotifications({ query: { enabled: currentModule === "prototype", queryKey: getListNotificationsQueryKey() } });
  const plan = usePlanJourney(), simulateTraffic = useSimulateTrafficObservation(), createIncident = useCreateIncident();
  const updateIncident = useUpdateIncident(), createDriver = useCreateDriverEvent(), createRoad = useCreateRoadReport();
  const updateRoad = useUpdateRoadReport(), createVehicle = useCreateVehicle(), updateVehicle = useUpdateVehicle();
  const createSession = useCreateDriverSession(), updateSession = useUpdateDriverSession();
  const optimize = useOptimizeFleetRoute();
  const updateJourney = useUpdateJourney(), updateFleetOperation = useUpdateFleetOperation();
  const [journey, setJourney] = useState<JourneyPlan | null>(null);
  const [journeyMapPreviewCurrent, setJourneyMapPreviewCurrent] = useState(false);
  const [fleetResult, setFleetResult] = useState<FleetOptimization | null>(null);
  const [fleetMapPreviewCurrent, setFleetMapPreviewCurrent] = useState(false);
  const [trafficSearch, setTrafficSearch] = useState("");
  const [trafficDensity, setTrafficDensity] = useState("all");
  const [roadSearch, setRoadSearch] = useState("");
  const [roadStatus, setRoadStatus] = useState("all");
  const [roadIssueType, setRoadIssueType] = useState("all");
  const [trafficForm, setTrafficForm] = useState({ intersection: "", latitude: defaultCoordinate.latitude, longitude: defaultCoordinate.longitude, density: "moderate", vehiclesPerMinute: "22" });
  const [incidentForm, setIncidentForm] = useState({ eventType: "road-hazard", location: "", latitude: defaultCoordinate.latitude, longitude: defaultCoordinate.longitude, severity: "moderate", responseCategory: "road-maintenance", description: "" });
  const [driverForm, setDriverForm] = useState({ eventType: "sudden-braking", severity: "moderate", location: "", speedKph: "" });
  const [sessionLabel, setSessionLabel] = useState("Demonstration drive");
  const [roadForm, setRoadForm] = useState({ issueType: "pothole", location: "", latitude: defaultCoordinate.latitude, longitude: defaultCoordinate.longitude, severity: "moderate", source: "user-report" });
  const [vehicleForm, setVehicleForm] = useState({ name: "", vehicleType: "delivery-van", cargoWeightKg: "", fuelLitersPer100Km: "" });
  const [journeyForm, setJourneyForm] = useState({
    origin: "",
    destination: "",
    preference: "balanced",
    accessibilityRequired: false,
    originLatitude: defaultCoordinate.latitude,
    originLongitude: defaultCoordinate.longitude,
    destinationLatitude: "30.0575",
    destinationLongitude: "31.2136",
    emissionFactorsKgPerKm: { walk: "0", transit: "1.1", car: "0.21", bicycle: "0" },
    occupancyByMode: { walk: "1", transit: "24", car: "1.5", bicycle: "1" },
  });
  const [fleetForm, setFleetForm] = useState({ vehicleId: "", origin: "", destination: "", originLatitude: defaultCoordinate.latitude, originLongitude: defaultCoordinate.longitude, destinationLatitude: "30.0575", destinationLongitude: "31.2136" });
  const [speedThresholdKph, setSpeedThresholdKph] = useState("80");
  const [roadImpactG, setRoadImpactG] = useState("1.8");
  const [roadImpactThresholdG, setRoadImpactThresholdG] = useState("1.2");
  const audioWarningAt = useRef(0);
  const lastRoadImpact = useRef<{ signature: string; at: number } | null>(null);
  const invalidate = (...keys: readonly (readonly unknown[])[]) => keys.forEach(queryKey => { void queryClient.invalidateQueries({ queryKey }); });
  const done = (message: string, keys: readonly (readonly unknown[])[]) => {
    setNotice(message);
    invalidate(...keys, getGetPlatformSummaryQueryKey(), getListPlatformActivityQueryKey(), getListNotificationsQueryKey());
  };
  const selectJourneyRoute = (selectedRouteId: string) => {
    if (!canWrite || !journey || journey.selectedRouteId === selectedRouteId) return;
    if (journey.options.some((option) => option.source === "google-maps")) {
      setJourney({ ...journey, selectedRouteId });
      setNotice("Google Maps route selection is temporary; saved history remains modeled.");
      return;
    }
    updateJourney.mutate({ id: journey.id, data: { selectedRouteId } }, {
      onSuccess: (updated) => {
        setJourney(updated);
        done("Journey route selection saved.", [getListJourneysQueryKey()]);
      },
      onError: () => setNotice("Journey route selection could not be saved."),
    });
  };
  const selectFleetRoute = (selectedRouteId: string) => {
    if (!canWrite || !fleetResult || fleetResult.selectedRouteId === selectedRouteId) return;
    const route = fleetResult.options.find((candidate) => candidate.id === selectedRouteId);
    const selectedVehicle = vehiclesQ.data?.find((candidate: Vehicle) => candidate.id === fleetResult.vehicleId);
    const requiresRoadProof = selectedVehicle?.vehicleType === "fuel-truck" || selectedVehicle?.vehicleType === "heavy-truck";
    if (route?.safetyAssessment?.status === "rejected") {
      setNotice("This route fails a mandatory demonstration restriction and cannot be selected.");
      return;
    }
    if (requiresRoadProof && route?.safetyAssessment?.status !== "scenario-compatible") {
      setNotice("No heavy or hazardous-cargo route can be selected without route-specific access evidence. Live map directions are not clearance.");
      return;
    }
    if (fleetResult.options.some((route) => route.source === "google-maps")) {
      setFleetResult({ ...fleetResult, selectedRouteId });
      setNotice("Google Maps route selection is temporary; saved history remains modeled.");
      return;
    }
    updateFleetOperation.mutate({ id: fleetResult.id, data: { selectedRouteId } }, {
      onSuccess: (updated) => {
        setFleetResult(updated);
        done("Fleet route selection saved.", [getListFleetOperationsQueryKey()]);
      },
      onError: () => setNotice("Fleet route selection could not be saved."),
    });
  };
  const playSpeedWarning = (speedKph: number, thresholdKph: number) => {
    if (speedKph <= thresholdKph) return;
    const now = Date.now();
    if (now - audioWarningAt.current < 30_000) {
      setNotice("Simulated overspeed alert recorded; audio is in its 30-second cooldown.");
      return;
    }
    audioWarningAt.current = now;
    const message = `Speed warning. You are above the configured ${thresholdKph} kilometer per hour threshold.`;
    if ("speechSynthesis" in window && typeof SpeechSynthesisUtterance !== "undefined") {
      window.speechSynthesis.cancel();
      window.speechSynthesis.speak(new SpeechSynthesisUtterance(message));
      setNotice("Simulated overspeed warning played. This is not a phone-sensor reading.");
    } else {
      setNotice("Simulated overspeed warning recorded; audio playback is unavailable in this browser.");
    }
  };
  const simulateRoadImpact = () => {
    const location = roadForm.location.trim();
    if (!location) {
      setNotice("Enter a sample location before generating a sensor-simulation report.");
      return;
    }
    const impact = Number(roadImpactG);
    const threshold = Number(roadImpactThresholdG);
    if (!Number.isFinite(impact) || !Number.isFinite(threshold) || threshold <= 0) {
      setNotice("Enter valid positive impact and threshold values.");
      return;
    }
    if (impact < threshold) {
      setNotice("No report generated: the sample impact is below the configured demonstration threshold.");
      return;
    }
    const signature = `${location.toLowerCase()}|${roadForm.latitude}|${roadForm.longitude}`;
    const previous = lastRoadImpact.current;
    if (previous?.signature === signature && Date.now() - previous.at < 60_000) {
      setNotice("Repeated simulated impact suppressed for this location during the 60-second duplicate window.");
      return;
    }
    const severity = impact >= threshold * 1.75 ? "high" : "moderate";
    createRoad.mutate({
      data: {
        issueType: "pothole",
        location,
        latitude: Number(roadForm.latitude),
        longitude: Number(roadForm.longitude),
        severity,
        source: "simulated",
      },
    }, {
      onSuccess: () => {
        lastRoadImpact.current = { signature, at: Date.now() };
        done("Possible road-impact report created from a simulated sensor event; it remains unverified.", [getListRoadReportsQueryKey(), getListPlatformActivityQueryKey()]);
      },
      onError: () => setNotice("The simulated report was rejected or unavailable. Check whether a matching unverified report was submitted within the last 60 seconds."),
    });
  };
  const tabs = groups[2].links;
  const activeName = tabs.find(([,href]) => href === location)?.[0] ?? "Interactive prototype";
  const activeSession = (sessionsQ.data ?? []).find((session: DriverSession) => session.status === "active");
  const latestTrafficObservation = trafficQ.data?.observations?.[0];
  const recentCompletedSession = (sessionsQ.data ?? []).find((session: DriverSession) => session.status === "completed");
  const recentSessionMinutes = recentCompletedSession?.endedAt
    ? Math.max(0, Math.round((Date.parse(String(recentCompletedSession.endedAt)) - Date.parse(String(recentCompletedSession.startedAt))) / 60000))
    : null;
  const maps: MapPoint[] = useMemo(() => [
    ...(incidentQ.data ?? []).map((i: Incident) => ({ lat: i.latitude, lng: i.longitude, title: labelize(i.eventType), detail: `${i.severity} · ${i.status}`, category: "incident" as const })),
    ...(roadQ.data ?? []).map((r: RoadReport) => ({ lat: r.latitude, lng: r.longitude, title: labelize(r.issueType), detail: `${r.severity} · ${r.maintenanceStatus}`, category: "road" as const })),
    ...(trafficQ.data?.observations ?? []).map((t: TrafficObservation) => ({ lat: t.latitude, lng: t.longitude, title: t.intersection, detail: `${t.density} · ${t.vehiclesPerMinute} vehicles/min`, category: "traffic" as const })),
  ], [incidentQ.data, roadQ.data, trafficQ.data]);
  const filteredTrafficObservations = useMemo(() => (trafficQ.data?.observations ?? []).filter((observation) =>
    (trafficDensity === "all" || observation.density === trafficDensity) &&
    `${observation.intersection} ${observation.recommendation}`.toLowerCase().includes(trafficSearch.trim().toLowerCase())
  ), [trafficDensity, trafficQ.data?.observations, trafficSearch]);
  const filteredRoadReports = useMemo(() => (roadQ.data ?? []).filter((report) =>
    (roadStatus === "all" || report.maintenanceStatus === roadStatus) &&
    (roadIssueType === "all" || report.issueType === roadIssueType) &&
    `${report.location} ${report.issueType} ${report.severity} ${report.maintenanceStatus}`.toLowerCase().includes(roadSearch.trim().toLowerCase())
  ), [roadIssueType, roadQ.data, roadSearch, roadStatus]);
  const roadPoints: MapPoint[] = useMemo(() => filteredRoadReports.map(r => ({ lat: r.latitude, lng: r.longitude, title: labelize(r.issueType), detail: `${r.location} · ${r.maintenanceStatus}`, category: "road" })), [filteredRoadReports]);

  useEffect(() => {
    applyPageSeo({
      title: `${activeName} | WFEO Mobility Operations`,
      description: descriptionMap[currentModule] ?? descriptionMap.prototype,
      path: location,
    });
  }, [activeName, currentModule, location]);
  useEffect(() => {
    if (currentModule === "journey" && !journey && journeyQ.data?.length) {
      setJourney(journeyQ.data[0]!);
      setJourneyMapPreviewCurrent(false);
    }
  }, [currentModule, journey, journeyQ.data]);
  useEffect(() => {
    if (currentModule === "fleet" && !fleetResult && fleetOperationsQ.data?.length) {
      setFleetResult(fleetOperationsQ.data[0]!);
      setFleetMapPreviewCurrent(false);
    }
  }, [currentModule, fleetResult, fleetOperationsQ.data]);
  useEffect(() => {
    if (!notice) return undefined;
    const timer = window.setTimeout(() => setNotice(""), 5000);
    return () => clearTimeout(timer);
  }, [notice]);

  const renderRows = (loading: boolean, error: boolean, rows: { id: string | number; title: string; detail: string; status?: string; source?: string; time?: string; action?: ReactNode }[], empty: string) => {
    if (loading) return <div className="skeleton" aria-label="Loading records"/>;
    if (error) return <div className="error-state" role="alert">Records could not be loaded. Retry with the refresh control or check the API service.</div>;
    if (!rows.length) return <div className="empty-state">{empty}</div>;
    return <div className="data-list">{rows.map(row => <article className="data-row" key={row.id} data-testid={`record-${row.id}`}><div><strong>{row.title}</strong><p>{row.detail}</p><p>{row.time ? timeFormat(row.time) : ""}{row.source ? ` · ${labelize(row.source)} source` : ""}</p></div><div>{row.status && <span className="tag">{labelize(row.status)}</span>}{row.action}</div></article>)}</div>;
  };

  const titleMap: Record<string,string> = { prototype:"Interactive prototype", journey:"Sustainable journey planner", traffic:"Traffic intelligence", incidents:"Road safety & incidents", "driver-safety":"Driver safety", "road-conditions":"Road condition monitoring", fleet:"Fleet optimization" };
  const descriptionMap: Record<string,string> = {
    prototype:"Six connected modules share the same demonstration records. Start with any workflow; source labels and integration limits stay in view.",
    journey:"Compare lowest-carbon, fastest, and lowest-cost alternatives; segment factors are editable examples, and costs remain unitless.",
    traffic:"Simulate vehicle classes, queues, and bounded signal timing recommendations; no camera or signal controller is connected.",
    incidents:"Review demonstration incidents and submit simulated events. No emergency calls are placed and response categories are advisory.",
    "driver-safety":"Explore simulated speed warnings and event history. Phone sensors are not read; audio plays only after a user action.",
    "road-conditions":"Simulate impact detection and review candidate reports. A single acceleration event is not proof of road damage.",
    fleet:"Compare routes and apply synthetic restriction checks; live road access, condition, and hazardous-cargo rules remain unverified.",
  };
  const journeyAwards = journey?.options.length ? [
    { label: "Lowest estimated carbon", option: [...journey.options].sort((a, b) => a.emissionsKg - b.emissionsKg)[0]! },
    { label: "Fastest journey", option: [...journey.options].sort((a, b) => a.durationMinutes - b.durationMinutes)[0]! },
    { label: "Lowest estimated cost", option: [...journey.options].sort((a, b) => a.costEstimate - b.costEstimate)[0]! },
  ] : [];
  const heading = <div className="work-heading"><div><div className="work-kicker">WFEO / Mobility operations · demonstration</div><h1>{titleMap[currentModule] ?? "Interactive prototype"}</h1><p>{descriptionMap[currentModule] ?? descriptionMap.prototype}</p></div><div className="button-row" style={{marginTop:0}}><span className="demo-flag">Sample records · not live operations</span>{isLoaded && isSignedIn ? <button className="work-button secondary" type="button" onClick={()=>signOut({redirectUrl:import.meta.env.BASE_URL})}>Sign out</button> : <Link className="work-button secondary" href="/sign-in">Sign in</Link>}<button className="work-button secondary" type="button" onClick={()=>invalidate(getListJourneysQueryKey(),getGetTrafficSnapshotQueryKey(),getListIncidentsQueryKey(),getListDriverEventsQueryKey(),getListDriverSessionsQueryKey(),getListRoadReportsQueryKey(),getListVehiclesQueryKey(),getListNotificationsQueryKey(),getListFleetOperationsQueryKey())} data-testid="button-refresh-module"><RefreshCw size={13}/> Refresh data</button></div></div>;

  return <div className="work-shell"><header className="work-top"><div className="work-top-inner">
    <Link className="work-brand" href="/"><span className="brand-symbol" aria-hidden="true"/>WFEO / Intelligent Mobility</Link>
    <button className="page-menu" type="button" onClick={() => setMenuOpen(!menuOpen)} aria-expanded={menuOpen} data-testid="button-work-menu">{menuOpen ? "Close tools" : "Tools"}</button>
    <nav className={`work-tabs${menuOpen ? " is-open" : ""}`} aria-label="Operational modules">{tabs.map(([label,href])=><Link key={href} href={href} aria-current={location===href?"page":undefined}>{label}</Link>)}</nav>
  </div></header>
  <main className="work-content">{heading}
    <div className="write-access-banner" role="note">
      <span>{canWrite ? "Signed in for demonstration-only changes. Real operational records are not enabled." : "Public demonstration is read-only. Sign in to create or change sample records; no real operational data is supported."}</span>
      {!canWrite && <Link href="/sign-in">Sign in to edit demonstrations <ArrowRight size={13}/></Link>}
    </div>
    {notice && <div className="work-panel" role="status" aria-live="polite" style={{marginBottom:15}} data-testid="status-operation">{notice}</div>}
    {currentModule === "journey" && <section className="work-grid">
      <div className="work-panel span-5"><h2>Plan a journey</h2><p className="panel-note">Google Maps may provide route distance and time. Cost, transfers, and emissions remain modeled; fallback values are labeled.</p>
         <form className="work-form" onSubmit={e=>{e.preventDefault();plan.mutate({data:{origin:journeyForm.origin,destination:journeyForm.destination,preference:journeyForm.preference as "balanced"|"fastest"|"lowest-cost"|"lowest-carbon",accessibilityRequired:journeyForm.accessibilityRequired,modes:["walk","transit","car","bicycle","transit-walk"],emissionFactorsKgPerKm:Object.fromEntries(Object.entries(journeyForm.emissionFactorsKgPerKm).map(([mode,value])=>[mode,Number(value)])) as {walk:number;transit:number;car:number;bicycle:number},occupancyByMode:Object.fromEntries(Object.entries(journeyForm.occupancyByMode).map(([mode,value])=>[mode,Number(value)])) as {walk:number;transit:number;car:number;bicycle:number}}},{onSuccess:r=>{setJourney(r);setJourneyMapPreviewCurrent(true);done("Journey alternatives calculated from the configured demonstration assumptions.",[getListJourneysQueryKey()]);},onError:()=>setNotice("Journey planning failed. Check the API service and try again.")})}}>
        <div className="field"><label htmlFor="journey-origin">Origin</label><input id="journey-origin" required minLength={2} value={journeyForm.origin} onChange={e=>setJourneyForm({...journeyForm,origin:e.target.value})} placeholder="Enter an origin" data-testid="input-journey-origin"/></div>
        <div className="field"><label htmlFor="journey-destination">Destination</label><input id="journey-destination" required minLength={2} value={journeyForm.destination} onChange={e=>setJourneyForm({...journeyForm,destination:e.target.value})} placeholder="Enter a destination" data-testid="input-journey-destination"/></div>
        <div className="field"><label htmlFor="journey-preference">Preference</label><select id="journey-preference" value={journeyForm.preference} onChange={e=>setJourneyForm({...journeyForm,preference:e.target.value})} data-testid="select-journey-preference"><option value="balanced">Balanced</option><option value="fastest">Fastest</option><option value="lowest-cost">Lowest estimated cost</option><option value="lowest-carbon">Lowest estimated carbon</option></select></div>
        <label className="field"><span>Accessibility</span><span><input type="checkbox" checked={journeyForm.accessibilityRequired} onChange={e=>setJourneyForm({...journeyForm,accessibilityRequired:e.target.checked})}/> Prefer accessible options where supported</span></label>
        <details className="field full coordinate-details"><summary>Emissions method and editable assumptions</summary>
          <p className="panel-note">Per-passenger estimate = segment distance × editable kg CO₂e per vehicle-km factor ÷ assumed occupancy. These starting values are demonstration inputs, not local or official factors.</p>
          {(["walk","transit","car","bicycle"] as const).map(mode=><div className="coordinate-grid" key={mode}>
            <div className="field"><label htmlFor={`factor-${mode}`}>{labelize(mode)} factor · kg CO₂e / vehicle-km</label><input required id={`factor-${mode}`} type="number" min="0" max="10" step="0.01" value={journeyForm.emissionFactorsKgPerKm[mode]} onChange={e=>setJourneyForm({...journeyForm,emissionFactorsKgPerKm:{...journeyForm.emissionFactorsKgPerKm,[mode]:e.target.value}})}/></div>
            <div className="field"><label htmlFor={`occupancy-${mode}`}>{labelize(mode)} assumed passengers</label><input required id={`occupancy-${mode}`} type="number" min="0.1" max="500" step="0.1" value={journeyForm.occupancyByMode[mode]} onChange={e=>setJourneyForm({...journeyForm,occupancyByMode:{...journeyForm.occupancyByMode,[mode]:e.target.value}})}/></div>
          </div>)}
          <p className="panel-note">The combined transit + walking option uses an illustrative 75% / 25% distance split. Every segment shows its factor and occupancy.</p>
        </details>
        <details className="field full coordinate-details"><summary>Map preview coordinates · sample defaults</summary><p className="panel-note">These coordinates affect only the illustrative OpenStreetMap preview. Live route requests use the origin and destination text.</p><div className="coordinate-grid">
          <div className="field"><label htmlFor="journey-origin-lat">Origin latitude</label><input id="journey-origin-lat" type="number" step="any" min="-90" max="90" value={journeyForm.originLatitude} onChange={e=>setJourneyForm({...journeyForm,originLatitude:e.target.value})}/></div>
          <div className="field"><label htmlFor="journey-origin-lng">Origin longitude</label><input id="journey-origin-lng" type="number" step="any" min="-180" max="180" value={journeyForm.originLongitude} onChange={e=>setJourneyForm({...journeyForm,originLongitude:e.target.value})}/></div>
          <div className="field"><label htmlFor="journey-destination-lat">Destination latitude</label><input id="journey-destination-lat" type="number" step="any" min="-90" max="90" value={journeyForm.destinationLatitude} onChange={e=>setJourneyForm({...journeyForm,destinationLatitude:e.target.value})}/></div>
          <div className="field"><label htmlFor="journey-destination-lng">Destination longitude</label><input id="journey-destination-lng" type="number" step="any" min="-180" max="180" value={journeyForm.destinationLongitude} onChange={e=>setJourneyForm({...journeyForm,destinationLongitude:e.target.value})}/></div>
        </div></details>
        <div className="field full"><p className="panel-note">If live routing is available, your origin and destination are sent to Google Maps. <Link href="/privacy">Privacy notice</Link>.</p><button className="work-button" disabled={!canWrite||plan.isPending} data-testid="button-plan-journey">{plan.isPending?"Calculating…":"Compare journey options"} <ArrowRight size={14}/></button></div>
        </form>
      </div>
       <div className="work-panel span-7" id="journey-comparison"><h2>Journey comparison</h2><p className="panel-note">Every value identifies its source. Modeled cost units are not local fares or currency.</p>
            {plan.isPending ? <div className="skeleton" /> : journey ? <>
             <div className="demo-flag">{journey.origin} → {journey.destination} · {journey.source === "google-maps" ? "Google Maps + modeled estimates" : journey.source === "mixed" ? "Mixed provider and modeled data" : "Scenario estimates"}</div>
             <ProviderNotice>{journey.providerNotice}</ProviderNotice>
              <div className="metric-row" aria-label="Journey recommendation priorities">
                {journeyAwards.map(({label,option})=><div className="metric" key={label}><div className="metric-label">{label}</div><div className="metric-value" style={{fontSize:18}}>{option.label}</div><div className="metric-foot">{option.emissionsKg} kg CO₂e · {option.durationMinutes} min · {option.costEstimate} unitless cost</div></div>)}
              </div>
             <div style={{ marginTop: 14 }}>
               {journey.options.map((option) => {
                 const selected = journey.selectedRouteId === option.id;
                  const awards = journeyAwards.filter((award) => award.option.id === option.id);
                 return <article className="option-card" key={option.id}>
                   <header className="option-card-heading">
                     <h3>{option.label || labelize(option.mode)}</h3>
                      <div className="button-row" style={{marginTop:0}}>{awards.map(award=><span className="tag good" key={award.label}>{award.label}</span>)}{selected
                        ? <span className="tag">Selected route</span>
                        : <button type="button" className="work-button secondary" disabled={!canWrite||updateJourney.isPending} onClick={() => selectJourneyRoute(option.id)} aria-label={`Select ${option.label || labelize(option.mode)} journey route`} data-testid={`button-select-journey-route-${option.id}`}>Select route</button>}</div>
                   </header>
                   <div className="option-stats"><span><b>{option.durationMinutes}</b> min <i className="route-source">{option.durationSource === "google-maps" ? "Google Maps" : "Modeled"}</i></span><span><b>{option.distanceKm}</b> km <i className="route-source">{option.distanceSource === "google-maps" ? "Google Maps" : "Modeled"}</i></span><span><b>{option.costEstimate}</b> cost units <i className="route-source">Modeled</i></span><span><b>{option.emissionsKg}</b> kg CO₂e est. <i className="route-source">Modeled</i></span><span>{option.transfers} transfers <i className="route-source">Modeled</i></span></div>
                   <p className="panel-note">{option.explanation}</p>
                    {option.segments?.length ? <details className="coordinate-details"><summary>Segment calculation details</summary><div className="data-list">{option.segments.map((segment,index)=><div className="data-row" key={`${option.id}-${index}`}><div><strong>Segment {index+1} · {labelize(segment.mode)}</strong><p>{segment.distanceKm} km · {segment.durationMinutes} min · {segment.costEstimate} unitless cost</p><p>{segment.distanceKm} km × {segment.emissionsFactorKgPerVehicleKm} kg/km ÷ {segment.occupancy} passengers = {segment.emissionsKg} kg CO₂e estimate</p></div><span className="tag">Scenario assumption</span></div>)}</div></details> : <p className="panel-note">Saved historical option predates per-segment calculation details.</p>}
                   <NearbyRouteContext items={option.nearbyContext}/>
                   {option.source === "google-maps" && <p className="panel-note"><a href={googleMapsDirectionsUrl(journey.origin,journey.destination,googleMapsModeForJourney(option.id))} target="_blank" rel="noreferrer">Google Maps · recalculate directions ↗</a></p>}
                 </article>;
               })}
             </div>
             {journeyMapPreviewCurrent && journey.options.some((option) => option.source === "google-maps")
               ? <p className="map-caption">Google Maps route geometry is not displayed on the OpenStreetMap map. <a href={googleMapsDirectionsUrl(journey.origin,journey.destination,googleMapsModeForJourney(journey.selectedRouteId))} target="_blank" rel="noreferrer">Open directions in Google Maps ↗</a></p>
               : journeyMapPreviewCurrent
               ? <RoutePreviewMap from={{ latitude: Number(journeyForm.originLatitude), longitude: Number(journeyForm.originLongitude) }} to={{ latitude: Number(journeyForm.destinationLatitude), longitude: Number(journeyForm.destinationLongitude) }} routes={journey.options.map((option,index)=>({label:option.label||labelize(option.mode),color:option.id===journey.selectedRouteId?"#24251f":["#777970","#9a816b","#71836f","#776b7e"][index%4]!}))}/>
               : <p className="map-caption">Map preview omitted for this saved plan because its editable sample coordinates were not stored.</p>}
             <p className="map-caption">Assumptions: {journey.assumptions}</p>
           </> : <div className="empty-state">Submit an origin and destination to see API-calculated alternatives. The map uses editable sample coordinates and illustrative lines, not a real road route.</div>}
      </div>
        <div className="work-panel span-12"><h2>Saved journey plans</h2><p className="panel-note">Records returned by the shared platform API. Select a saved plan to restore its comparison above.</p>{renderRows(journeyQ.isLoading||journeyQ.isFetching,!!journeyQ.isError,(journeyQ.data??[]).map((j:JourneyPlan)=>({id:j.id,title:`${j.origin} → ${j.destination}`,detail:`${j.options.find(option=>option.id===j.selectedRouteId)?.label??"No route"} selected · ${j.options.length} alternatives · ${j.assumptions}`,status:j.preference,source:j.source,time:j.createdAt,action:<button type="button" className="work-button secondary" onClick={()=>{setJourney(j);setJourneyMapPreviewCurrent(false);window.requestAnimationFrame(()=>document.getElementById("journey-comparison")?.scrollIntoView({behavior:"smooth",block:"start"}));}} aria-label={`View saved options for ${j.origin} to ${j.destination}`} data-testid={`button-view-journey-${j.id}`}>View options</button>})), "No saved journey plans have been returned.")}</div>
    </section>}
    {currentModule === "traffic" && <section className="work-grid">
      <div className="work-panel span-4"><h2>Simulate an observation</h2><p className="panel-note">All coordinates and counts submitted here are sample values for the demonstration.</p><form className="work-form" onSubmit={e=>{e.preventDefault();simulateTraffic.mutate({data:{intersection:trafficForm.intersection,latitude:Number(trafficForm.latitude),longitude:Number(trafficForm.longitude),density:trafficForm.density as "low"|"moderate"|"high"|"severe",vehiclesPerMinute:Number(trafficForm.vehiclesPerMinute)}},{onSuccess:()=>done("Simulated traffic observation added.",[getGetTrafficSnapshotQueryKey()]),onError:()=>setNotice("Traffic observation could not be saved.")})}}>
        <div className="field full"><label htmlFor="traffic-name">Intersection / location</label><input id="traffic-name" required minLength={2} value={trafficForm.intersection} onChange={e=>setTrafficForm({...trafficForm,intersection:e.target.value})} data-testid="input-traffic-location"/></div>
        <div className="field"><label htmlFor="traffic-density">Density</label><select id="traffic-density" value={trafficForm.density} onChange={e=>setTrafficForm({...trafficForm,density:e.target.value})}><option>low</option><option>moderate</option><option>high</option><option>severe</option></select></div>
        <div className="field"><label htmlFor="traffic-count">Vehicles / minute</label><input id="traffic-count" type="number" min="0" max="300" required value={trafficForm.vehiclesPerMinute} onChange={e=>setTrafficForm({...trafficForm,vehiclesPerMinute:e.target.value})}/></div>
         <div className="field full"><span>Congestion progression · sample only</span><div className="button-row" style={{marginTop:0}}>{[["Moderate", "moderate", "22"],["High", "high", "55"],["Severe", "severe", "90"]].map(([label,density,volume])=><button key={density} type="button" className="work-button secondary" onClick={()=>setTrafficForm({...trafficForm,density,vehiclesPerMinute:volume})}>{label}</button>)}</div><p className="panel-note">Each step only fills the form. Submit to create a simulated observation and notification.</p></div>
        <div className="field"><label htmlFor="traffic-lat">Latitude · sample</label><input id="traffic-lat" type="number" step="any" min="-90" max="90" value={trafficForm.latitude} onChange={e=>setTrafficForm({...trafficForm,latitude:e.target.value})}/></div>
        <div className="field"><label htmlFor="traffic-lng">Longitude · sample</label><input id="traffic-lng" type="number" step="any" min="-180" max="180" value={trafficForm.longitude} onChange={e=>setTrafficForm({...trafficForm,longitude:e.target.value})}/></div>
        <div className="field full"><button className="work-button" disabled={!canWrite||simulateTraffic.isPending} data-testid="button-simulate-traffic">{simulateTraffic.isPending?"Submitting…":"Add simulated observation"}</button></div></form>
      </div>
      <div className="work-panel span-8"><h2>Intersection snapshot</h2><p className="panel-note">{trafficQ.data?.label ?? "Waiting for the demonstration snapshot"} · no camera feed or live signal control connected.</p>
         {trafficQ.isLoading?<div className="skeleton"/>:trafficQ.isError?<div className="error-state" role="alert">Traffic snapshot unavailable. Refresh or check the API service.</div>:trafficQ.data?<><div className="metric-row"><div className="metric"><div className="metric-label">Congestion band</div><div className="metric-value">{labelize(trafficQ.data.congestionLevel)}</div><div className="metric-foot">Demonstration classification</div></div><div className="metric"><div className="metric-label">Average speed</div><div className="metric-value">{trafficQ.data.averageSpeedKph}</div><div className="metric-foot">km/h · demonstration value</div></div><div className="metric"><div className="metric-label">Estimated queue</div><div className="metric-value">{latestTrafficObservation?.queueEstimateVehicles ?? "—"}</div><div className="metric-foot">vehicles · illustrative model</div></div></div><div className="data-row"><strong>Simulated vehicle classification</strong><p>{Object.entries(trafficQ.data.vehicleCounts).map(([k,v])=>`${labelize(k)} ${v}`).join(" · ")}</p><p className="panel-note">Aggregate sample counts; no camera feed or computer-vision detections are connected.</p></div>
           {latestTrafficObservation?.signalSafetyPlan && <div className="work-panel" style={{marginTop:12}}><h3>Signal timing recommendation · review only</h3><p className="panel-note">{latestTrafficObservation.recommendation}</p><div className="workflow"><span className="workflow-step">Current green: {latestTrafficObservation.signalSafetyPlan.currentGreenSeconds}s</span><span className="workflow-step">Suggested: {latestTrafficObservation.signalSafetyPlan.recommendedGreenSeconds}s</span><span className="workflow-step">Yellow: {latestTrafficObservation.signalSafetyPlan.yellowSeconds}s</span><span className="workflow-step">All-red: {latestTrafficObservation.signalSafetyPlan.allRedSeconds}s</span><span className="workflow-step">Pedestrian minimum: {latestTrafficObservation.signalSafetyPlan.pedestrianWalkSeconds + latestTrafficObservation.signalSafetyPlan.pedestrianClearanceSeconds}s</span><span className="workflow-step">{latestTrafficObservation.signalSafetyPlan.conflictCheckPassed?"Sample interval overlap check passed":"Sample schedule rejected"}</span></div><p className="panel-note">Bounds are editable engineering-demo assumptions, not local signal standards. Human authorization is required; no signal controller is connected.</p></div>}
            {latestTrafficObservation?.signalSafetyPlan?.phaseSchedule?.length ? <details className="coordinate-details"><summary>Sequential sample phase schedule</summary><div className="workflow">{latestTrafficObservation.signalSafetyPlan.phaseSchedule.map(phase=><span className="workflow-step" key={phase.phase}>{labelize(phase.phase)} · {phase.startSecond}–{phase.endSecond}s</span>)}</div><p className="panel-note">This checks only the demonstration interval sequence for overlap. It is not a real intersection conflict matrix or controller plan.</p></details> : null}
          </>:<div className="empty-state">No traffic snapshot returned.</div>}
      </div>
       <div className="work-panel span-7"><h2>Observation history</h2>
         <div className="dashboard-filters">
           <label>Search traffic events<input type="search" value={trafficSearch} onChange={e=>setTrafficSearch(e.target.value)} placeholder="Intersection or recommendation" data-testid="input-traffic-search"/></label>
           <label>Density filter<select value={trafficDensity} onChange={e=>setTrafficDensity(e.target.value)} data-testid="select-traffic-density-filter"><option value="all">All densities</option><option value="low">Low</option><option value="moderate">Moderate</option><option value="high">High</option><option value="severe">Severe</option></select></label>
         </div>
          {renderRows(trafficQ.isLoading||trafficQ.isFetching,!!trafficQ.isError,filteredTrafficObservations.map((o:TrafficObservation)=>({id:o.id,title:o.intersection,detail:`${o.density} · ${o.vehiclesPerMinute} vehicles/min · estimated queue ${o.queueEstimateVehicles ?? "—"} · green ${o.suggestedGreenSeconds}s · ${o.signalSafetyPlan?.status ?? "safety plan unavailable"} · ${o.recommendation}`,source:o.source,time:o.createdAt})), trafficQ.data?.observations.length ? "No traffic events match the current filters." : "No traffic observations in the returned snapshot.")}</div>
      <div className="work-panel span-5"><h2>Vehicle classification</h2><p className="panel-note">Counts below are API-provided demonstration values, not computer-vision detections.</p>{trafficQ.data ? <div className="data-list">{Object.entries(trafficQ.data.vehicleCounts).map(([type,count])=><div className="data-row" key={type}><strong>{labelize(type)}</strong><span className="tag">{count} sample</span></div>)}</div>:<div className="empty-state">Classification counts are not available.</div>}</div>
       <div className="work-panel span-12"><h2>Intersection map</h2><p className="panel-note">Selectable observation points follow the traffic filters above.</p>{trafficQ.isLoading?<div className="skeleton"/>:trafficQ.isError?<div className="error-state">Traffic locations unavailable.</div>:filteredTrafficObservations.length?<OperationsMap points={filteredTrafficObservations.map(o=>({lat:o.latitude,lng:o.longitude,title:o.intersection,detail:`${o.density} · ${o.vehiclesPerMinute} vehicles/min`,category:"traffic"}))}/>:<div className="empty-state">{trafficQ.data?.observations.length ? "No locations match the current filters." : "No geolocated traffic observations returned."}</div>}</div>
    </section>}
    {currentModule === "incidents" && <section className="work-grid">
      <div className="work-panel span-5"><h2>Log a simulated event</h2><p className="panel-note">This creates an incident record and a simulated notification only. No dispatcher or emergency service is contacted.</p><form className="work-form" onSubmit={e=>{e.preventDefault();createIncident.mutate({data:{...incidentForm,latitude:Number(incidentForm.latitude),longitude:Number(incidentForm.longitude),eventType:incidentForm.eventType as "collision-risk"|"wrong-way"|"stopped-vehicle"|"road-hazard"|"traffic-disturbance"|"medical-emergency"|"fire",severity:incidentForm.severity as "low"|"moderate"|"high"|"critical",responseCategory:incidentForm.responseCategory as "traffic-authority"|"ambulance"|"fire-service"|"road-maintenance"}},{onSuccess:()=>done("Simulated incident created. Response is advisory; verification and authorized human review remain required.",[getListIncidentsQueryKey(),getListPlatformActivityQueryKey(),getListNotificationsQueryKey()]),onError:()=>setNotice("Incident record could not be created.")})}}>
        <div className="field"><label htmlFor="incident-type">Event type</label><select id="incident-type" value={incidentForm.eventType} onChange={e=>{const eventType=e.target.value;setIncidentForm({...incidentForm,eventType,responseCategory:eventType==="medical-emergency"?"ambulance":eventType==="fire"?"fire-service":eventType==="road-hazard"?"road-maintenance":"traffic-authority"});}}>{["collision-risk","wrong-way","stopped-vehicle","road-hazard","traffic-disturbance","medical-emergency","fire"].map(x=><option key={x} value={x}>{labelize(x)}</option>)}</select></div>
        <div className="field"><label htmlFor="incident-severity">Severity estimate</label><select id="incident-severity" value={incidentForm.severity} onChange={e=>setIncidentForm({...incidentForm,severity:e.target.value})}>{["low","moderate","high","critical"].map(x=><option key={x}>{x}</option>)}</select></div>
        <div className="field full"><label htmlFor="incident-location">Location description</label><input id="incident-location" minLength={2} required value={incidentForm.location} onChange={e=>setIncidentForm({...incidentForm,location:e.target.value})}/></div>
         <div className="field"><label htmlFor="incident-lat">Latitude · sample</label><input id="incident-lat" type="number" step="any" min="-90" max="90" value={incidentForm.latitude} onChange={e=>setIncidentForm({...incidentForm,latitude:e.target.value})}/></div>
         <div className="field"><label htmlFor="incident-lng">Longitude · sample</label><input id="incident-lng" type="number" step="any" min="-180" max="180" value={incidentForm.longitude} onChange={e=>setIncidentForm({...incidentForm,longitude:e.target.value})}/></div>
        <div className="field"><span>Suggested response unit</span><strong>{labelize(incidentForm.responseCategory)}</strong><p className="panel-note">Derived from the event category. Medical emergencies recommend ambulance; fire reports recommend fire and rescue. This does not dispatch a unit.</p></div>
        <div className="field full"><label htmlFor="incident-description">Description (min. 3 characters)</label><textarea id="incident-description" required minLength={3} value={incidentForm.description} onChange={e=>setIncidentForm({...incidentForm,description:e.target.value})}/></div>
        <div className="field full"><button className="work-button" disabled={!canWrite||createIncident.isPending} data-testid="button-create-incident">Create simulated incident</button></div></form></div>
       <div className="work-panel span-7"><h2>Incident register</h2><p className="panel-note">Workflow: new → under review → verified → response recommended → resolved.</p>{renderRows(incidentQ.isLoading||incidentQ.isFetching,!!incidentQ.isError,(incidentQ.data??[]).map((i:Incident)=>({id:i.id,title:labelize(i.eventType),detail:`${i.location} · ${i.severity} · ${i.recommendedResponse}`,status:i.status,source:i.source,time:i.detectedAt,action:i.status==="resolved"?<span className="tag good">Complete</span>:canWrite?<button type="button" className="work-button secondary" disabled={updateIncident.isPending} aria-label={`Advance review for ${i.location}`} onClick={()=>updateIncident.mutate({id:i.id,data:{status:i.status==="new"?"under-review":i.status==="under-review"?"verified":i.status==="verified"?"response-recommended":"resolved",verificationStatus:i.verificationStatus==="unverified"?"under-review":"verified"}},{onSuccess:()=>done("Incident workflow status updated.",[getListIncidentsQueryKey()]),onError:()=>setNotice("Incident status update failed.")})} data-testid={`button-review-incident-${i.id}`}>Advance</button>:null})), "No incident records have been returned.")}</div>
      <div className="work-panel span-12"><h2>Incident geography</h2><p className="panel-note">Markers are sample locations from incident records and are not verified in the physical world.</p>{incidentQ.isLoading?<div className="skeleton"/>:incidentQ.isError?<div className="error-state">Incident locations unavailable.</div>:incidentQ.data?.length?<OperationsMap points={incidentQ.data.map(i=>({lat:i.latitude,lng:i.longitude,title:labelize(i.eventType),detail:`${i.location} · ${i.severity} · ${i.status}`,category:"incident"}))}/>:<div className="empty-state">No incident coordinates returned.</div>}</div>
       <div className="work-panel span-12"><h2>Incident notification workflow</h2><div className="workflow">{["Event recorded","Location attached","Category and severity reviewed","Response category recommended","Simulation notification created · not sent externally","Authorized operator review"].map(s=><span className="workflow-step" key={s}>{s}</span>)}</div><p className="panel-note">Notification status is simulated and response status follows the incident workflow. No ambulance, fire service, police, or road agency receives a message.</p></div>
    </section>}
    {currentModule === "driver-safety" && <section className="work-grid">
        <div className="work-panel span-5"><h2>Simulate a driving event</h2><p className="panel-note">No GPS, accelerometer, or gyroscope is being read. Audio is an optional local simulation; do not interact with this screen while driving.</p><form className="work-form" onSubmit={e=>{e.preventDefault();createDriver.mutate({data:{eventType:driverForm.eventType as "sudden-braking"|"harsh-acceleration"|"overspeed"|"abnormal-motion",severity:driverForm.severity as "low"|"moderate"|"high",location:driverForm.location,speedKph:driverForm.speedKph===""?null:Number(driverForm.speedKph),sessionId:activeSession?.id??null}},{onSuccess:()=>{done("Simulated driver-safety event recorded; no phone sensor was accessed.",[getListDriverEventsQueryKey(),getListDriverSessionsQueryKey(),getListPlatformActivityQueryKey(),getListNotificationsQueryKey()]);if(driverForm.eventType==="overspeed"&&driverForm.speedKph!=="")playSpeedWarning(Number(driverForm.speedKph),Number(speedThresholdKph));},onError:()=>setNotice("Driver event could not be recorded.")})}}>
        <div className="field"><label htmlFor="driver-event">Event type</label><select id="driver-event" value={driverForm.eventType} onChange={e=>setDriverForm({...driverForm,eventType:e.target.value})}>{["sudden-braking","harsh-acceleration","overspeed","abnormal-motion"].map(x=><option key={x} value={x}>{labelize(x)}</option>)}</select></div>
        <div className="field"><label htmlFor="driver-severity">Severity estimate</label><select id="driver-severity" value={driverForm.severity} onChange={e=>setDriverForm({...driverForm,severity:e.target.value})}>{["low","moderate","high"].map(x=><option key={x}>{x}</option>)}</select></div>
        <div className="field full"><label htmlFor="driver-location">Location description</label><input id="driver-location" required minLength={2} value={driverForm.location} onChange={e=>setDriverForm({...driverForm,location:e.target.value})} placeholder="Sample location"/></div>
        <div className="field full"><label htmlFor="driver-speed">Optional speed · km/h</label><input id="driver-speed" type="number" min="0" max="250" value={driverForm.speedKph} onChange={e=>setDriverForm({...driverForm,speedKph:e.target.value})}/></div>
        <div className="field full"><label htmlFor="driver-speed-threshold">Configurable demonstration warning threshold · km/h</label><input id="driver-speed-threshold" type="number" min="10" max="200" value={speedThresholdKph} onChange={e=>setSpeedThresholdKph(e.target.value)}/><p className="panel-note">This is an example setting, not a legal road speed limit. A short spoken warning is played only for a submitted overspeed simulation, with a 30-second cooldown.</p></div>
        <div className="field full"><button className="work-button" disabled={!canWrite||createDriver.isPending} data-testid="button-create-driver-event">Record simulated event</button></div></form></div>
      <div className="work-panel span-7"><h2>Safety event history</h2><p className="panel-note">Contextual review, not a driver score or diagnosis.</p>{renderRows(driverQ.isLoading||driverQ.isFetching,!!driverQ.isError,(driverQ.data??[]).map(event=>({id:event.id,title:labelize(event.eventType),detail:`${event.location} · ${event.severity}${event.speedKph!==null?` · ${event.speedKph} km/h`:""}`,source:event.source,time:event.occurredAt})), "No driver-safety events have been returned.")}</div>
       <div className="work-panel span-12"><h2>Driving session</h2><p className="panel-note">Session records persist in the shared database. Speed, GPS distance, accelerometer, and gyroscope data are not collected.</p>
          {sessionsQ.isLoading||sessionsQ.isFetching ? <div className="skeleton" aria-label="Loading driving sessions"/> : sessionsQ.isError ? <div className="error-state" role="alert">Driving session status could not be loaded.</div> : activeSession ? <div className="session-summary"><div><strong>{activeSession.label}</strong><p>Started {activeSession.startedAt.toLocaleString()} · {activeSession.eventCount} simulated safety events</p><span className="tag">Active demonstration session</span></div>{canWrite&&<button type="button" className="work-button secondary" disabled={updateSession.isPending} onClick={()=>updateSession.mutate({id:activeSession.id,data:{status:"completed"}},{onSuccess:()=>done("Demonstration driving session ended.",[getListDriverSessionsQueryKey(),getListNotificationsQueryKey()]),onError:()=>setNotice("Demonstration driving session could not be ended.")})} data-testid="button-end-driver-session">End session</button>}</div> : <>
            <form className="session-start" onSubmit={e=>{e.preventDefault();createSession.mutate({data:{label:sessionLabel}},{onSuccess:()=>done("Demonstration driving session started; device sensors remain off.",[getListDriverSessionsQueryKey(),getListNotificationsQueryKey()]),onError:()=>setNotice("Demonstration driving session could not be started.")})}}><div className="field"><label htmlFor="driver-session-label">Session label</label><input id="driver-session-label" required minLength={2} maxLength={80} value={sessionLabel} onChange={e=>setSessionLabel(e.target.value)}/></div><button type="submit" className="work-button" disabled={!canWrite||createSession.isPending} data-testid="button-start-driver-session">{createSession.isPending?"Starting…":"Start simulated session"}</button></form>
            {recentCompletedSession && <div className="session-summary" style={{marginTop:12}}><div><strong>Last session: {recentCompletedSession.label}</strong><p>Started {new Date(String(recentCompletedSession.startedAt)).toLocaleString()} · Ended {new Date(String(recentCompletedSession.endedAt)).toLocaleString()} · {recentSessionMinutes} min · {recentCompletedSession.eventCount} simulated safety events</p><span className="tag">Completed demonstration session</span></div></div>}
          </>}
         <div className="demo-flag" style={{marginTop:12}}>Sensor capability: simulated inputs only</div></div>
    </section>}
    {currentModule === "road-conditions" && <section className="work-grid">
      <div className="work-panel span-4"><h2>Submit a road report</h2><p className="panel-note">Locations are sample coordinates; reports remain unverified until reviewed.</p><form className="work-form" onSubmit={e=>{e.preventDefault();createRoad.mutate({data:{...roadForm,latitude:Number(roadForm.latitude),longitude:Number(roadForm.longitude),issueType:roadForm.issueType as "pothole"|"uneven-surface"|"speed-bump"|"vibration",severity:roadForm.severity as "low"|"moderate"|"high",source:roadForm.source as "simulated"|"user-report"}},{onSuccess:()=>done("Road report submitted; it is not a confirmed defect.",[getListRoadReportsQueryKey(),getListPlatformActivityQueryKey()]),onError:()=>setNotice("Road report could not be submitted.")})}}>
        <div className="field"><label htmlFor="road-type">Issue type</label><select id="road-type" value={roadForm.issueType} onChange={e=>setRoadForm({...roadForm,issueType:e.target.value})}>{["pothole","uneven-surface","speed-bump","vibration"].map(x=><option key={x} value={x}>{labelize(x)}</option>)}</select></div>
        <div className="field"><label htmlFor="road-severity">Severity estimate</label><select id="road-severity" value={roadForm.severity} onChange={e=>setRoadForm({...roadForm,severity:e.target.value})}>{["low","moderate","high"].map(x=><option key={x}>{x}</option>)}</select></div>
        <div className="field full"><label htmlFor="road-location">Location description</label><input id="road-location" required minLength={2} value={roadForm.location} onChange={e=>setRoadForm({...roadForm,location:e.target.value})}/></div>
         <div className="field"><label htmlFor="road-lat">Latitude · sample</label><input id="road-lat" type="number" step="any" min="-90" max="90" value={roadForm.latitude} onChange={e=>setRoadForm({...roadForm,latitude:e.target.value})}/></div>
         <div className="field"><label htmlFor="road-lng">Longitude · sample</label><input id="road-lng" type="number" step="any" min="-180" max="180" value={roadForm.longitude} onChange={e=>setRoadForm({...roadForm,longitude:e.target.value})}/></div>
        <div className="field full"><button className="work-button" disabled={!canWrite||createRoad.isPending} data-testid="button-create-road-report">Submit report</button></div></form></div>
       <div className="work-panel span-4"><h2>Sensor observation simulation</h2><p className="panel-note">No phone accelerometer or GPS is accessed. This uses the sample location in the report form and never confirms a road defect.</p><div className="work-form"><div className="field"><label htmlFor="road-impact-value">Simulated impact · g</label><input id="road-impact-value" type="number" min="0" max="10" step="0.1" value={roadImpactG} onChange={e=>setRoadImpactG(e.target.value)}/></div><div className="field"><label htmlFor="road-impact-threshold">Configurable demo threshold · g</label><input id="road-impact-threshold" type="number" min="0.1" max="10" step="0.1" value={roadImpactThresholdG} onChange={e=>setRoadImpactThresholdG(e.target.value)}/></div><button className="work-button" type="button" disabled={!canWrite||createRoad.isPending} onClick={simulateRoadImpact} data-testid="button-simulate-road-impact">{createRoad.isPending?"Recording…":"Analyze sample impact"}</button><p className="panel-note">Above threshold creates an unverified possible-impact report. Repeated submissions for the same sample location are suppressed for 60 seconds.</p><div className="workflow">{["Sensor observation · simulated","Impact threshold check","Possible issue · unverified","Human verification","Maintenance review"].map(step=><span className="workflow-step" key={step}>{step}</span>)}</div></div></div>
       <div className="work-panel span-8"><h2>Road issue map</h2>
         <div className="dashboard-filters">
           <label>Search road reports<input type="search" value={roadSearch} onChange={e=>setRoadSearch(e.target.value)} placeholder="Location, issue, severity" data-testid="input-road-search"/></label>
           <label>Maintenance status<select value={roadStatus} onChange={e=>setRoadStatus(e.target.value)} data-testid="select-road-status-filter"><option value="all">All statuses</option>{["reported","under-review","verified","assigned","under-maintenance","resolved"].map(x=><option key={x} value={x}>{labelize(x)}</option>)}</select></label>
           <label>Issue type<select value={roadIssueType} onChange={e=>setRoadIssueType(e.target.value)} data-testid="select-road-type-filter"><option value="all">All issue types</option>{["pothole","uneven-surface","speed-bump","vibration"].map(x=><option key={x} value={x}>{labelize(x)}</option>)}</select></label>
         </div>
         {roadQ.isLoading?<div className="skeleton"/>:roadQ.isError?<div className="error-state" role="alert">Road report map unavailable.</div>:filteredRoadReports.length?<OperationsMap points={roadPoints}/>:<div className="empty-state">{roadQ.data?.length ? "No road reports match the current filters." : "No road report locations have been returned."}</div>}</div>
       <div className="work-panel span-12"><h2>Maintenance register</h2><p className="panel-note">Reported → Under review → Verified → Assigned → Under maintenance → Resolved. Status changes are tracked through API-supported updates; the filters above apply to this register and its map.</p>{renderRows(roadQ.isLoading||roadQ.isFetching,!!roadQ.isError,filteredRoadReports.map((r:RoadReport)=>({id:r.id,title:labelize(r.issueType),detail:`${r.location} · ${r.severity} · ${r.supportingObservations} supporting observations · priority ${r.maintenancePriority}`,status:r.maintenanceStatus,source:r.source,time:r.reportedAt,action:r.maintenanceStatus==="resolved"?<span className="tag good">Complete</span>:canWrite?<button className="work-button secondary" type="button" disabled={updateRoad.isPending} onClick={()=>updateRoad.mutate({id:r.id,data:{verificationStatus:r.verificationStatus==="unverified"?"under-review":"verified",maintenanceStatus:r.maintenanceStatus==="reported"?"under-review":r.maintenanceStatus==="under-review"?"verified":r.maintenanceStatus==="verified"?"assigned":r.maintenanceStatus==="assigned"?"under-maintenance":"resolved",supportingObservations:Math.max(1,r.supportingObservations)}},{onSuccess:()=>done("Road report review stage updated.",[getListRoadReportsQueryKey()]),onError:()=>setNotice("Maintenance status update failed.")})} data-testid={`button-advance-road-${r.id}`}>Advance status</button>:null})), roadQ.data?.length ? "No road reports match the current filters." : "No road reports have been returned.")}</div>
    </section>}
    {currentModule === "fleet" && <section className="work-grid">
      <div className="work-panel span-4"><h2>Add a vehicle profile</h2><p className="panel-note">Vehicle values are entered for route modeling; they are not a live fleet feed.</p><form className="work-form" onSubmit={e=>{e.preventDefault();createVehicle.mutate({data:{name:vehicleForm.name,vehicleType:vehicleForm.vehicleType as "passenger-car"|"delivery-van"|"heavy-truck"|"fuel-truck"|"other",cargoWeightKg:Number(vehicleForm.cargoWeightKg),fuelLitersPer100Km:Number(vehicleForm.fuelLitersPer100Km)}},{onSuccess:()=>done("Vehicle profile added to the shared demonstration fleet.",[getListVehiclesQueryKey()]),onError:()=>setNotice("Vehicle profile could not be saved.")})}}>
        <div className="field full"><label htmlFor="vehicle-name">Vehicle name</label><input id="vehicle-name" required minLength={2} value={vehicleForm.name} onChange={e=>setVehicleForm({...vehicleForm,name:e.target.value})}/></div>
        <div className="field full"><label htmlFor="vehicle-type">Vehicle type</label><select id="vehicle-type" value={vehicleForm.vehicleType} onChange={e=>setVehicleForm({...vehicleForm,vehicleType:e.target.value})}>{["passenger-car","delivery-van","heavy-truck","fuel-truck","other"].map(x=><option key={x} value={x}>{labelize(x)}</option>)}</select></div>
        <div className="field"><label htmlFor="vehicle-cargo">Cargo weight · kg</label><input id="vehicle-cargo" type="number" min="0" max="50000" required value={vehicleForm.cargoWeightKg} onChange={e=>setVehicleForm({...vehicleForm,cargoWeightKg:e.target.value})}/></div>
        <div className="field"><label htmlFor="vehicle-fuel">Fuel rate · L/100km</label><input id="vehicle-fuel" type="number" min=".1" max="100" step=".1" required value={vehicleForm.fuelLitersPer100Km} onChange={e=>setVehicleForm({...vehicleForm,fuelLitersPer100Km:e.target.value})}/></div>
        <div className="field full"><button className="work-button" disabled={!canWrite||createVehicle.isPending} data-testid="button-add-vehicle">Add vehicle</button></div></form></div>
      <div className="work-panel span-8" id="fleet-route-results"><h2>Fleet route comparison</h2><p className="panel-note">Google Maps may provide distance and time. Fuel is modeled. Synthetic sample road profiles can reject scenario routes, but do not represent real access, restrictions, or road conditions.</p><form className="work-form" onSubmit={e=>{e.preventDefault();if(!fleetForm.vehicleId){setNotice("Select a vehicle before optimizing.");return;}optimize.mutate({data:{vehicleId:Number(fleetForm.vehicleId),origin:fleetForm.origin,destination:fleetForm.destination}},{onSuccess:r=>{setFleetResult(r);setFleetMapPreviewCurrent(true);done("Route values returned with their sources and sample safety checks labeled.",[getListPlatformActivityQueryKey(),getListFleetOperationsQueryKey()]);},onError:()=>setNotice("Route optimization failed.")})}}>
        <div className="field full"><label htmlFor="fleet-vehicle">Vehicle</label><select required id="fleet-vehicle" value={fleetForm.vehicleId} onChange={e=>setFleetForm({...fleetForm,vehicleId:e.target.value})}><option value="">Choose an available vehicle</option>{(vehiclesQ.data??[]).map((v:Vehicle)=><option key={v.id} value={v.id}>{v.name} · {labelize(v.vehicleType)} · {v.cargoWeightKg} kg cargo</option>)}</select></div>
        <div className="field"><label htmlFor="fleet-origin">Origin</label><input required minLength={2} id="fleet-origin" value={fleetForm.origin} onChange={e=>setFleetForm({...fleetForm,origin:e.target.value})}/></div>
        <div className="field"><label htmlFor="fleet-destination">Destination</label><input required minLength={2} id="fleet-destination" value={fleetForm.destination} onChange={e=>setFleetForm({...fleetForm,destination:e.target.value})}/></div>
         <details className="field full coordinate-details"><summary>Map preview coordinates · sample defaults</summary><p className="panel-note">These coordinates affect only the illustrative OpenStreetMap preview. Live route requests use the origin and destination text.</p><div className="coordinate-grid">
           <div className="field"><label htmlFor="fleet-origin-lat">Origin latitude</label><input id="fleet-origin-lat" type="number" step="any" min="-90" max="90" value={fleetForm.originLatitude} onChange={e=>setFleetForm({...fleetForm,originLatitude:e.target.value})}/></div>
           <div className="field"><label htmlFor="fleet-origin-lng">Origin longitude</label><input id="fleet-origin-lng" type="number" step="any" min="-180" max="180" value={fleetForm.originLongitude} onChange={e=>setFleetForm({...fleetForm,originLongitude:e.target.value})}/></div>
           <div className="field"><label htmlFor="fleet-destination-lat">Destination latitude</label><input id="fleet-destination-lat" type="number" step="any" min="-90" max="90" value={fleetForm.destinationLatitude} onChange={e=>setFleetForm({...fleetForm,destinationLatitude:e.target.value})}/></div>
           <div className="field"><label htmlFor="fleet-destination-lng">Destination longitude</label><input id="fleet-destination-lng" type="number" step="any" min="-180" max="180" value={fleetForm.destinationLongitude} onChange={e=>setFleetForm({...fleetForm,destinationLongitude:e.target.value})}/></div>
         </div></details>
        <div className="field full"><p className="panel-note">If live routing is available, your origin and destination are sent to Google Maps. <Link href="/privacy">Privacy notice</Link>.</p><button className="work-button" disabled={!canWrite||optimize.isPending||vehiclesQ.isLoading} data-testid="button-optimize-fleet">{optimize.isPending?"Comparing routes…":"Compare route options"} <ArrowRight size={14}/></button></div></form>
        {vehiclesQ.data?.length===0&&!vehiclesQ.isLoading&&<p className="panel-note">Add a vehicle profile to enable route comparison.</p>}
            {fleetResult&&<>
              <div className="demo-flag" style={{marginTop:16}}>{fleetResult.recommendedRouteId ? "Recommended scenario route: " : "No route cleared: "}{fleetResult.recommendedReason} · {fleetResult.source === "google-maps" ? "Google Maps + modeled fuel" : fleetResult.source === "mixed" ? "Mixed provider and modeled data" : "Scenario estimates"}</div>
              <ProviderNotice>{fleetResult.providerNotice}</ProviderNotice>
              <div style={{marginTop:13}}>{fleetResult.options.map(route=>{
                const selected=route.id===fleetResult.selectedRouteId;
                return <article className="option-card" key={route.id}>
                  <header className="option-card-heading">
                    <h3>{route.label}</h3>
                    <div className="option-card-tags">{selected&&<span className="tag good">Selected route</span>}{route.id===fleetResult.recommendedRouteId&&<span className="tag">Recommended</span>}</div>
                    {!selected&&canWrite&&<button type="button" className="work-button secondary" disabled={updateFleetOperation.isPending||route.safetyAssessment?.status==="rejected"} onClick={()=>selectFleetRoute(route.id)} aria-label={`Select ${route.label} fleet route`} data-testid={`button-select-fleet-route-${route.id}`}>Select route</button>}
                  </header>
                  <div className="option-stats">
                    <span>{route.distanceKm} km <i className="route-source">{route.distanceSource === "google-maps" ? "Google Maps" : "Modeled"}</i></span>
                    <span>{route.durationMinutes} min <i className="route-source">{route.durationSource === "google-maps" ? "Google Maps" : "Modeled"}</i></span>
                    <span>{route.estimatedFuelLiters} L fuel <i className="route-source">Modeled</i></span>
                    <span>{labelize(route.roadSuitability)} <i className="route-source">Unverified</i></span>
                    <span>Combined modeled score {route.score}</span>
                  </div>
                  <p className="panel-note">{route.explanation}</p>
                  <p className="panel-note">Restrictions: {route.restrictions.length?route.restrictions.join(", "):"No verified restriction data is connected."}</p>
                  {route.safetyAssessment && <details className="coordinate-details"><summary>Road-profile assessment · {labelize(route.safetyAssessment.status)}</summary><div className="data-row"><div><strong>{route.safetyAssessment.source==="simulated"?"Synthetic scenario profile":"No verified road profile"}</strong><p>Width: {route.safetyAssessment.roadWidthMeters === null ? "unknown" : `${route.safetyAssessment.roadWidthMeters} m`} · condition: {labelize(route.safetyAssessment.roadCondition)} · residential exposure: {labelize(route.safetyAssessment.residentialExposure)} · hazardous cargo: {route.safetyAssessment.hazardousCargoPermitted === null ? "unknown" : route.safetyAssessment.hazardousCargoPermitted ? "allowed in sample" : "restricted in sample"}</p><p>{route.safetyAssessment.explanation}</p></div><span className="tag">{route.safetyAssessment.source==="simulated"?"Simulation only":"Unverified"}</span></div></details>}
                  <NearbyRouteContext items={route.nearbyContext}/>
                  {route.source === "google-maps" && <p className="panel-note"><a href={googleMapsDirectionsUrl(fleetResult.origin,fleetResult.destination)} target="_blank" rel="noreferrer">Google Maps · recalculate directions ↗</a></p>}
                </article>;
              })}</div>
              {fleetMapPreviewCurrent && fleetResult.options.some((route) => route.source === "google-maps")
                ? <p className="map-caption">Google Maps route geometry is not displayed on the OpenStreetMap map. <a href={googleMapsDirectionsUrl(fleetResult.origin,fleetResult.destination)} target="_blank" rel="noreferrer">Open directions in Google Maps ↗</a></p>
                : fleetMapPreviewCurrent
                  ? <RoutePreviewMap from={{latitude:Number(fleetForm.originLatitude),longitude:Number(fleetForm.originLongitude)}} to={{latitude:Number(fleetForm.destinationLatitude),longitude:Number(fleetForm.destinationLongitude)}} routes={fleetResult.options.map((route,index)=>({label:route.label,color:route.id===fleetResult.selectedRouteId?"#24251f":["#8a7058","#71836f","#776b7e"][index%3]!}))}/>
                  : <p className="map-caption">Map preview omitted for this saved scenario because its editable sample coordinates were not stored.</p>}
              <p className="map-caption">Assumptions: {fleetResult.assumptions}</p>
            </>}
      </div>
      <div className="work-panel span-12"><h2>Fleet profiles</h2>{renderRows(vehiclesQ.isLoading||vehiclesQ.isFetching,!!vehiclesQ.isError,(vehiclesQ.data??[]).map((v:Vehicle)=>({id:v.id,title:v.name,detail:`${labelize(v.vehicleType)} · ${v.cargoWeightKg} kg cargo · ${v.fuelLitersPer100Km} L/100 km`,status:v.source,time:v.addedAt,action:canWrite?<button type="button" className="work-button secondary" onClick={()=>updateVehicle.mutate({id:v.id,data:{cargoWeightKg:Math.max(0,v.cargoWeightKg+1)}},{onSuccess:()=>done("Vehicle cargo profile adjusted by 1 kg for demonstration.",[getListVehiclesQueryKey()]),onError:()=>setNotice("Vehicle profile update failed.")})} data-testid={`button-adjust-cargo-${v.id}`}>Adjust cargo +1 kg</button>:null})), "No vehicle profiles have been returned.")}</div>
        <div className="work-panel span-12"><h2>Saved route comparisons</h2><p className="panel-note">Previous fleet scenarios are persisted and labeled as simulated recommendations. Select one to restore its route options above.</p>{renderRows(fleetOperationsQ.isLoading||fleetOperationsQ.isFetching,!!fleetOperationsQ.isError,(fleetOperationsQ.data??[]).map(operation=>({id:operation.id,title:`${operation.origin} → ${operation.destination}`,detail:`${operation.options.find(route=>route.id===operation.selectedRouteId)?.label??"No route"} selected · ${operation.options.length} alternatives · recommended ${operation.recommendedRouteId} · ${operation.recommendedReason}`,status:"recommendation only",source:operation.source,time:String(operation.createdAt),action:<button type="button" className="work-button secondary" onClick={()=>{setFleetResult(operation);setFleetMapPreviewCurrent(false);window.requestAnimationFrame(()=>document.getElementById("fleet-route-results")?.scrollIntoView({behavior:"smooth",block:"start"}));}} aria-label={`View saved route options from ${operation.origin} to ${operation.destination}`} data-testid={`button-view-fleet-operation-${operation.id}`}>View options</button>})), "No fleet route comparisons have been saved.")}</div>
    </section>}
    {currentModule === "prototype" && <section className="work-grid">
      <div className="work-panel span-8"><h2>Geographic overview</h2><p className="panel-note">Only API records with coordinates appear. Map base by OpenStreetMap; coordinates in demonstration records are samples.</p>
        {[trafficQ,incidentQ,roadQ].some(q=>q.isLoading)?<div className="skeleton"/>:[trafficQ,incidentQ,roadQ].some(q=>q.isError)?<div className="error-state" role="alert">Some map layers are unavailable. Use the module pages to retry.</div>:maps.length?<OperationsMap points={maps}/>:<div className="empty-state">No geolocated records returned yet. Add a simulated observation, incident, or road report to explore selectable map points.</div>}
      </div>
      <div className="work-panel span-4"><h2>Shared activity</h2><p className="panel-note">Notifications returned by the application API.</p>{renderRows(notifyQ.isLoading||notifyQ.isFetching,!!notifyQ.isError,(notifyQ.data??[]).map(n=>({id:n.id,title:n.title,detail:n.detail,status:n.severity,source:n.source,time:n.occurredAt})), "No notifications have been returned.")}</div>
      {tabs.slice(0,6).map(([label,href],i)=><article className="work-panel span-4" key={href}><div className="work-kicker">Module 0{i+1}</div><h2 style={{marginTop:9}}>{label}</h2><p className="panel-note">{descriptionMap[(["journey","traffic","incidents","driver-safety","road-conditions","fleet"])[i]]}</p><Link className="work-button secondary" href={href} data-testid={`link-module-${i+1}`}>Open module <ArrowRight size={13}/></Link></article>)}
      <div className="work-panel span-12"><h2>Integration boundary</h2><div className="workflow"><span className="workflow-step">Implemented API workflows</span><span className="workflow-step">Simulated sensor / traffic examples</span><span className="workflow-step">OSM map tiles</span><span className="workflow-step">No live dispatch or signal control</span></div></div>
    </section>}
  </main></div>;
}

const CHART = { line: "#0079F2", fill: "#dceafe", accent: "#0079F2" };
const safeRows = (rows: {label:string;value:number}[]) => rows.map(r=>({label:r.label,value:r.value}));
function DashboardChart({ title, rows, filename, empty, dark, kind="area", loading=false, error=false }: { title:string; rows:{label:string;value:number}[]; filename:string; empty:string; dark:boolean; kind?: "area"|"bar"; loading?:boolean; error?:boolean }) {
  return <section className="work-panel span-6"><header style={{display:"flex",justifyContent:"space-between",alignItems:"center",gap:8}}><h2>{title}</h2>{rows.length>0&&<button className="work-button secondary no-print" onClick={()=>exportCsv(filename,safeRows(rows))} aria-label={`Export ${title} chart data as CSV`} data-testid={`button-export-${filename}`}><Download size={13}/> CSV</button>}</header>
    {loading?<div className="skeleton" style={{height:250,marginTop:15}} aria-label={`Loading ${title}`}/>:error?<div className="error-state">{empty}</div>:rows.length===0?<div className="empty-state">{empty}</div>:<div style={{height:250,marginTop:15}}><ResponsiveContainer width="100%" height="100%">{kind==="area"?<AreaChart data={rows}><defs><linearGradient id={`fill-${filename}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor={CHART.accent} stopOpacity={.42}/><stop offset="95%" stopColor={CHART.accent} stopOpacity={.03}/></linearGradient></defs><CartesianGrid strokeDasharray="3 3" stroke={dark?"#3c3e39":"#deddd5"}/><XAxis dataKey="label" tick={{fontSize:10,fill:dark?"#b3b4ad":"#676960"}}/><YAxis tick={{fontSize:10,fill:dark?"#b3b4ad":"#676960"}}/><Tooltip isAnimationActive={false}/><Area dataKey="value" name={title} type="linear" stroke={CHART.line} fill={`url(#fill-${filename})`} isAnimationActive={false}/></AreaChart>:<BarChart data={rows}><CartesianGrid strokeDasharray="3 3" stroke={dark?"#3c3e39":"#deddd5"}/><XAxis dataKey="label" tick={{fontSize:10,fill:dark?"#b3b4ad":"#676960"}}/><YAxis tick={{fontSize:10,fill:dark?"#b3b4ad":"#676960"}}/><Tooltip isAnimationActive={false}/><Bar dataKey="value" fill={CHART.accent} isAnimationActive={false} radius={[2, 2, 0, 0]}/></BarChart>}</ResponsiveContainer></div>}</section>;
}

export function Dashboard() {
  const summary = useGetPlatformSummary(), traffic=useGetTrafficSnapshot(), activity=useListPlatformActivity();
  const incidents=useListIncidents(), roads=useListRoadReports(), drivers=useListDriverEvents(), vehicles=useListVehicles(), journeys=useListJourneys(), fleetOperations=useListFleetOperations();
  const notifications=useListNotifications();
  const client=useQueryClient();
  const [dark,setDark]=useState(false),[auto,setAuto]=useState(false),[interval,setIntervalMs]=useState(300000),[menu,setMenu]=useState(false),[search,setSearch]=useState(""),[sourceFilter,setSourceFilter]=useState("all");
  const dropdownRef=useRef<HTMLDivElement>(null);
  const loading=[summary,traffic,activity,incidents,roads,drivers,vehicles,journeys,fleetOperations,notifications].some(q=>q.isLoading||q.isFetching);
  const failed=[summary,traffic,activity,incidents,roads,drivers,vehicles,journeys,fleetOperations,notifications].some(q=>q.isError);
  const keys=[getGetPlatformSummaryQueryKey(),getGetTrafficSnapshotQueryKey(),getListPlatformActivityQueryKey(),getListIncidentsQueryKey(),getListRoadReportsQueryKey(),getListDriverEventsQueryKey(),getListVehiclesQueryKey(),getListJourneysQueryKey(),getListNotificationsQueryKey(),getListFleetOperationsQueryKey()];
  const refresh=()=>keys.forEach(queryKey=>{void client.invalidateQueries({queryKey});});
  const dataRows=(activity.data??[]).map((a,i)=>({id:a.id,title:a.title,detail:a.detail,category:a.category,status:a.status,source:a.source,time:a.occurredAt,sort:i}));
  const filteredRows=dataRows.filter(row=>(sourceFilter==="all"||row.source===sourceFilter)&&`${row.title} ${row.detail} ${row.category} ${row.status} ${row.source}`.toLowerCase().includes(search.toLowerCase()));
  const dashboardStats = [
    ["Traffic index",summary.data?.trafficIndex,"API summary · demonstration"],
    ["Active incidents",summary.data?.activeIncidents,"Shared incident records"],
    ["Open road reports",summary.data?.openRoadReports,"Shared road reports"],
    ["Fleet vehicles",summary.data?.fleetVehicles,"Shared vehicle profiles"],
    ["Saved journeys",summary.data?.savedJourneys,"Shared journey plans"],
    ["Estimated carbon",summary.data?.estimatedCarbonKg===undefined?undefined:`${summary.data.estimatedCarbonKg} kg`,"Estimated value · assumptions apply"],
  ];
  const trend=(summary.data?.trafficTrend??[]).map(t=>({label:t.label,value:t.value}));
  const trafficTrend=(traffic.data?.trend??[]).map(t=>({label:t.label,value:t.value}));
  const domainRows=[{label:"Traffic events",value:traffic.data?.observations.length??0},{label:"Incidents",value:incidents.data?.length??0},{label:"Road reports",value:roads.data?.length??0},{label:"Driver events",value:drivers.data?.length??0},{label:"Journeys",value:journeys.data?.length??0},{label:"Vehicles",value:vehicles.data?.length??0},{label:"Fleet scenarios",value:fleetOperations.data?.length??0},{label:"Simulated notices",value:notifications.data?.length??0}];
  useEffect(()=>{document.documentElement.classList.toggle("dark",dark);return()=>document.documentElement.classList.remove("dark");},[dark]);
  useEffect(()=>{if(!auto)return;const id=window.setInterval(refresh,Math.max(interval,300000));return()=>window.clearInterval(id);},[auto,interval]);
  useEffect(()=>{const onOutside=(e:MouseEvent)=>{if(dropdownRef.current&&!dropdownRef.current.contains(e.target as Node))setMenu(false);};document.addEventListener("mousedown",onOutside);return()=>document.removeEventListener("mousedown",onOutside);},[]);
  const refreshed=summary.dataUpdatedAt?new Date(summary.dataUpdatedAt).toLocaleString():"Waiting for first response";
  useEffect(() => {
    applyPageSeo({
      title: "Operations Dashboard | WFEO Mobility",
      description: "Review shared demonstration records for traffic, incidents, road reports, vehicles, and modeled journeys.",
      path: "/dashboard",
    });
  }, []);
  return <div className={`work-shell dashboard-shell${dark?" is-dark":""}`}><header className="work-top"><div className="work-top-inner"><Link className="work-brand" href="/"><span className="brand-symbol" aria-hidden="true"/>WFEO / Mobility operations</Link><nav className="work-tabs" aria-label="Operations dashboard navigation"><Link href="/prototype">Prototype</Link><Link href="/prototype/traffic">Traffic</Link><Link href="/prototype/incidents">Incidents</Link><Link href="/prototype/road-conditions">Road reports</Link><Link href="/prototype/fleet">Fleet</Link></nav></div></header>
  <main className="work-content"><div className="work-heading"><div><div className="work-kicker">Operations / shared platform data</div><h1>Operational dashboard</h1><p>One view of API-backed demonstration records. Figures are not live city measurements.</p><p className="map-caption">Data sources: application API · demonstration / simulated records · last updated {refreshed}</p></div>
    <div className="button-row no-print" style={{marginTop:0}}>
      <div className="refresh-wrap" ref={dropdownRef}><div className="split-refresh"><button type="button" onClick={refresh} disabled={loading} data-testid="button-refresh-dashboard"><RefreshCw size={14}/>{loading?"Refreshing":"Refresh"}</button><button type="button" aria-label="Refresh options" aria-expanded={menu} onClick={()=>setMenu(!menu)} data-testid="button-refresh-options"><ChevronDown size={13}/></button></div>{menu&&<div className="refresh-menu"><label className="refresh-toggle"><input type="checkbox" checked={auto} onChange={e=>setAuto(e.target.checked)}/> Enable opt-in auto-refresh</label><p>Minimum interval: 5 minutes</p>{[{label:"Every 5 minutes",value:300000},{label:"Every 15 minutes",value:900000},{label:"Every hour",value:3600000}].map(opt=><button type="button" key={opt.value} onClick={()=>{setIntervalMs(opt.value);setMenu(false)}}>{opt.label}{interval===opt.value&&<Check size={13}/>}</button>)}</div>}</div>
      <button className="work-button secondary" type="button" onClick={()=>window.print()} aria-label="Print or save dashboard as PDF" data-testid="button-print-dashboard"><Printer size={14}/> Print / PDF</button>
      <button className="work-button secondary" type="button" onClick={()=>setDark(!dark)} aria-label="Toggle dashboard dark mode" data-testid="button-dashboard-dark">{dark?<Sun size={14}/>:<Moon size={14}/>} {dark?"Light":"Dark"}</button>
    </div>
  </div>
  {failed&&<div className="error-state" role="alert" style={{marginBottom:15}} data-testid="status-dashboard-error">Some dashboard data could not be loaded. Use Refresh to retry; other data sections remain available.</div>}
  <div className="metric-row">{dashboardStats.map(([label,value,foot])=><section className="metric" key={String(label)}><div className="metric-label">{label}</div>{loading?<><div className="skeleton" style={{height:31,marginTop:10}}/><div className="metric-foot">Loading API data</div></>:<><div className="metric-value">{value??"—"}</div><div className="metric-foot">{foot}</div></>}</section>)}</div>
  <section className="work-grid">
    <DashboardChart title="Platform traffic trend" rows={trend} filename="platform-traffic-trend.csv" empty="No platform trend points returned." dark={dark} loading={summary.isLoading||summary.isFetching} error={!!summary.isError}/>
    <DashboardChart title="Traffic snapshot trend" rows={trafficTrend} filename="traffic-snapshot-trend.csv" empty="No traffic trend points returned." dark={dark} loading={traffic.isLoading||traffic.isFetching} error={!!traffic.isError}/>
     <DashboardChart title="Records by domain" rows={domainRows} filename="records-by-domain.csv" empty="No domain records returned." dark={dark} kind="bar" loading={[traffic,incidents,roads,drivers,vehicles,journeys,fleetOperations,notifications].some(q=>q.isLoading||q.isFetching)} error={[traffic,incidents,roads,drivers,vehicles,journeys,fleetOperations,notifications].some(q=>q.isError)}/>
    <section className="work-panel span-6"><h2>Geographic overview</h2><p className="panel-note">Selectable map points from shared traffic, incident, and road-report API records.</p>
      {[traffic,incidents,roads].some(q=>q.isLoading)?<div className="skeleton"/>:[traffic,incidents,roads].some(q=>q.isError)?<div className="error-state">One or more map layers unavailable; refresh to retry.</div>:<OperationsMap points={[...(incidents.data??[]).map(i=>({lat:i.latitude,lng:i.longitude,title:labelize(i.eventType),detail:`${i.severity} · ${i.status}`,category:"incident" as const})),...(roads.data??[]).map(r=>({lat:r.latitude,lng:r.longitude,title:labelize(r.issueType),detail:`${r.maintenanceStatus} · ${r.location}`,category:"road" as const})),...(traffic.data?.observations??[]).map(o=>({lat:o.latitude,lng:o.longitude,title:o.intersection,detail:`${o.density} · ${o.vehiclesPerMinute} vehicles/min`,category:"traffic" as const}))]}/>}
    </section>
    <section className="work-panel span-6"><h2>Recent platform activity</h2><p className="panel-note">Activity records share the same API source as module workflows.</p>{loading?<div className="skeleton"/>:activity.isError?<div className="error-state">Activity could not be loaded.</div>:dataRows.length===0?<div className="empty-state">No activity items returned.</div>:filteredRows.length===0?<div className="empty-state">No activity matches the current search or source filter.</div>:<div className="data-list">{filteredRows.slice(0,8).map(row=><article className="data-row" key={row.id}><div><strong>{row.title}</strong><p>{row.detail}</p><p>{timeFormat(row.time)} · {labelize(row.source)}</p></div><span className="tag">{labelize(row.status)}</span></article>)}</div>}</section>
    <section className="work-panel span-12"><h2>Operational records</h2><p className="panel-note">Summary counts above derive from the platform summary API; rows below reflect returned activity. Data is labeled demonstration / simulated at source.</p><div className="dashboard-filters no-print"><label>Search records<input type="search" value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search activity, category, or source" data-testid="input-dashboard-search"/></label><label>Source filter<select value={sourceFilter} onChange={e=>setSourceFilter(e.target.value)} data-testid="select-dashboard-source"><option value="all">All sources</option><option value="demonstration">Demonstration</option><option value="simulated">Simulated</option></select></label></div>{activity.isLoading?<div className="skeleton"/>:activity.isError?<div className="error-state">Activity records unavailable.</div>:dataRows.length===0?<div className="empty-state">No activity records available. Module actions can create records where supported.</div>:filteredRows.length===0?<div className="empty-state">No records match these filters.</div>:<div style={{overflowX:"auto"}}><table className="dashboard-table"><thead><tr><th>Event</th><th>Detail</th><th>Category</th><th>Status</th><th>Source</th><th>Occurred</th></tr></thead><tbody>{filteredRows.map(r=><tr key={r.id}><td>{r.title}</td><td>{r.detail}</td><td>{labelize(r.category)}</td><td>{labelize(r.status)}</td><td>{labelize(r.source)}</td><td>{timeFormat(r.time)}</td></tr>)}</tbody></table></div>}</section>
     <div className="work-panel span-12"><h2>Operational readiness boundary</h2><p className="panel-note">The dashboard summarizes shared demonstration records, not live city operations. A successful provider route response is the only source of live journey distance/time; modeled values stay labeled.</p><div className="workflow"><span className="workflow-step">Google Maps: route distance/time when available</span><span className="workflow-step">Fare and emissions: editable demo assumptions</span><span className="workflow-step">Camera and phone sensors: not connected</span><span className="workflow-step">Signal timing: human-reviewed recommendation</span><span className="workflow-step">Emergency notice: simulated only</span><span className="workflow-step">Heavy-vehicle access: not verified</span><span className="workflow-step">Auto-refresh: opt-in, minimum 5 minutes</span><span className="workflow-step">Print-to-PDF supported</span></div><p className="panel-note">This shared demonstration database is not approved for real driver, incident, fleet, or agency records.</p></div>
  </section></main></div>;
}
