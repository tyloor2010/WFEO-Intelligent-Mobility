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
  "/about": { section: "Project / 01", title: "One mobility system. Many connected decisions.", lede: "WFEO Intelligent Mobility is an engineering demonstration for coordinating road intelligence, safety, access, and lower-impact movement.", intro: "Mobility outcomes are shaped by interactions between streets, people, vehicles, policy, and information. A shared platform makes those interactions easier to inspect.", heading: "Designed for the whole network", body: "This project brings four stakeholder perspectives into one system model. Passengers need legible choices; drivers need safer journeys; authorities need actionable context; fleet operators need routes suited to their vehicles.", points: ["Passengers — compare journey options and accessibility needs.", "Drivers — understand safety events without distracting in-motion interaction.", "Transport authorities — review conditions, incidents, and maintenance reports.", "Fleet operators — compare route suitability, time, and modeled fuel use."], next: ["Platform overview", "/platform"] },
  "/problem": { section: "Engineering case / 01", title: "Transport systems are connected. Their information often is not.", lede: "Separate tools can hide the relationships that matter: a road hazard affects route choice, congestion affects fleet movement, and incidents influence safety decisions.", intro: "Fragmented information can make it harder to compare options and coordinate responses. That is a systems problem—not a shortage of individual dashboards.", heading: "Where fragmentation shows", body: "A journey recommendation that ignores road condition reports may be incomplete. Traffic information without context about incidents can mislead. Maintenance reports without repeat observations can overstate confidence.", points: ["Siloed signals make cross-domain effects difficult to trace.", "Single observations need review before they become operational claims.", "Different users require different views of the same underlying event.", "Live integrations, governance, and local calibration are not configured in this demonstration."], next: ["Proposed solution", "/solution"] },
  "/solution": { section: "Engineering case / 02", title: "A shared data layer makes the connections visible.", lede: "Six focused modules draw from one application data surface, with provenance and assumptions shown alongside every demonstration value.", intro: "The prototype connects journey planning, traffic observations, incidents, driver events, road reports, and fleet route comparisons through common records and navigation.", heading: "Coordination without overclaiming", body: "The platform demonstrates how a shared view can support better-informed decisions. It does not control signals, contact emergency services, access live cameras, or collect phone sensors.", points: ["Traffic observations are explicitly simulated and can be submitted for review.", "Incident and road-condition workflows include status and verification steps.", "Route outputs are calculations from demonstration assumptions, not live routing.", "Map markers appear only when records provide coordinates; sample locations are labeled."], next: ["Explore prototype", "/prototype"] },
  "/platform": { section: "Platform / 01", title: "A connected view across six engineering modules.", lede: "A common operational layer connects passenger journeys, intersection analysis, incident review, driver safety, road condition monitoring, and fleet planning.", intro: "Each module has a distinct job, but shares the same evidence boundary: source, status, location, and limitations remain visible.", heading: "From data to decision support", body: "The platform separates data capture, interpretation, application workflows, and outputs. That separation keeps simulated examples distinct from future integrations.", points: ["Journey planning — compare modeled duration, distance, cost, and emissions.", "Traffic intelligence — record simulated density and signal recommendations.", "Road safety — track event verification, response category, and status.", "Fleet optimization — review route suitability, restrictions, time, and estimated fuel."], next: ["Open operational dashboard", "/dashboard"] },
  "/engineering": { section: "Engineering / 01", title: "Build the evidence chain before optimizing the outcome.", lede: "The methodology makes assumptions inspectable and treats validation, privacy, and operational authority as core engineering requirements.", intro: "The prototype is organized around a disciplined sequence: capture a record, validate its source and location, classify it, expose uncertainty, and present an appropriate decision aid.", heading: "Method and safeguards", body: "Traffic recommendations are illustrative, route calculations are modeled, and sensor-derived events are simulated. A deployment would require local data agreements, calibration, field testing, and safety assurance.", points: ["Computer vision concept: count and classify only where an authorized, validated feed exists.", "Sensor concept: permission-based accelerometer, gyroscope, and GPS collection with a safe simulation fallback.", "Optimization: balance time, fuel estimate, and road suitability, not distance alone.", "Evaluation: define baselines, sampling, uncertainty, and privacy controls before pilots."], next: ["System architecture", "/architecture"] },
  "/architecture": { section: "Engineering / 02", title: "A layered architecture with traceable hand-offs.", lede: "Data sources feed domain processing; the application layer coordinates six modules; outputs remain recommendations until an authorized operator acts.", intro: "The live demonstration uses the existing application API as a shared persistence and calculation surface. Where external transport systems are absent, the interface says so explicitly.", heading: "Data flow and module links", body: "A reported road issue remains a report until verification. Traffic records can inform route discussions, and incidents remain visible to road monitoring workflows. No unsupported external control link is implied.", points: ["Sources: GPS, smartphone sensors, camera inputs, maps, fleet records, user reports.", "Processing: geospatial checks, event classification, traffic analysis, optimization, validation.", "Applications: planner, traffic, incident, driver safety, road condition, fleet.", "Outputs: options, observations, alerts, maintenance priorities, route comparisons, estimates."], next: ["Engineering methodology", "/engineering"] },
  "/sustainability": { section: "Impact / 01", title: "Treat sustainability as a measurable question.", lede: "The platform makes modeled emissions and fuel estimates visible, while keeping them separate from measured real-world outcomes.", intro: "Journey and fleet comparisons can expose trade-offs among time, cost, mode, road suitability, and estimated environmental impact.", heading: "How a future pilot should evaluate impact", body: "A credible assessment needs a defined baseline, consistent trip boundaries, local emission factors, representative samples, and transparent handling of missing values. No emissions reduction is claimed here.", points: ["Journey estimates depend on the model returned by the demonstration API.", "Fleet fuel estimates depend on vehicle fuel rate and route distance inputs.", "A pilot should report uncertainty and compare like-for-like trips.", "Accessibility, safety, and reliability must remain part of the objective."], next: ["Explore journey planner", "/prototype/journey-planner"] },
  "/technology": { section: "Engineering / 03", title: "Composable technologies, explicit boundaries.", lede: "The interface is built to connect typed API records, accessible web workflows, geospatial context, and domain-specific analysis.", intro: "The present frontend uses React, TypeScript, Wouter, TanStack Query generated API hooks, Leaflet with OpenStreetMap tiles, and Recharts for data-derived trends.", heading: "Implemented and proposed", body: "The stack supports a functional demonstration and common record workflows. Camera inference, live transit schedules, sensor collection, and authority integrations require separate configuration and authorization.", points: ["React + TypeScript for interface and type-aware interactions.", "Generated API client hooks for supported application operations.", "Leaflet + OpenStreetMap for interactive sample-coordinate context.", "Recharts for trends from API-returned values; no independent fabricated datasets."], next: ["View the prototype", "/prototype"] },
  "/future": { section: "Roadmap / 01", title: "Scale by adding evidence sources—not hidden assumptions.", lede: "A modular architecture can expand to additional cities, modes, cameras, fleet operators, and authority systems without coupling every workflow to one provider.", intro: "Expansion should follow operational readiness: agreements, data quality, privacy impact, safety review, and local validation precede automation.", heading: "A responsible path forward", body: "The next phase is to establish a bounded pilot and acceptance criteria for each integration. Human review remains necessary for safety and infrastructure decisions.", points: ["Add city adapters and calibrated map layers.", "Connect transport schedules and accessibility attributes where licensed.", "Evaluate authorized camera and emergency workflows with clear governance.", "Measure outcomes with a pre-registered pilot design and publish limitations."], next: ["Project information", "/contact"] },
  "/contact": { section: "Project / Information", title: "WFEO Intelligent Mobility Platform", lede: "Competition demonstration · Engineering concept · Operational data is not connected unless a source is explicitly identified.", intro: "This project presents a functional demonstration of shared mobility workflows. Records marked demonstration or simulated are for evaluation and must not be used as live operational guidance.", heading: "Project information", body: "The implementation supports the available platform API for records, modeled calculations, and status updates. OpenStreetMap tiles provide the map base; locations entered or returned by the API are labeled as sample data.", points: ["Live camera access: unsupported in this demonstration.", "Real emergency dispatch or signal control: not connected.", "Smartphone sensor collection: simulated only.", "External contact or authority integrations: future work."], next: ["Read engineering methodology", "/engineering"] },
};

