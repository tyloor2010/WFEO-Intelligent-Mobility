import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link } from "wouter";
import { useQueryClient } from "@tanstack/react-query";
import {
  useGetPlatformSummary,
  useListPlatformActivity,
  useListJourneys,
  useGetTrafficSnapshot,
  useListIncidents,
  useListDriverEvents,
  useListRoadReports,
  useListVehicles,
  useListFleetOperations,
  useListNotifications,
  getGetPlatformSummaryQueryKey,
  getGetTrafficSnapshotQueryKey,
  getListPlatformActivityQueryKey,
  getListJourneysQueryKey,
  getListIncidentsQueryKey,
  getListDriverEventsQueryKey,
  getListRoadReportsQueryKey,
  getListVehiclesQueryKey,
  getListFleetOperationsQueryKey,
  getListNotificationsQueryKey,
} from "@workspace/api-client-react";
import { Check, ChevronDown, Moon, Printer, RefreshCw, Sun } from "lucide-react";
import { applyPageSeo } from "@/seo";
import type { DashboardChartProps } from "@/components/dashboard-chart";

const OperationsMap = lazy(() => import("@/components/mobility-maps").then(({ OperationsMap }) => ({ default: OperationsMap })));
const ChartView = lazy(() => import("@/components/dashboard-chart").then(({ DashboardChart }) => ({ default: DashboardChart })));
const DASHBOARD_QUERY_KEYS = [
  getGetPlatformSummaryQueryKey(),
  getGetTrafficSnapshotQueryKey(),
  getListPlatformActivityQueryKey(),
  getListJourneysQueryKey(),
  getListIncidentsQueryKey(),
  getListDriverEventsQueryKey(),
  getListRoadReportsQueryKey(),
  getListVehiclesQueryKey(),
  getListFleetOperationsQueryKey(),
  getListNotificationsQueryKey(),
];
const labelize = (value?: string) => (value ?? "unknown").replaceAll("-", " ");
const timeFormat = (value?: string) => value ? new Date(value).toLocaleString() : "Time not provided";

function DashboardChart(props: DashboardChartProps) {
  return <Suspense fallback={<section className="work-panel span-6" aria-label={`Loading ${props.title}`}><div className="dashboard-chart-heading"><h2>{props.title}</h2></div><div className="skeleton dashboard-chart-placeholder" role="status"/></section>}>
    <ChartView {...props}/>
  </Suspense>;
}

