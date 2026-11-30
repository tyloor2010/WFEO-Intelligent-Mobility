import { useEffect, useRef, useState, type CSSProperties } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

export type MapPoint = { lat: number; lng: number; title: string; detail: string; category?: "incident" | "road" | "traffic" };
type RoutePreview = { label: string; color: string };
type MapCoordinate = { latitude: number; longitude: number };

export function OperationsMap({ points }: { points: MapPoint[] }) {
  const hostRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markersRef = useRef<L.LayerGroup | null>(null);
  const [layers, setLayers] = useState({ traffic: true, incident: true, road: true });
  const pointsKey = JSON.stringify(points);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    const map = L.map(host, { scrollWheelZoom: true }).setView([0, 0], 2);
    const markers = L.layerGroup().addTo(map);
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      maxZoom: 19,
    }).addTo(map);
    mapRef.current = map;
    markersRef.current = markers;
    const resizeObserver = new ResizeObserver(() => map.invalidateSize({ pan: false }));
    resizeObserver.observe(host);
    return () => {
      resizeObserver.disconnect();
      markers.clearLayers();
      map.remove();
      mapRef.current = null;
      markersRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    const markers = markersRef.current;
    if (!map || !markers) return;
    markers.clearLayers();
    const allPoints = JSON.parse(pointsKey) as MapPoint[];
    const mapPoints = allPoints.filter((point) => layers[point.category ?? "traffic"]);
    const colors = { incident: "#9d654f", road: "#687a65", traffic: "#726f64" };
    mapPoints.forEach((point) => {
      const color = colors[point.category ?? "traffic"];
      const marker = L.circleMarker([point.lat, point.lng], { radius: 8, color, fillColor: color, fillOpacity: .85 });
      marker.bindPopup(`<strong>${point.title.replace(/[<>&"]/g,"")}</strong><br>${point.detail.replace(/[<>&"]/g,"")}<br><small>Sample coordinate from demonstration record</small>`);
      marker.addTo(markers);
      marker.on("click", () => marker.openPopup());
    });
    if (mapPoints.length === 1) map.setView([mapPoints[0]!.lat, mapPoints[0]!.lng], 13);
    else if (mapPoints.length > 1) map.fitBounds(L.latLngBounds(mapPoints.map((point) => [point.lat, point.lng])), { padding: [28, 28], maxZoom: 13 });
    else map.setView([0, 0], 2);
  }, [layers, pointsKey]);

  return <><div className="map-frame" ref={hostRef} role="region" aria-label="Interactive OpenStreetMap. Pan and zoom; select a sample data marker."/><div className="map-legend">
    {([["traffic","Traffic observation"],["incident","Incident"],["road","Road report"]] as const).map(([key,label])=><button className="map-layer-toggle" key={key} type="button" aria-pressed={layers[key]} onClick={()=>setLayers(current=>({...current,[key]:!current[key]}))} data-testid={`button-map-layer-${key}`}><span className={`map-key ${key}`}/>{label}</button>)}
  </div><p className="map-caption">OpenStreetMap tiles · Toggle layers or select markers for record details. Any coordinates displayed are sample coordinates from demonstration records, not verified events.</p></>;
}

export function RoutePreviewMap({ from, to, routes }: { from: MapCoordinate; to: MapCoordinate; routes: RoutePreview[] }) {
  const hostRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const overlayRef = useRef<L.LayerGroup | null>(null);
  const routesKey = JSON.stringify(routes);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    const map = L.map(host, { scrollWheelZoom: true });
    const overlay = L.layerGroup().addTo(map);
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      maxZoom: 19,
    }).addTo(map);
    mapRef.current = map;
    overlayRef.current = overlay;
    const resizeObserver = new ResizeObserver(() => map.invalidateSize({ pan: false }));
    resizeObserver.observe(host);
    return () => {
      resizeObserver.disconnect();
      overlay.clearLayers();
      map.remove();
      mapRef.current = null;
      overlayRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    const overlay = overlayRef.current;
    if (!map || !overlay) return;
    overlay.clearLayers();
    const routeOptions = JSON.parse(routesKey) as RoutePreview[];
    const start: [number, number] = [from.latitude, from.longitude];
    const end: [number, number] = [to.latitude, to.longitude];
    L.circleMarker(start, { radius: 6, color: "#23251f", fillColor: "#f7f6f1", fillOpacity: 1 }).bindPopup("Sample origin coordinate").addTo(overlay);
    L.circleMarker(end, { radius: 6, color: "#23251f", fillColor: "#f7f6f1", fillOpacity: 1 }).bindPopup("Sample destination coordinate").addTo(overlay);
    const delta = routeOptions.length > 1 ? 0.0012 : 0;
    routeOptions.forEach((route, index) => {
      const offset = (index - (routeOptions.length - 1) / 2) * delta;
      const middle: [number, number] = [
        (from.latitude + to.latitude) / 2 + offset,
        (from.longitude + to.longitude) / 2 - offset,
      ];
      L.polyline([start, middle, end], { color: route.color, weight: 4, opacity: 0.82 })
        .bindPopup(`${route.label} · illustrative line only`)
        .addTo(overlay);
    });
    map.fitBounds(L.latLngBounds([start, end]), { padding: [32, 32], maxZoom: 14 });
  }, [from.latitude, from.longitude, routesKey, to.latitude, to.longitude]);

  return <><div className="map-frame" ref={hostRef} role="region" aria-label="Interactive route preview map. Pan and zoom; lines are illustrative straight-line scenarios, not turn-by-turn road routes."/><div className="map-legend">{routes.map(route=><span className="route-key" key={route.label} style={{"--legend-color":route.color} as CSSProperties}>{route.label}</span>)}</div><p className="map-caption">OpenStreetMap base · straight-line overlays are illustrative scenarios between sample coordinates, not road geometry, navigation, or verified route suitability.</p></>;
}