const engineeringReference = [
  ["Problem statement", "Mobility information is often split across journeys, traffic, road safety, infrastructure, and fleet operations. The prototype tests a shared data surface for those related decisions."],
  ["Project objectives", "Connect passenger, driver, transport-authority, and fleet perspectives while keeping sustainability, safety, accessibility, and scalability visible."],
  ["Proposed solution", "Six focused workflows create or review records through one typed API and PostgreSQL schema. Unsupported operational integrations remain clearly marked as future work."],
  ["System architecture", "Web interface → generated API client → Express API → validated domain records → PostgreSQL. OpenStreetMap tiles are a separate external map base."],
  ["Data flow", "A submitted observation is validated, stored with source and status, then reused by relevant module views and the operational activity feed."],
  ["Technology stack", "React, TypeScript, Wouter, TanStack Query, generated Orval hooks and Zod schemas, Express 5, Drizzle ORM, PostgreSQL, Leaflet, OpenStreetMap, and Recharts."],
  ["Module descriptions", "Journey plans compare modeled modes; traffic records show density and advisory signal timing; incident and road reports have review states; driver events can be attached to simulated sessions; fleet routes use vehicle profiles."],
  ["Algorithms and optimization logic", "Journey values use disclosed scenario speeds, fares, and emissions factors. Fleet scoring balances estimated minutes, modeled fuel use, and vehicle suitability; it is not a production optimizer."],
  ["Computer-vision methodology", "The interface demonstrates density and class-summary concepts through sample records. There is no camera stream, trained model, image inference, or live vehicle detection in this build."],
  ["Sensor-processing methodology", "Driver events are submitted manually as simulated inputs. Accelerometer, gyroscope, GPS, and background collection are not enabled."],
  ["Route optimization methodology", "Route alternatives are scenario calculations from user-entered vehicle profiles. Map overlays are straight-line illustrations; no road-graph routing or delivery dispatch is performed."],
  ["Sustainability assessment", "Displayed CO₂e and fuel values are estimates derived from scenario factors. A pilot needs a baseline, local factors, matched trips, uncertainty bounds, and independent review."],
  ["Safety considerations", "Incidents remain unverified until a human review step. No emergency service is contacted and no traffic signal is controlled. Users are warned not to interact while driving."],
  ["Privacy and security", "The demo does not collect device sensors or require user accounts. A deployment needs access control, data minimization, retention rules, consent, audit trails, and threat review."],
  ["Limitations", "No live maps beyond OSM basemap tiles, transit schedules, geocoder, routing provider, camera feed, sensor telemetry, emergency dispatch, or authority restriction feed is connected."],
  ["Scalability strategy", "Domain tables, generated API contracts, and focused route modules provide extension points for more cities, modes, cameras, sensors, operators, and analytics."],
  ["Future development", "Pilot integrations should begin only after local data agreements, privacy and safety reviews, model calibration, service-level planning, and acceptance criteria are approved."],
];