export function Dashboard() {
  const summary = useGetPlatformSummary();
  const traffic = useGetTrafficSnapshot();
  const activity = useListPlatformActivity();
  const incidents = useListIncidents();
  const roads = useListRoadReports();
  const drivers = useListDriverEvents();
  const vehicles = useListVehicles();
  const journeys = useListJourneys();
  const fleetOperations = useListFleetOperations();
  const notifications = useListNotifications();
  const client = useQueryClient();
  const [dark, setDark] = useState(false);
  const [auto, setAuto] = useState(false);
  const [interval, setIntervalMs] = useState(300000);
  const [refreshMenuOpen, setRefreshMenuOpen] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [sourceFilter, setSourceFilter] = useState("all");
  const dropdownRef = useRef<HTMLDivElement>(null);
  const refreshOptionsRef = useRef<HTMLButtonElement>(null);
  const queries = [summary, traffic, activity, incidents, roads, drivers, vehicles, journeys, fleetOperations, notifications];
  const loading = queries.some((query) => query.isLoading || query.isFetching);
  const failed = queries.some((query) => query.isError);
  const refresh = useCallback(() => {
    DASHBOARD_QUERY_KEYS.forEach((queryKey) => { void client.invalidateQueries({ queryKey }); });
  }, [client]);
  const dataRows = useMemo(() => (activity.data ?? []).map((item, index) => ({
    id: item.id,
    title: item.title,
    detail: item.detail,
    category: item.category,
    status: item.status,
    source: item.source,
    time: item.occurredAt,
    sort: index,
  })), [activity.data]);
  const normalizedSearch = search.trim().toLowerCase();
  const filteredRows = useMemo(() => dataRows.filter((row) =>
    (sourceFilter === "all" || row.source === sourceFilter) &&
    `${row.title} ${row.detail} ${row.category} ${row.status} ${row.source}`.toLowerCase().includes(normalizedSearch)
  ), [dataRows, normalizedSearch, sourceFilter]);
  const dashboardStats = [
    ["Traffic index", summary.data?.trafficIndex, "API summary · demonstration"],
    ["Active incidents", summary.data?.activeIncidents, "Shared incident records"],
    ["Open road reports", summary.data?.openRoadReports, "Shared road reports"],
    ["Fleet vehicles", summary.data?.fleetVehicles, "Shared vehicle profiles"],
    ["Saved journeys", summary.data?.savedJourneys, "Shared journey plans"],
    ["Estimated carbon", summary.data?.estimatedCarbonKg === undefined ? undefined : `${summary.data.estimatedCarbonKg} kg`, "Estimated value · assumptions apply"],
  ];
  const trend = (summary.data?.trafficTrend ?? []).map((point) => ({ label: point.label, value: point.value }));
  const trafficTrend = (traffic.data?.trend ?? []).map((point) => ({ label: point.label, value: point.value }));
  const domainRows = [
    { label: "Traffic events", value: traffic.data?.observations.length ?? 0 },
    { label: "Incidents", value: incidents.data?.length ?? 0 },
    { label: "Road reports", value: roads.data?.length ?? 0 },
    { label: "Driver events", value: drivers.data?.length ?? 0 },
    { label: "Journeys", value: journeys.data?.length ?? 0 },
    { label: "Vehicles", value: vehicles.data?.length ?? 0 },
    { label: "Fleet scenarios", value: fleetOperations.data?.length ?? 0 },
    { label: "Simulated notices", value: notifications.data?.length ?? 0 },
  ];
  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
    return () => document.documentElement.classList.remove("dark");
  }, [dark]);
  useEffect(() => {
    if (!auto) return;
    const id = window.setInterval(refresh, Math.max(interval, 300000));
    return () => window.clearInterval(id);
  }, [auto, interval, refresh]);
  useEffect(() => {
    const onOutside = (event: PointerEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) setRefreshMenuOpen(false);
    };
    document.addEventListener("pointerdown", onOutside);
    return () => document.removeEventListener("pointerdown", onOutside);
  }, []);
  const refreshed = summary.dataUpdatedAt ? new Date(summary.dataUpdatedAt).toLocaleString() : "Waiting for first response";
  useEffect(() => {
    applyPageSeo({
      title: "Operations Dashboard | WFEO Mobility",
      description: "Review shared demonstration records for traffic, incidents, road reports, vehicles, and modeled journeys.",
      path: "/dashboard",
    });
  }, []);

  return <div className={`work-shell dashboard-shell${dark ? " is-dark" : ""}`}>
    <header className="work-top">
      <div className="work-top-inner">
        <div className="dashboard-topline">
          <Link className="work-brand" href="/"><span className="brand-symbol" aria-hidden="true"/>WFEO / Mobility operations</Link>
          <button className="page-menu dashboard-menu" type="button" aria-expanded={mobileNavOpen} aria-controls="dashboard-navigation" onClick={() => setMobileNavOpen((open) => !open)} data-testid="button-dashboard-menu">{mobileNavOpen ? "Close" : "Menu"}</button>
        </div>
        <nav id="dashboard-navigation" className={`work-tabs${mobileNavOpen ? " is-open" : ""}`} aria-label="Operations dashboard navigation">
          <Link href="/prototype" onClick={() => setMobileNavOpen(false)}>Prototype</Link>
          <Link href="/prototype/traffic" onClick={() => setMobileNavOpen(false)}>Traffic</Link>
          <Link href="/prototype/incidents" onClick={() => setMobileNavOpen(false)}>Incidents</Link>
          <Link href="/prototype/road-conditions" onClick={() => setMobileNavOpen(false)}>Road reports</Link>
          <Link href="/prototype/fleet" onClick={() => setMobileNavOpen(false)}>Fleet</Link>
        </nav>
      </div>
    </header>
    <main className="work-content">
      <div className="work-heading">
        <div><div className="work-kicker">Operations / shared platform data</div><h1>Operational dashboard</h1><p>One view of API-backed demonstration records. Figures are not live city measurements.</p><p className="map-caption">Data sources: application API · demonstration / simulated records · <span className="dashboard-data-status" role="status" aria-live="polite" aria-atomic="true">last updated {refreshed}</span></p></div>
        <div className="button-row no-print dashboard-actions">
            <div className="refresh-wrap" ref={dropdownRef}>
              <div className="split-refresh">
                <button type="button" onClick={refresh} disabled={loading} data-testid="button-refresh-dashboard">
                  <RefreshCw size={14} aria-hidden="true"/>{loading ? "Refreshing" : "Refresh"}
                </button>
                <button ref={refreshOptionsRef} type="button" aria-label="Refresh options" aria-expanded={refreshMenuOpen} aria-controls="dashboard-refresh-menu" onClick={() => setRefreshMenuOpen((open) => !open)} onKeyDown={(event) => {
                  if (event.key === "Escape" && refreshMenuOpen) setRefreshMenuOpen(false);
                }} data-testid="button-refresh-options">
                  <ChevronDown size={13} aria-hidden="true"/>
                </button>
              </div>
              <div className="refresh-menu" id="dashboard-refresh-menu" hidden={!refreshMenuOpen} role="group" aria-label="Refresh schedule" onKeyDown={(event) => {
                if (event.key === "Escape") {
                  setRefreshMenuOpen(false);
                  refreshOptionsRef.current?.focus();
                }
              }}>
                <label className="refresh-toggle">
                  <input type="checkbox" checked={auto} onChange={(event) => setAuto(event.target.checked)}/>
                  Enable opt-in auto-refresh
                </label>
                <p>Minimum interval: 5 minutes</p>
                {[{ label: "Every 5 minutes", value: 300000 }, { label: "Every 15 minutes", value: 900000 }, { label: "Every hour", value: 3600000 }].map((option) => (
                  <button type="button" key={option.value} aria-pressed={interval === option.value} onClick={() => { setIntervalMs(option.value); setRefreshMenuOpen(false); refreshOptionsRef.current?.focus(); }}>
                    {option.label}{interval === option.value && <Check size={13} aria-hidden="true"/>}
                  </button>
                ))}
              </div>
            </div>
          <button className="work-button secondary" type="button" onClick={() => window.print()} aria-label="Print or save dashboard as PDF" data-testid="button-print-dashboard"><Printer size={14}/> Print / PDF</button>
          <button className="work-button secondary" type="button" onClick={() => setDark((value) => !value)} aria-label={dark ? "Enable light mode" : "Enable dark mode"} aria-pressed={dark} data-testid="button-dashboard-dark">{dark ? <Sun size={14} aria-hidden="true"/> : <Moon size={14} aria-hidden="true"/>} {dark ? "Light" : "Dark"}</button>
        </div>
      </div>
      {failed && <div className="error-state" role="alert" style={{ marginBottom: 15 }} data-testid="status-dashboard-error">Some dashboard data could not be loaded. Use Refresh to retry; other data sections remain available.</div>}
      <div className="metric-row">{dashboardStats.map(([label, value, foot]) => <section className="metric" key={String(label)}><div className="metric-label">{label}</div>{loading ? <><div className="skeleton metric-skeleton"/><div className="metric-foot">Loading API data</div></> : <><div className="metric-value">{value ?? "—"}</div><div className="metric-foot">{foot}</div></>}</section>)}</div>
      <section className="work-grid">
        <DashboardChart title="Platform traffic trend" rows={trend} filename="platform-traffic-trend.csv" empty="No platform trend points returned." dark={dark} loading={summary.isLoading || summary.isFetching} error={!!summary.isError}/>
        <DashboardChart title="Traffic snapshot trend" rows={trafficTrend} filename="traffic-snapshot-trend.csv" empty="No traffic trend points returned." dark={dark} loading={traffic.isLoading || traffic.isFetching} error={!!traffic.isError}/>
        <DashboardChart title="Records by domain" rows={domainRows} filename="records-by-domain.csv" empty="No domain records returned." dark={dark} kind="bar" loading={queries.slice(1).some((query) => query.isLoading || query.isFetching)} error={queries.slice(1).some((query) => query.isError)}/>
        <section className="work-panel span-6"><h2>Geographic overview</h2><p className="panel-note">Selectable map points from shared traffic, incident, and road-report API records.</p>
          {[traffic, incidents, roads].some((query) => query.isLoading) ? <div className="skeleton map-loading" role="status">Loading map data</div> : [traffic, incidents, roads].some((query) => query.isError) ? <div className="error-state">One or more map layers unavailable; refresh to retry.</div> :
            <Suspense fallback={<div className="skeleton map-loading" role="status">Loading interactive map</div>}><OperationsMap points={[
              ...(incidents.data ?? []).map((item) => ({ lat: item.latitude, lng: item.longitude, title: labelize(item.eventType), detail: `${item.severity} · ${item.status}`, category: "incident" as const })),
              ...(roads.data ?? []).map((item) => ({ lat: item.latitude, lng: item.longitude, title: labelize(item.issueType), detail: `${item.maintenanceStatus} · ${item.location}`, category: "road" as const })),
              ...(traffic.data?.observations ?? []).map((item) => ({ lat: item.latitude, lng: item.longitude, title: item.intersection, detail: `${item.density} · ${item.vehiclesPerMinute} vehicles/min`, category: "traffic" as const })),
            ]}/></Suspense>}
        </section>
        <section className="work-panel span-6"><h2>Recent platform activity</h2><p className="panel-note">Activity records share the same API source as module workflows.</p>{loading ? <div className="skeleton"/> : activity.isError ? <div className="error-state">Activity could not be loaded.</div> : dataRows.length === 0 ? <div className="empty-state">No activity items returned.</div> : filteredRows.length === 0 ? <div className="empty-state">No activity matches the current search or source filter.</div> : <div className="data-list">{filteredRows.slice(0, 8).map((row) => <article className="data-row" key={row.id}><div><strong>{row.title}</strong><p>{row.detail}</p><p>{timeFormat(row.time)} · {labelize(row.source)}</p></div><span className="tag">{labelize(row.status)}</span></article>)}</div>}</section>
        <section className="work-panel span-12"><h2>Operational records</h2><p className="panel-note">Summary counts above derive from the platform summary API; rows below reflect returned activity. Data is labeled demonstration / simulated at source.</p><div className="dashboard-filters no-print"><label>Search records<input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search activity, category, or source" data-testid="input-dashboard-search"/></label><label>Source filter<select value={sourceFilter} onChange={(event) => setSourceFilter(event.target.value)} data-testid="select-dashboard-source"><option value="all">All sources</option><option value="demonstration">Demonstration</option><option value="simulated">Simulated</option></select></label></div>
          {activity.isLoading ? <div className="skeleton"/> : activity.isError ? <div className="error-state">Activity records unavailable.</div> : dataRows.length === 0 ? <div className="empty-state">No activity records available. Module actions can create records where supported.</div> : filteredRows.length === 0 ? <div className="empty-state">No records match these filters.</div> :
            <div className="dashboard-table-scroll" role="region" aria-label="Operational records table" tabIndex={0}><table className="dashboard-table"><thead><tr><th>Event</th><th>Detail</th><th>Category</th><th>Status</th><th>Source</th><th>Occurred</th></tr></thead><tbody>{filteredRows.map((row) => <tr key={row.id}><td>{row.title}</td><td>{row.detail}</td><td>{labelize(row.category)}</td><td>{labelize(row.status)}</td><td>{labelize(row.source)}</td><td>{timeFormat(row.time)}</td></tr>)}</tbody></table></div>}
        </section>
        <div className="work-panel span-12"><h2>Operational readiness boundary</h2><p className="panel-note">The dashboard summarizes shared demonstration records, not live city operations. A successful provider route response is the only source of live journey distance/time; modeled values stay labeled.</p><div className="workflow"><span className="workflow-step">Google Maps: route distance/time when available</span><span className="workflow-step">Fare and emissions: editable demo assumptions</span><span className="workflow-step">Camera and phone sensors: not connected</span><span className="workflow-step">Signal timing: human-reviewed recommendation</span><span className="workflow-step">Emergency notice: simulated only</span><span className="workflow-step">Heavy-vehicle access: not verified</span><span className="workflow-step">Auto-refresh: opt-in, minimum 5 minutes</span><span className="workflow-step">Print-to-PDF supported</span></div><p className="panel-note">This shared demonstration database is not approved for real driver, incident, fleet, or agency records.</p></div>
      </section>
    </main>
  </div>;
}