function ArchitectureDiagram() {
  const layers = [
    { id: "sources", title: "Data sources", nodes: ["GPS / location", "Phone sensors", "Traffic camera", "Transit feeds", "Fleet profiles", "Road reports"], detail: "Future feeds need authorization, provenance, validation, and a documented refresh policy. Only user-entered and demonstration records are connected here." },
    { id: "processing", title: "Processing", nodes: ["Geospatial checks", "Event classification", "Traffic analysis", "Route scoring", "Data validation"], detail: "The active demo validates inputs and runs deterministic scenario calculations. Production computer vision, sensor analysis, and routing need calibrated services." },
    { id: "applications", title: "Applications", nodes: ["Journey planner", "Traffic intelligence", "Incident review", "Driver safety", "Road conditions", "Fleet planning"], detail: "These six workflows use a shared API and persisted records. Traffic density feeds the route-time scenario; other map records remain contextual unless spatial matching is verified." },
    { id: "outputs", title: "Decision support", nodes: ["Route alternatives", "Signal advice", "Safety alerts", "Maintenance priority", "Fleet comparisons"], detail: "Outputs are estimates and recommendations for human review. They do not trigger physical controls, emergency calls, or dispatch." },
  ];
  const [selected, setSelected] = useState("applications");
  const current = layers.find((layer) => layer.id === selected) ?? layers[0]!;
  return <section className="architecture-section" aria-labelledby="architecture-diagram-title">
    <div className="page-kicker">Interactive system map</div><h2 id="architecture-diagram-title" className="architecture-title">How the shared platform connects</h2>
    <div className="architecture-flow">{layers.map((layer) => <section key={layer.id} aria-label={layer.title}><h3>{layer.title}</h3>{layer.nodes.map((node) => <button type="button" className={`architecture-node${selected===layer.id?" is-selected":""}`} key={node} onClick={() => setSelected(layer.id)} aria-pressed={selected===layer.id} data-testid={`button-architecture-${layer.id}`}>{node}</button>)}</section>)}</div>
    <div className="architecture-detail" role="status" aria-live="polite"><strong>{current.title}</strong><p>{current.detail}</p><p>Shared paths: traffic context → journey and fleet estimates · road reports → map and maintenance review · incidents → road-safety and geographic views.</p></div>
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
    ["01", "Sustainable journey planner", "Compare modeled multimodal options with duration, cost, and estimated emissions.", "/prototype/journey-planner"],
    ["02", "Traffic intelligence", "Record sample intersection observations and inspect a signal recommendation.", "/prototype/traffic"],
    ["03", "Road safety & incidents", "Review simulated events, verification, response categories, and status.", "/prototype/incidents"],
    ["04", "Driver safety", "Explore a sensor-inspired event workflow in clearly labeled simulation mode.", "/prototype/driver-safety"],
    ["05", "Road condition monitoring", "Submit and track road reports without treating a single observation as confirmation.", "/prototype/road-conditions"],
    ["06", "Fleet optimization", "Compare modeled route options against vehicle profile and road suitability.", "/prototype/fleet"],
  ];
  return <div className="public-page"><PublicNav/><main className="page-main">
    <div className="page-kicker">{page.section}</div><h1 className="page-title">{page.title}</h1><p className="page-lede">{page.lede}</p>
    <div className="page-columns"><div>
      <section className="copy-block"><h2>{page.heading}</h2><p>{page.intro}</p><p>{page.body}</p></section>
      <section className="copy-block"><h2>Who shares the system</h2><ul>{page.points.map(p => <li key={p}>{p}</li>)}</ul></section>
      <Link className="page-cta" href={page.next[1]}>{page.next[0]} <ArrowRight size={15}/></Link>
    </div><aside>
      <div className="page-kicker">System boundary</div><div className="copy-block"><h2>Evidence before automation.</h2><p>Every record shows whether it is a demonstration, simulated, or user-submitted. Recommendations do not constitute live control or emergency response.</p></div>
      <div className="copy-block"><h2>Shared operational surface</h2><p>Cross-module navigation exposes the same supported application records, so users can explore connections without implying unsupported integrations.</p><Link className="page-cta" href="/dashboard">Open operations <ArrowRight size={15}/></Link></div>
    </aside></div>
     {path === "/architecture" && <ArchitectureDiagram/>}
     {path === "/engineering" && <section className="engineering-reference"><div className="page-kicker">Engineering reference / implemented boundaries</div><h2 className="architecture-title">Methodology, assumptions, and next steps</h2>{engineeringReference.map(([title,detail],index)=><details className="engineering-doc-item" key={title}><summary><span>{String(index+1).padStart(2,"0")}</span>{title}<ChevronDown size={15}/></summary><p>{detail}</p></details>)}</section>}
    {(path === "/platform" || path === "/solution" || path === "/prototype" || path === "/engineering") && <div className="editorial-list">{modules.map(([n,title,desc,href])=><div className="editorial-row" key={href}><b>{n}</b><h3>{title}</h3><p>{desc}<br/><Link href={href}>Open module ↗</Link></p></div>)}</div>}
  </main><footer className="page-foot"><Link href="/">WFEO / Intelligent Mobility</Link><span>Engineering a connected perspective · Demonstration system</span></footer></div>;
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
  const [journeyForm, setJourneyForm] = useState({ origin: "", destination: "", preference: "balanced", accessibilityRequired: false, originLatitude: defaultCoordinate.latitude, originLongitude: defaultCoordinate.longitude, destinationLatitude: "30.0575", destinationLongitude: "31.2136" });
  const [fleetForm, setFleetForm] = useState({ vehicleId: "", origin: "", destination: "", originLatitude: defaultCoordinate.latitude, originLongitude: defaultCoordinate.longitude, destinationLatitude: "30.0575", destinationLongitude: "31.2136" });
  const invalidate = (...keys: readonly (readonly unknown[])[]) => keys.forEach(queryKey => { void queryClient.invalidateQueries({ queryKey }); });
  const done = (message: string, keys: readonly (readonly unknown[])[]) => {
    setNotice(message);
    invalidate(...keys, getGetPlatformSummaryQueryKey(), getListPlatformActivityQueryKey(), getListNotificationsQueryKey());
  };
  const selectJourneyRoute = (selectedRouteId: string) => {
    if (!canWrite || !journey || journey.selectedRouteId === selectedRouteId) return;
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
    updateFleetOperation.mutate({ id: fleetResult.id, data: { selectedRouteId } }, {
      onSuccess: (updated) => {
        setFleetResult(updated);
        done("Fleet route selection saved.", [getListFleetOperationsQueryKey()]);
      },
      onError: () => setNotice("Fleet route selection could not be saved."),
    });
  };
  const tabs = groups[2].links;
  const activeName = tabs.find(([,href]) => href === location)?.[0] ?? "Interactive prototype";
  const activeSession = (sessionsQ.data ?? []).find((session: DriverSession) => session.status === "active");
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
    journey:"Compare journey options returned by the demonstration planner. No live transit schedules, fares, or route availability are connected.",
    traffic:"Inspect demonstration traffic snapshots or submit a simulated observation. Signal timing is a recommendation only, not signal control.",
    incidents:"Review demonstration incidents and submit simulated events. No emergency calls are placed and response categories are advisory.",
    "driver-safety":"Explore a sensor-inspired safety workflow. Sensor collection is not enabled; all events entered here are simulated.",
    "road-conditions":"Review road reports and verification workflow. A single report is not proof of infrastructure damage.",
    fleet:"Compare route options returned for a vehicle profile. Distances, times, and fuel are modeled—not live dispatch routing.",
  };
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
      <div className="work-panel span-5"><h2>Plan a journey</h2><p className="panel-note">The API returns demonstration alternatives with explicit assumptions.</p>
         <form className="work-form" onSubmit={e=>{e.preventDefault();plan.mutate({data:{origin:journeyForm.origin,destination:journeyForm.destination,preference:journeyForm.preference as "balanced"|"fastest"|"lowest-cost"|"lowest-carbon",accessibilityRequired:journeyForm.accessibilityRequired,modes:["walk","transit","car","bicycle"]}},{onSuccess:r=>{setJourney(r);setJourneyMapPreviewCurrent(true);done("Journey alternatives calculated from demonstration assumptions.",[getListJourneysQueryKey()]);},onError:()=>setNotice("Journey planning failed. Check the API service and try again.")})}}>
        <div className="field"><label htmlFor="journey-origin">Origin</label><input id="journey-origin" required minLength={2} value={journeyForm.origin} onChange={e=>setJourneyForm({...journeyForm,origin:e.target.value})} placeholder="Enter an origin" data-testid="input-journey-origin"/></div>
        <div className="field"><label htmlFor="journey-destination">Destination</label><input id="journey-destination" required minLength={2} value={journeyForm.destination} onChange={e=>setJourneyForm({...journeyForm,destination:e.target.value})} placeholder="Enter a destination" data-testid="input-journey-destination"/></div>
        <div className="field"><label htmlFor="journey-preference">Preference</label><select id="journey-preference" value={journeyForm.preference} onChange={e=>setJourneyForm({...journeyForm,preference:e.target.value})} data-testid="select-journey-preference"><option value="balanced">Balanced</option><option value="fastest">Fastest</option><option value="lowest-cost">Lowest estimated cost</option><option value="lowest-carbon">Lowest estimated carbon</option></select></div>
        <label className="field"><span>Accessibility</span><span><input type="checkbox" checked={journeyForm.accessibilityRequired} onChange={e=>setJourneyForm({...journeyForm,accessibilityRequired:e.target.checked})}/> Prefer accessible options where supported</span></label>
        <details className="field full coordinate-details"><summary>Map preview coordinates · sample defaults</summary><p className="panel-note">Replace these with the coordinates for the places you entered. No geocoder or road-routing provider is connected.</p><div className="coordinate-grid">
          <div className="field"><label htmlFor="journey-origin-lat">Origin latitude</label><input id="journey-origin-lat" type="number" step="any" min="-90" max="90" value={journeyForm.originLatitude} onChange={e=>setJourneyForm({...journeyForm,originLatitude:e.target.value})}/></div>
          <div className="field"><label htmlFor="journey-origin-lng">Origin longitude</label><input id="journey-origin-lng" type="number" step="any" min="-180" max="180" value={journeyForm.originLongitude} onChange={e=>setJourneyForm({...journeyForm,originLongitude:e.target.value})}/></div>
          <div className="field"><label htmlFor="journey-destination-lat">Destination latitude</label><input id="journey-destination-lat" type="number" step="any" min="-90" max="90" value={journeyForm.destinationLatitude} onChange={e=>setJourneyForm({...journeyForm,destinationLatitude:e.target.value})}/></div>
          <div className="field"><label htmlFor="journey-destination-lng">Destination longitude</label><input id="journey-destination-lng" type="number" step="any" min="-180" max="180" value={journeyForm.destinationLongitude} onChange={e=>setJourneyForm({...journeyForm,destinationLongitude:e.target.value})}/></div>
        </div></details>
        <div className="field full"><button className="work-button" disabled={!canWrite||plan.isPending} data-testid="button-plan-journey">{plan.isPending?"Calculating…":"Compare journey options"} <ArrowRight size={14}/></button></div>
        </form>
      </div>
       <div className="work-panel span-7" id="journey-comparison"><h2>Journey comparison</h2><p className="panel-note">Duration, cost units, distance, and emissions are demonstration estimates; cost units are not local fares or currency.</p>
           {plan.isPending ? <div className="skeleton" /> : journey ? <>
             <div className="demo-flag">{journey.origin} → {journey.destination} · simulated</div>
             <div style={{ marginTop: 14 }}>
               {journey.options.map((option) => {
                 const selected = journey.selectedRouteId === option.id;
                 return <article className="option-card" key={option.id}>
                   <header className="option-card-heading">
                     <h3>{option.label || labelize(option.mode)}</h3>
                     {selected
                       ? <span className="tag good">Selected route</span>
                       : <button type="button" className="work-button secondary" disabled={!canWrite||updateJourney.isPending} onClick={() => selectJourneyRoute(option.id)} aria-label={`Select ${option.label || labelize(option.mode)} journey route`} data-testid={`button-select-journey-route-${option.id}`}>Select route</button>}
                   </header>
                   <div className="option-stats"><span><b>{option.durationMinutes}</b> min</span><span><b>{option.distanceKm}</b> km</span><span><b>{option.costEstimate}</b> cost units</span><span><b>{option.emissionsKg}</b> kg CO₂e est.</span><span>{option.transfers} transfers</span></div>
                   <p className="panel-note">{option.explanation}</p>
                 </article>;
               })}
             </div>
             {journeyMapPreviewCurrent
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
        <div className="field"><label htmlFor="traffic-lat">Latitude · sample</label><input id="traffic-lat" type="number" step="any" min="-90" max="90" value={trafficForm.latitude} onChange={e=>setTrafficForm({...trafficForm,latitude:e.target.value})}/></div>
        <div className="field"><label htmlFor="traffic-lng">Longitude · sample</label><input id="traffic-lng" type="number" step="any" min="-180" max="180" value={trafficForm.longitude} onChange={e=>setTrafficForm({...trafficForm,longitude:e.target.value})}/></div>
        <div className="field full"><button className="work-button" disabled={!canWrite||simulateTraffic.isPending} data-testid="button-simulate-traffic">{simulateTraffic.isPending?"Submitting…":"Add simulated observation"}</button></div></form>
      </div>
      <div className="work-panel span-8"><h2>Intersection snapshot</h2><p className="panel-note">{trafficQ.data?.label ?? "Waiting for the demonstration snapshot"} · no camera feed or live signal control connected.</p>
        {trafficQ.isLoading?<div className="skeleton"/>:trafficQ.isError?<div className="error-state" role="alert">Traffic snapshot unavailable. Refresh or check the API service.</div>:trafficQ.data?<><div className="metric-row"><div className="metric"><div className="metric-label">Congestion band</div><div className="metric-value">{labelize(trafficQ.data.congestionLevel)}</div><div className="metric-foot">Demonstration classification</div></div><div className="metric"><div className="metric-label">Average speed</div><div className="metric-value">{trafficQ.data.averageSpeedKph}</div><div className="metric-foot">km/h · demonstration value</div></div></div><div className="data-row"><strong>Vehicle counts</strong><p>{Object.entries(trafficQ.data.vehicleCounts).map(([k,v])=>`${labelize(k)} ${v}`).join(" · ")}</p></div></>:<div className="empty-state">No traffic snapshot returned.</div>}
      </div>
       <div className="work-panel span-7"><h2>Observation history</h2>
         <div className="dashboard-filters">
           <label>Search traffic events<input type="search" value={trafficSearch} onChange={e=>setTrafficSearch(e.target.value)} placeholder="Intersection or recommendation" data-testid="input-traffic-search"/></label>
           <label>Density filter<select value={trafficDensity} onChange={e=>setTrafficDensity(e.target.value)} data-testid="select-traffic-density-filter"><option value="all">All densities</option><option value="low">Low</option><option value="moderate">Moderate</option><option value="high">High</option><option value="severe">Severe</option></select></label>
         </div>
         {renderRows(trafficQ.isLoading||trafficQ.isFetching,!!trafficQ.isError,filteredTrafficObservations.map((o:TrafficObservation)=>({id:o.id,title:o.intersection,detail:`${o.density} · ${o.vehiclesPerMinute} vehicles/min · suggested green ${o.suggestedGreenSeconds}s · ${o.recommendation}`,source:o.source,time:o.createdAt})), trafficQ.data?.observations.length ? "No traffic events match the current filters." : "No traffic observations in the returned snapshot.")}</div>
      <div className="work-panel span-5"><h2>Vehicle classification</h2><p className="panel-note">Counts below are API-provided demonstration values, not computer-vision detections.</p>{trafficQ.data ? <div className="data-list">{Object.entries(trafficQ.data.vehicleCounts).map(([type,count])=><div className="data-row" key={type}><strong>{labelize(type)}</strong><span className="tag">{count} sample</span></div>)}</div>:<div className="empty-state">Classification counts are not available.</div>}</div>
       <div className="work-panel span-12"><h2>Intersection map</h2><p className="panel-note">Selectable observation points follow the traffic filters above.</p>{trafficQ.isLoading?<div className="skeleton"/>:trafficQ.isError?<div className="error-state">Traffic locations unavailable.</div>:filteredTrafficObservations.length?<OperationsMap points={filteredTrafficObservations.map(o=>({lat:o.latitude,lng:o.longitude,title:o.intersection,detail:`${o.density} · ${o.vehiclesPerMinute} vehicles/min`,category:"traffic"}))}/>:<div className="empty-state">{trafficQ.data?.observations.length ? "No locations match the current filters." : "No geolocated traffic observations returned."}</div>}</div>
    </section>}
    {currentModule === "incidents" && <section className="work-grid">
      <div className="work-panel span-5"><h2>Log a simulated event</h2><p className="panel-note">This creates a record only. No dispatcher or emergency service is contacted.</p><form className="work-form" onSubmit={e=>{e.preventDefault();createIncident.mutate({data:{...incidentForm,latitude:Number(incidentForm.latitude),longitude:Number(incidentForm.longitude),eventType:incidentForm.eventType as "collision-risk"|"wrong-way"|"stopped-vehicle"|"road-hazard"|"traffic-disturbance",severity:incidentForm.severity as "low"|"moderate"|"high"|"critical",responseCategory:incidentForm.responseCategory as "traffic-authority"|"ambulance"|"fire-service"|"road-maintenance"}},{onSuccess:()=>done("Simulated incident record created; verification is still required.",[getListIncidentsQueryKey(),getListPlatformActivityQueryKey()]),onError:()=>setNotice("Incident record could not be created.")})}}>
        <div className="field"><label htmlFor="incident-type">Event type</label><select id="incident-type" value={incidentForm.eventType} onChange={e=>setIncidentForm({...incidentForm,eventType:e.target.value})}>{["collision-risk","wrong-way","stopped-vehicle","road-hazard","traffic-disturbance"].map(x=><option key={x} value={x}>{labelize(x)}</option>)}</select></div>
        <div className="field"><label htmlFor="incident-severity">Severity estimate</label><select id="incident-severity" value={incidentForm.severity} onChange={e=>setIncidentForm({...incidentForm,severity:e.target.value})}>{["low","moderate","high","critical"].map(x=><option key={x}>{x}</option>)}</select></div>
        <div className="field full"><label htmlFor="incident-location">Location description</label><input id="incident-location" minLength={2} required value={incidentForm.location} onChange={e=>setIncidentForm({...incidentForm,location:e.target.value})}/></div>
         <div className="field"><label htmlFor="incident-lat">Latitude · sample</label><input id="incident-lat" type="number" step="any" min="-90" max="90" value={incidentForm.latitude} onChange={e=>setIncidentForm({...incidentForm,latitude:e.target.value})}/></div>
         <div className="field"><label htmlFor="incident-lng">Longitude · sample</label><input id="incident-lng" type="number" step="any" min="-180" max="180" value={incidentForm.longitude} onChange={e=>setIncidentForm({...incidentForm,longitude:e.target.value})}/></div>
        <div className="field"><label htmlFor="incident-response">Suggested response</label><select id="incident-response" value={incidentForm.responseCategory} onChange={e=>setIncidentForm({...incidentForm,responseCategory:e.target.value})}>{["traffic-authority","ambulance","fire-service","road-maintenance"].map(x=><option key={x} value={x}>{labelize(x)}</option>)}</select></div>
        <div className="field full"><label htmlFor="incident-description">Description (min. 3 characters)</label><textarea id="incident-description" required minLength={3} value={incidentForm.description} onChange={e=>setIncidentForm({...incidentForm,description:e.target.value})}/></div>
        <div className="field full"><button className="work-button" disabled={!canWrite||createIncident.isPending} data-testid="button-create-incident">Create simulated incident</button></div></form></div>
       <div className="work-panel span-7"><h2>Incident register</h2><p className="panel-note">Workflow: new → under review → verified → response recommended → resolved.</p>{renderRows(incidentQ.isLoading||incidentQ.isFetching,!!incidentQ.isError,(incidentQ.data??[]).map((i:Incident)=>({id:i.id,title:labelize(i.eventType),detail:`${i.location} · ${i.severity} · ${i.recommendedResponse}`,status:i.status,source:i.source,time:i.detectedAt,action:i.status==="resolved"?<span className="tag good">Complete</span>:canWrite?<button type="button" className="work-button secondary" disabled={updateIncident.isPending} aria-label={`Advance review for ${i.location}`} onClick={()=>updateIncident.mutate({id:i.id,data:{status:i.status==="new"?"under-review":i.status==="under-review"?"verified":i.status==="verified"?"response-recommended":"resolved",verificationStatus:i.verificationStatus==="unverified"?"under-review":"verified"}},{onSuccess:()=>done("Incident workflow status updated.",[getListIncidentsQueryKey()]),onError:()=>setNotice("Incident status update failed.")})} data-testid={`button-review-incident-${i.id}`}>Advance</button>:null})), "No incident records have been returned.")}</div>
      <div className="work-panel span-12"><h2>Incident geography</h2><p className="panel-note">Markers are sample locations from incident records and are not verified in the physical world.</p>{incidentQ.isLoading?<div className="skeleton"/>:incidentQ.isError?<div className="error-state">Incident locations unavailable.</div>:incidentQ.data?.length?<OperationsMap points={incidentQ.data.map(i=>({lat:i.latitude,lng:i.longitude,title:labelize(i.eventType),detail:`${i.location} · ${i.severity} · ${i.status}`,category:"incident"}))}/>:<div className="empty-state">No incident coordinates returned.</div>}</div>
      <div className="work-panel span-12"><h2>Response workflow</h2><div className="workflow">{["Record created","Location identified","Classification reviewed","Severity assessed","Appropriate response category","Operator review"].map(s=><span className="workflow-step" key={s}>{s}</span>)}</div><p className="panel-note">No automated dispatch. Ambulance and fire-service categories are demonstration recommendations only.</p></div>
    </section>}
    {currentModule === "driver-safety" && <section className="work-grid">
       <div className="work-panel span-5"><h2>Simulate a driving event</h2><p className="panel-note">No GPS, accelerometer, or gyroscope is being read. For safety, do not interact while driving.</p><form className="work-form" onSubmit={e=>{e.preventDefault();createDriver.mutate({data:{eventType:driverForm.eventType as "sudden-braking"|"harsh-acceleration"|"overspeed"|"abnormal-motion",severity:driverForm.severity as "low"|"moderate"|"high",location:driverForm.location,speedKph:driverForm.speedKph===""?null:Number(driverForm.speedKph),sessionId:activeSession?.id??null}},{onSuccess:()=>done("Simulated driver-safety event recorded.",[getListDriverEventsQueryKey(),getListDriverSessionsQueryKey(),getListPlatformActivityQueryKey(),getListNotificationsQueryKey()]),onError:()=>setNotice("Driver event could not be recorded.")})}}>
        <div className="field"><label htmlFor="driver-event">Event type</label><select id="driver-event" value={driverForm.eventType} onChange={e=>setDriverForm({...driverForm,eventType:e.target.value})}>{["sudden-braking","harsh-acceleration","overspeed","abnormal-motion"].map(x=><option key={x} value={x}>{labelize(x)}</option>)}</select></div>
        <div className="field"><label htmlFor="driver-severity">Severity estimate</label><select id="driver-severity" value={driverForm.severity} onChange={e=>setDriverForm({...driverForm,severity:e.target.value})}>{["low","moderate","high"].map(x=><option key={x}>{x}</option>)}</select></div>
        <div className="field full"><label htmlFor="driver-location">Location description</label><input id="driver-location" required minLength={2} value={driverForm.location} onChange={e=>setDriverForm({...driverForm,location:e.target.value})} placeholder="Sample location"/></div>
        <div className="field full"><label htmlFor="driver-speed">Optional speed · km/h</label><input id="driver-speed" type="number" min="0" max="250" value={driverForm.speedKph} onChange={e=>setDriverForm({...driverForm,speedKph:e.target.value})}/></div>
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
      <div className="work-panel span-8" id="fleet-route-results"><h2>Fleet route comparison</h2><p className="panel-note">Optimization response includes simulated route metrics and a recommendation explanation.</p><form className="work-form" onSubmit={e=>{e.preventDefault();if(!fleetForm.vehicleId){setNotice("Select a vehicle before optimizing.");return;}optimize.mutate({data:{vehicleId:Number(fleetForm.vehicleId),origin:fleetForm.origin,destination:fleetForm.destination}},{onSuccess:r=>{setFleetResult(r);setFleetMapPreviewCurrent(true);done("Route alternatives calculated using demonstration assumptions.",[getListPlatformActivityQueryKey(),getListFleetOperationsQueryKey()]);},onError:()=>setNotice("Route optimization failed.")})}}>
        <div className="field full"><label htmlFor="fleet-vehicle">Vehicle</label><select required id="fleet-vehicle" value={fleetForm.vehicleId} onChange={e=>setFleetForm({...fleetForm,vehicleId:e.target.value})}><option value="">Choose an available vehicle</option>{(vehiclesQ.data??[]).map((v:Vehicle)=><option key={v.id} value={v.id}>{v.name} · {labelize(v.vehicleType)} · {v.cargoWeightKg} kg cargo</option>)}</select></div>
        <div className="field"><label htmlFor="fleet-origin">Origin</label><input required minLength={2} id="fleet-origin" value={fleetForm.origin} onChange={e=>setFleetForm({...fleetForm,origin:e.target.value})}/></div>
        <div className="field"><label htmlFor="fleet-destination">Destination</label><input required minLength={2} id="fleet-destination" value={fleetForm.destination} onChange={e=>setFleetForm({...fleetForm,destination:e.target.value})}/></div>
         <details className="field full coordinate-details"><summary>Map preview coordinates · sample defaults</summary><p className="panel-note">Replace these with the coordinates for the delivery points. No geocoder or road-routing provider is connected.</p><div className="coordinate-grid">
           <div className="field"><label htmlFor="fleet-origin-lat">Origin latitude</label><input id="fleet-origin-lat" type="number" step="any" min="-90" max="90" value={fleetForm.originLatitude} onChange={e=>setFleetForm({...fleetForm,originLatitude:e.target.value})}/></div>
           <div className="field"><label htmlFor="fleet-origin-lng">Origin longitude</label><input id="fleet-origin-lng" type="number" step="any" min="-180" max="180" value={fleetForm.originLongitude} onChange={e=>setFleetForm({...fleetForm,originLongitude:e.target.value})}/></div>
           <div className="field"><label htmlFor="fleet-destination-lat">Destination latitude</label><input id="fleet-destination-lat" type="number" step="any" min="-90" max="90" value={fleetForm.destinationLatitude} onChange={e=>setFleetForm({...fleetForm,destinationLatitude:e.target.value})}/></div>
           <div className="field"><label htmlFor="fleet-destination-lng">Destination longitude</label><input id="fleet-destination-lng" type="number" step="any" min="-180" max="180" value={fleetForm.destinationLongitude} onChange={e=>setFleetForm({...fleetForm,destinationLongitude:e.target.value})}/></div>
         </div></details>
        <div className="field full"><button className="work-button" disabled={!canWrite||optimize.isPending||vehiclesQ.isLoading} data-testid="button-optimize-fleet">{optimize.isPending?"Comparing routes…":"Compare route options"} <ArrowRight size={14}/></button></div></form>
        {vehiclesQ.data?.length===0&&!vehiclesQ.isLoading&&<p className="panel-note">Add a vehicle profile to enable route comparison.</p>}
            {fleetResult&&<><div className="demo-flag" style={{marginTop:16}}>Recommended: {fleetResult.recommendedReason}</div><div style={{marginTop:13}}>{fleetResult.options.map(route=>{const selected=route.id===fleetResult.selectedRouteId;return <article className="option-card" key={route.id}><header className="option-card-heading"><h3>{route.label}</h3><div className="option-card-tags">{selected&&<span className="tag good">Selected route</span>}{route.id===fleetResult.recommendedRouteId&&<span className="tag">Recommended</span>}</div>{!selected&&canWrite&&<button type="button" className="work-button secondary" disabled={updateFleetOperation.isPending} onClick={()=>selectFleetRoute(route.id)} aria-label={`Select ${route.label} fleet route`} data-testid={`button-select-fleet-route-${route.id}`}>Select route</button>}</header><div className="option-stats"><span>{route.distanceKm} km</span><span>{route.durationMinutes} min</span><span>{route.estimatedFuelLiters} L est.</span><span>{labelize(route.roadSuitability)}</span><span>Combined score {route.score}</span></div><p className="panel-note">{route.explanation}</p><p className="panel-note">Restrictions: {route.restrictions.length?route.restrictions.join(", "):"No verified restriction data is connected."}</p></article>})}</div>{fleetMapPreviewCurrent?<RoutePreviewMap from={{latitude:Number(fleetForm.originLatitude),longitude:Number(fleetForm.originLongitude)}} to={{latitude:Number(fleetForm.destinationLatitude),longitude:Number(fleetForm.destinationLongitude)}} routes={fleetResult.options.map((route,index)=>({label:route.label,color:route.id===fleetResult.selectedRouteId?"#24251f":["#8a7058","#71836f","#776b7e"][index%3]!}))}/>:<p className="map-caption">Map preview omitted for this saved scenario because its editable sample coordinates were not stored.</p>}<p className="map-caption">Assumptions: {fleetResult.assumptions}</p></>}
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
  const client=useQueryClient();
  const [dark,setDark]=useState(false),[auto,setAuto]=useState(false),[interval,setIntervalMs]=useState(300000),[menu,setMenu]=useState(false),[search,setSearch]=useState(""),[sourceFilter,setSourceFilter]=useState("all");
  const dropdownRef=useRef<HTMLDivElement>(null);
  const loading=[summary,traffic,activity,incidents,roads,drivers,vehicles,journeys,fleetOperations].some(q=>q.isLoading||q.isFetching);
  const failed=[summary,traffic,activity,incidents,roads,drivers,vehicles,journeys,fleetOperations].some(q=>q.isError);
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
  const domainRows=[{label:"Incidents",value:incidents.data?.length??0},{label:"Road reports",value:roads.data?.length??0},{label:"Driver events",value:drivers.data?.length??0},{label:"Vehicles",value:vehicles.data?.length??0},{label:"Fleet scenarios",value:fleetOperations.data?.length??0}];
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
    <DashboardChart title="Records by domain" rows={domainRows} filename="records-by-domain.csv" empty="No domain records returned." dark={dark} kind="bar" loading={[incidents,roads,drivers,vehicles].some(q=>q.isLoading||q.isFetching)} error={[incidents,roads,drivers,vehicles].some(q=>q.isError)}/>
    <section className="work-panel span-6"><h2>Geographic overview</h2><p className="panel-note">Selectable map points from shared traffic, incident, and road-report API records.</p>
      {[traffic,incidents,roads].some(q=>q.isLoading)?<div className="skeleton"/>:[traffic,incidents,roads].some(q=>q.isError)?<div className="error-state">One or more map layers unavailable; refresh to retry.</div>:<OperationsMap points={[...(incidents.data??[]).map(i=>({lat:i.latitude,lng:i.longitude,title:labelize(i.eventType),detail:`${i.severity} · ${i.status}`,category:"incident" as const})),...(roads.data??[]).map(r=>({lat:r.latitude,lng:r.longitude,title:labelize(r.issueType),detail:`${r.maintenanceStatus} · ${r.location}`,category:"road" as const})),...(traffic.data?.observations??[]).map(o=>({lat:o.latitude,lng:o.longitude,title:o.intersection,detail:`${o.density} · ${o.vehiclesPerMinute} vehicles/min`,category:"traffic" as const}))]}/>}
    </section>
    <section className="work-panel span-6"><h2>Recent platform activity</h2><p className="panel-note">Activity records share the same API source as module workflows.</p>{loading?<div className="skeleton"/>:activity.isError?<div className="error-state">Activity could not be loaded.</div>:dataRows.length===0?<div className="empty-state">No activity items returned.</div>:filteredRows.length===0?<div className="empty-state">No activity matches the current search or source filter.</div>:<div className="data-list">{filteredRows.slice(0,8).map(row=><article className="data-row" key={row.id}><div><strong>{row.title}</strong><p>{row.detail}</p><p>{timeFormat(row.time)} · {labelize(row.source)}</p></div><span className="tag">{labelize(row.status)}</span></article>)}</div>}</section>
    <section className="work-panel span-12"><h2>Operational records</h2><p className="panel-note">Summary counts above derive from the platform summary API; rows below reflect returned activity. Data is labeled demonstration / simulated at source.</p><div className="dashboard-filters no-print"><label>Search records<input type="search" value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search activity, category, or source" data-testid="input-dashboard-search"/></label><label>Source filter<select value={sourceFilter} onChange={e=>setSourceFilter(e.target.value)} data-testid="select-dashboard-source"><option value="all">All sources</option><option value="demonstration">Demonstration</option><option value="simulated">Simulated</option></select></label></div>{activity.isLoading?<div className="skeleton"/>:activity.isError?<div className="error-state">Activity records unavailable.</div>:dataRows.length===0?<div className="empty-state">No activity records available. Module actions can create records where supported.</div>:filteredRows.length===0?<div className="empty-state">No records match these filters.</div>:<div style={{overflowX:"auto"}}><table className="dashboard-table"><thead><tr><th>Event</th><th>Detail</th><th>Category</th><th>Status</th><th>Source</th><th>Occurred</th></tr></thead><tbody>{filteredRows.map(r=><tr key={r.id}><td>{r.title}</td><td>{r.detail}</td><td>{labelize(r.category)}</td><td>{labelize(r.status)}</td><td>{labelize(r.source)}</td><td>{timeFormat(r.time)}</td></tr>)}</tbody></table></div>}</section>
    <div className="work-panel span-12"><h2>Interpretation boundary</h2><p className="panel-note">Dashboard values are returned by the platform API. Trend records and calculations are demonstration outputs; no live sensor, transport authority, camera, or dispatch integration is represented here.</p><div className="workflow"><span className="workflow-step">Manual refresh available</span><span className="workflow-step">Auto-refresh off by default</span><span className="workflow-step">Minimum automatic interval: 5 min</span><span className="workflow-step">Print-to-PDF supported</span></div></div>
  </section></main></div>;
}
