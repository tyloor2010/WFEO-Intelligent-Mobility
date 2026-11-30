import { Router, type IRouter } from "express";
import { and, count, desc, eq, gte, ne, sql } from "drizzle-orm";
import { db } from "@workspace/db";
import {
  ActivityItem,
  CreateDriverEventBody,
  CreateDriverEventResponse,
  CreateDriverSessionBody,
  CreateDriverSessionResponse,
  CreateIncidentBody,
  CreateIncidentResponse,
  CreateRoadReportBody,
  CreateRoadReportResponse,
  CreateVehicleBody,
  CreateVehicleResponse,
  DriverEvent,
  DriverSession,
  Incident,
  JourneyPlan,
  ListDriverEventsResponse,
  ListDriverSessionsResponse,
  ListFleetOperationsResponse,
  ListIncidentsResponse,
  ListJourneysResponse,
  ListNotificationsResponse,
  ListPlatformActivityResponse,
  ListRoadReportsResponse,
  ListVehiclesResponse,
  Notification,
  OptimizeFleetRouteBody,
  OptimizeFleetRouteResponse,
  PlanJourneyBody,
  PlanJourneyResponse,
  PlatformSummary,
  RoadReport,
  SimulateTrafficObservationBody,
  SimulateTrafficObservationResponse,
  TrafficObservation,
  TrafficSnapshot,
  UpdateIncidentBody,
  UpdateIncidentParams,
  UpdateIncidentResponse,
  UpdateJourneyBody,
  UpdateJourneyParams,
  UpdateJourneyResponse,
  UpdateRoadReportBody,
  UpdateRoadReportParams,
  UpdateRoadReportResponse,
  UpdateVehicleBody,
  UpdateVehicleParams,
  UpdateVehicleResponse,
  UpdateDriverSessionBody,
  UpdateDriverSessionParams,
  UpdateDriverSessionResponse,
  UpdateFleetOperationBody,
  UpdateFleetOperationParams,
  UpdateFleetOperationResponse,
  GetPlatformSummaryResponse,
  GetTrafficSnapshotResponse,
} from "@workspace/api-zod";
import {
  driverEventsTable,
  driverSessionsTable,
  fleetOperationsTable,
  incidentsTable,
  journeysTable,
  notificationsTable,
  roadReportsTable,
  trafficObservationsTable,
  vehiclesTable,
} from "@workspace/db";
import {
  applyGoogleFleetRoutes,
  applyGoogleJourneyRoutes,
  calculateFleetRoutes,
  calculateJourneyOptions,
  calculateMaintenancePriority,
  journeyScenarioDefaults,
  matchNearbyRouteContext,
  recommendedIncidentResponseCategory,
  type RouteContextPoint,
  signalRecommendation,
} from "../lib/mobility-calculations";
import { createGoogleRoutesSession, type GoogleTravelMode } from "../lib/google-maps-routes";
import { auditMobilityWrite, requireSignedInDemoWrite } from "../middlewares/mobilityAccess";

const router: IRouter = Router();
router.use(requireSignedInDemoWrite, auditMobilityWrite);

const densityScore: Record<string, number> = { low: 20, moderate: 45, high: 72, severe: 92 };
const severityToNotification: Record<string, string> = { low: "info", moderate: "warning", high: "warning", critical: "urgent" };
const incidentResponseText: Record<string, string> = {
  ambulance: "Simulated recommendation: ambulance. Review the report and follow an authorized emergency protocol; no call was placed.",
  "fire-service": "Simulated recommendation: fire and rescue. Review the report and follow an authorized fire-response protocol; no service was contacted.",
  "road-maintenance": "Simulated recommendation: road-maintenance review. No maintenance agency was contacted.",
  "traffic-authority": "Simulated recommendation: traffic-authority review. No traffic controls were changed.",
};

function routeProviderSummary(options: Array<{ source: string }>) {
  const liveCount = options.filter((option) => option.source === "google-maps").length;
  if (liveCount === 0) {
    return {
      source: "simulated" as const,
      providerStatus: "unavailable" as const,
      providerNotice: "Google Maps routes were unavailable for this request; modeled scenario values are shown.",
    };
  }
  if (liveCount < options.length) {
    return {
      source: "mixed" as const,
      providerStatus: "partial" as const,
      providerNotice:
        "Some travel modes use Google Maps distance and time; remaining options are modeled. Cost, fuel, transfers, and emissions remain estimates.",
    };
  }
  return {
    source: "google-maps" as const,
    providerStatus: "available" as const,
    providerNotice:
      "Distance and time are from Google Maps. Cost, fuel, transfers, and emissions remain modeled. Live route results are not saved or drawn on the OpenStreetMap map.",
  };
}

function savedModeledExplanation(explanation: string): string {
  const baseline = explanation.split(/latest shared traffic record/i)[0]?.trim() ?? "";
  const cleanBaseline = baseline.replace(/[.,;\s]+$/, "");
  return `${cleanBaseline ? `${cleanBaseline}. ` : ""}Saved history values are modeled; unmatched traffic is not used.`;
}

async function nearbyContextPoints(): Promise<RouteContextPoint[]> {
  const [trafficRows, roadRows] = await Promise.all([
    db.select().from(trafficObservationsTable)
      .orderBy(desc(trafficObservationsTable.createdAt))
      .limit(50),
    db.select().from(roadReportsTable)
      .where(ne(roadReportsTable.maintenanceStatus, "resolved"))
      .orderBy(desc(roadReportsTable.reportedAt))
      .limit(50),
  ]);
  return [
    ...trafficRows.map((row): RouteContextPoint => ({
      id: row.id,
      kind: "traffic",
      label: row.intersection,
      detail: `${row.density} demonstration traffic · ${row.vehiclesPerMinute} vehicles/min`,
      source: "simulated",
      latitude: row.latitude,
      longitude: row.longitude,
      radiusMeters: 150,
    })),
    ...roadRows.map((row): RouteContextPoint => ({
      id: row.id,
      kind: "road-report",
      label: row.location,
      detail: `${row.issueType} · ${row.severity} severity · ${row.verificationStatus} · ${row.maintenanceStatus}`,
      source: row.source === "simulated" ? "simulated" : "user-report",
      latitude: row.latitude,
      longitude: row.longitude,
      radiusMeters: 250,
    })),
  ];
}

function journeyResponse(row: typeof journeysTable.$inferSelect): JourneyPlan {
  const selectedRoute = row.options.find((option) => option.id === row.selectedRouteId) ?? row.options[0];
  return {
    id: row.id,
    origin: row.origin,
    destination: row.destination,
    preference: row.preference,
    options: row.options.map((option) => ({
      ...option,
      source: "simulated",
      distanceSource: "modeled",
      durationSource: "modeled",
      costSource: "modeled",
      emissionsSource: "modeled",
      transfersSource: "modeled",
      nearbyContext: [],
      explanation: savedModeledExplanation(option.explanation),
    })),
    selectedRouteId: selectedRoute?.id ?? "",
    assumptions:
      "Saved history contains modeled scenario values only. Unmatched traffic is not used, and Google Maps route results are not stored; re-run the plan for fresh provider data.",
    createdAt: row.createdAt,
    source: "simulated",
    providerStatus: "not-refreshed",
    providerNotice:
      "This saved record contains only the demonstration scenario. Google Maps data is returned only for the current request and is not retained.",
  };
}

function incidentResponse(row: typeof incidentsTable.$inferSelect): Incident {
  const responseCategory = recommendedIncidentResponseCategory(row.eventType);
  return {
    id: row.id,
    eventType: row.eventType,
    location: row.location,
    latitude: row.latitude,
    longitude: row.longitude,
    severity: row.severity,
    verificationStatus: row.verificationStatus,
    status: row.status,
    responseCategory,
    recommendedResponse: incidentResponseText[responseCategory] ?? incidentResponseText["traffic-authority"]!,
    description: row.description,
    detectedAt: row.detectedAt,
    source: row.source === "demonstration" ? "demonstration" : "simulated",
  };
}

function driverEventResponse(row: typeof driverEventsTable.$inferSelect): DriverEvent {
  return {
    id: row.id,
    eventType: row.eventType,
    severity: row.severity,
    location: row.location,
    speedKph: row.speedKph,
    sessionId: row.sessionId,
    occurredAt: row.occurredAt,
    source: "simulated",
  };
}

function driverSessionResponse(row: typeof driverSessionsTable.$inferSelect): DriverSession {
  return {
    id: row.id,
    label: row.label,
    status: row.status as DriverSession["status"],
    startedAt: row.startedAt,
    endedAt: row.endedAt,
    eventCount: row.eventCount,
    source: "simulated",
  };
}

function roadReportResponse(row: typeof roadReportsTable.$inferSelect): RoadReport {
  return {
    id: row.id,
    issueType: row.issueType,
    location: row.location,
    latitude: row.latitude,
    longitude: row.longitude,
    severity: row.severity,
    source: row.source === "simulated" ? "simulated" : "user-report",
    supportingObservations: row.supportingObservations,
    verificationStatus: row.verificationStatus,
    maintenancePriority: row.maintenancePriority as RoadReport["maintenancePriority"],
    maintenanceStatus: row.maintenanceStatus,
    reportedAt: row.reportedAt,
  };
}

function vehicleResponse(row: typeof vehiclesTable.$inferSelect) {
  return {
    id: row.id,
    name: row.name,
    vehicleType: row.vehicleType,
    cargoWeightKg: row.cargoWeightKg,
    fuelLitersPer100Km: row.fuelLitersPer100Km,
    addedAt: row.addedAt,
    source: row.source === "demonstration" ? "demonstration" as const : "user-added" as const,
  };
}

function notificationResponse(row: typeof notificationsTable.$inferSelect): Notification {
  return {
    id: String(row.id),
    title: row.title,
    detail: row.detail,
    severity: row.severity as Notification["severity"],
    occurredAt: row.occurredAt,
    source: row.source === "simulated" ? "simulated" : "demonstration",
  };
}

router.get("/platform/summary", async (req, res): Promise<void> => {
  const [incidentCount] = await db.select({ value: count() }).from(incidentsTable).where(ne(incidentsTable.status, "resolved"));
  const [roadCount] = await db.select({ value: count() }).from(roadReportsTable).where(ne(roadReportsTable.maintenanceStatus, "resolved"));
  const [vehicleCount] = await db.select({ value: count() }).from(vehiclesTable);
  const journeyRows = await db.select({
    options: journeysTable.options,
    selectedRouteId: journeysTable.selectedRouteId,
  }).from(journeysTable);
  const trafficRows = await db.select().from(trafficObservationsTable).orderBy(desc(trafficObservationsTable.createdAt)).limit(7);
  const totalEstimatedCarbon = journeyRows.reduce((total, journey) => {
    const selected = journey.options.find((option) => option.id === journey.selectedRouteId) ?? journey.options[0];
    return total + (selected?.emissionsKg ?? 0);
  }, 0);
  const latestDensities = trafficRows.map((row) => densityScore[row.density] ?? 0);
  const trafficIndex = latestDensities.length
    ? Math.round(latestDensities.reduce((a, b) => a + b, 0) / latestDensities.length)
    : 0;
  const summary: PlatformSummary = {
    mode: "demonstration",
    label: "Demonstration records; estimates use disclosed assumptions",
    trafficIndex,
    activeIncidents: Number(incidentCount?.value ?? 0),
    openRoadReports: Number(roadCount?.value ?? 0),
    fleetVehicles: Number(vehicleCount?.value ?? 0),
    savedJourneys: journeyRows.length,
    estimatedCarbonKg: Math.round(totalEstimatedCarbon * 10) / 10,
    trafficTrend: trafficRows.reverse().map((row, index) => ({
      label: `${index + 1}`,
      value: densityScore[row.density] ?? 0,
    })),
  };
  req.log.debug({ trafficIndex }, "Computed mobility demonstration summary");
  res.json(GetPlatformSummaryResponse.parse(summary));
});

router.get("/platform/activity", async (_req, res): Promise<void> => {
  const [incidents, reports, driverEvents, traffic, journeys, fleetOperations] = await Promise.all([
    db.select().from(incidentsTable).orderBy(desc(incidentsTable.detectedAt)).limit(10),
    db.select().from(roadReportsTable).orderBy(desc(roadReportsTable.reportedAt)).limit(10),
    db.select().from(driverEventsTable).orderBy(desc(driverEventsTable.occurredAt)).limit(10),
    db.select().from(trafficObservationsTable).orderBy(desc(trafficObservationsTable.createdAt)).limit(10),
    db.select().from(journeysTable).orderBy(desc(journeysTable.createdAt)).limit(10),
    db.select().from(fleetOperationsTable).orderBy(desc(fleetOperationsTable.createdAt)).limit(10),
  ]);
  const activity: ActivityItem[] = [
    ...incidents.map((item) => ({
      id: `incident-${item.id}`,
      category: "Incident",
      title: item.eventType.replaceAll("-", " "),
      detail: `${item.location} · ${item.severity} severity`,
      status: item.status,
      occurredAt: item.detectedAt,
      source: item.source === "demonstration" ? "demonstration" as const : "simulated" as const,
    })),
    ...reports.map((item) => ({
      id: `road-${item.id}`,
      category: "Road condition",
      title: item.issueType.replaceAll("-", " "),
      detail: `${item.location} · ${item.supportingObservations} supporting observation${item.supportingObservations === 1 ? "" : "s"}`,
      status: item.maintenanceStatus,
      occurredAt: item.reportedAt,
      source: item.source === "simulated" ? "simulated" as const : "demonstration" as const,
    })),
    ...driverEvents.map((item) => ({
      id: `driver-${item.id}`,
      category: "Driver safety",
      title: item.eventType.replaceAll("-", " "),
      detail: `${item.location} · ${item.severity} severity`,
      status: "recorded",
      occurredAt: item.occurredAt,
      source: "simulated" as const,
    })),
    ...traffic.map((item) => ({
      id: `traffic-${item.id}`,
      category: "Traffic",
      title: `${item.density} traffic scenario`,
      detail: `${item.intersection} · ${item.vehiclesPerMinute} vehicles/minute`,
      status: "recommendation only",
      occurredAt: item.createdAt,
      source: "simulated" as const,
    })),
    ...journeys.map((item) => ({
      id: `journey-${item.id}`,
      category: "Journey planning",
      title: `${item.origin} to ${item.destination}`,
      detail: (() => {
        const selected = item.options.find((option) => option.id === item.selectedRouteId) ?? item.options[0];
        return `${selected?.label ?? "No route"} selected · ${selected?.durationMinutes ?? "—"} min · ${selected?.costEstimate ?? "—"} cost units · ${selected?.emissionsKg ?? "—"} kg CO₂e est. · ${item.options.length} illustrative alternatives`;
      })(),
      status: "planned",
      occurredAt: item.createdAt,
      source: "simulated" as const,
    })),
    ...fleetOperations.map((item) => ({
      id: `fleet-${item.id}`,
      category: "Fleet optimization",
      title: `${item.origin} to ${item.destination}`,
      detail: `${item.options.find((route) => route.id === (item.selectedRouteId ?? item.recommendedRouteId))?.label ?? "No route"} selected · ${item.options.length} illustrative alternatives · recommended ${item.recommendedRouteId}`,
      status: "recommendation only",
      occurredAt: item.createdAt,
      source: "simulated" as const,
    })),
  ].sort((a, b) => b.occurredAt.getTime() - a.occurredAt.getTime()).slice(0, 20);
  res.json(ListPlatformActivityResponse.parse(activity));
});

router.get("/journeys", async (_req, res): Promise<void> => {
  const rows = await db.select().from(journeysTable).orderBy(desc(journeysTable.createdAt)).limit(50);
  res.json(ListJourneysResponse.parse(rows.map(journeyResponse)));
});

router.post("/journeys/plan", async (req, res): Promise<void> => {
  const parsed = PlanJourneyBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const modeledOptions = calculateJourneyOptions(parsed.data);
  const accessibilityNote = parsed.data.accessibilityRequired
    ? " Accessibility attributes are not available or verified."
    : "";
  const savedAssumptions =
    `Editable demonstration factors (kg CO₂e/vehicle-km): ${JSON.stringify({ ...journeyScenarioDefaults.emissionFactorsKgPerKm, ...parsed.data.emissionFactorsKgPerKm })}; ` +
    `passenger occupancy: ${JSON.stringify({ ...journeyScenarioDefaults.occupancyByMode, ...parsed.data.occupancyByMode })}. ` +
    "These are not local or verified factors. Saved history stores scenario values only; unmatched traffic is not used, and live Google Maps results are not retained.";
  const [row] = await db.insert(journeysTable).values({
    origin: parsed.data.origin.trim(),
    destination: parsed.data.destination.trim(),
    preference: parsed.data.preference,
    options: modeledOptions,
    selectedRouteId: modeledOptions[0]?.id ?? null,
    assumptions: savedAssumptions,
    source: "simulated",
  }).returning();
  if (!row) {
    res.status(500).json({ error: "Journey plan could not be saved" });
    return;
  }

  const modes = parsed.data.modes?.length
    ? parsed.data.modes
    : ["walk", "transit", "car", "bicycle"];
  const providerModes: Record<string, GoogleTravelMode> = {
    walk: "WALK",
    transit: "TRANSIT",
    car: "DRIVE",
    bicycle: "BICYCLE",
  };
  const session = await createGoogleRoutesSession();
  const contextPoints = session.available ? await nearbyContextPoints() : [];
  const liveRoutes = new Map<
    string,
    { distanceKm: number; durationMinutes: number; nearbyContext: ReturnType<typeof matchNearbyRouteContext> }
  >();
  if (session.available) {
    const lookups = await Promise.all(
      modes.map(async (mode) => {
        const travelMode = providerModes[mode];
        if (!travelMode) return;
        const [route] = await session.computeRoutes(
          parsed.data.origin,
          parsed.data.destination,
          travelMode,
        );
        if (!route) return;
        liveRoutes.set(mode, {
          distanceKm: route.distanceKm,
          durationMinutes: route.durationMinutes,
          nearbyContext: matchNearbyRouteContext(route.encodedPolyline, contextPoints),
        });
      }),
    );
    void lookups;
  }
  const options = applyGoogleJourneyRoutes(
    modeledOptions,
    parsed.data.preference,
    liveRoutes,
    parsed.data,
  );
  const provider = routeProviderSummary(options);
  const selectedRouteId = options[0]?.id ?? row.selectedRouteId ?? "";
  const assumptions =
    `${provider.providerNotice} Only route distance and duration can be live provider values. ` +
    `Cost, emissions, transfers, and accessibility remain estimates.${accessibilityNote} ` +
    `Live Google Maps route results are not stored; this response is not cached.`;
  res.setHeader("Cache-Control", "no-store, private");
  res.status(201).json(PlanJourneyResponse.parse({
    ...journeyResponse(row),
    options,
    selectedRouteId,
    assumptions,
    ...provider,
  }));
});

router.patch("/journeys/:id", async (req, res): Promise<void> => {
  const params = UpdateJourneyParams.safeParse(req.params);
  const body = UpdateJourneyBody.safeParse(req.body);
  if (!params.success || !body.success) {
    res.status(400).json({ error: !params.success ? params.error.message : body.success ? "" : body.error.message });
    return;
  }
  const [current] = await db.select().from(journeysTable)
    .where(eq(journeysTable.id, params.data.id))
    .limit(1);
  if (!current) {
    res.status(404).json({ error: "Journey plan not found" });
    return;
  }
  if (!current.options.some((option) => option.id === body.data.selectedRouteId)) {
    res.status(400).json({ error: "Selected route is not part of this journey plan" });
    return;
  }
  const [row] = await db.update(journeysTable)
    .set({ selectedRouteId: body.data.selectedRouteId })
    .where(eq(journeysTable.id, params.data.id))
    .returning();
  if (!row) {
    res.status(404).json({ error: "Journey plan not found" });
    return;
  }
  res.json(UpdateJourneyResponse.parse(journeyResponse(row)));
});

function trafficObservationResponse(row: typeof trafficObservationsTable.$inferSelect): TrafficObservation {
  const safety = signalRecommendation(row.density, row.vehiclesPerMinute);
  return {
    id: row.id,
    intersection: row.intersection,
    latitude: row.latitude,
    longitude: row.longitude,
    density: row.density as TrafficObservation["density"],
    vehiclesPerMinute: row.vehiclesPerMinute,
    suggestedGreenSeconds: row.suggestedGreenSeconds,
    recommendation: row.recommendation,
    queueEstimateVehicles: safety.queueEstimateVehicles,
    signalSafetyPlan: safety.signalSafetyPlan,
    createdAt: row.createdAt,
    source: "simulated",
  };
}

router.get("/traffic", async (_req, res): Promise<void> => {
  const rows = await db.select().from(trafficObservationsTable).orderBy(desc(trafficObservationsTable.createdAt)).limit(40);
  const observations: TrafficObservation[] = rows.map(trafficObservationResponse);
  const total = rows.reduce((sum, row) => sum + row.vehiclesPerMinute, 0);
  const byDensity = rows.map((row) => densityScore[row.density] ?? 0);
  const index = byDensity.length ? Math.round(byDensity.reduce((a, b) => a + b, 0) / byDensity.length) : 0;
  const snapshot: TrafficSnapshot = {
    mode: "demonstration",
    label: "Simulated scenario data only; no live camera or computer-vision inference is connected",
    averageSpeedKph: rows.length ? Math.max(8, Math.round(46 - index * 0.34)) : 0,
    congestionLevel: rows[0]?.density as TrafficSnapshot["congestionLevel"] ?? "low",
    vehicleCounts: {
      cars: Math.round(total * 0.62),
      taxis: Math.round(total * 0.12),
      buses: Math.round(total * 0.08),
      trucks: Math.round(total * 0.09),
      motorcycles: Math.max(0, total - Math.round(total * 0.91)),
    },
    observations,
    trend: rows.slice().reverse().map((row, indexInTrend) => ({
      label: `${indexInTrend + 1}`,
      value: densityScore[row.density] ?? 0,
    })),
  };
  res.json(GetTrafficSnapshotResponse.parse(snapshot));
});

router.post("/traffic/simulate", async (req, res): Promise<void> => {
  const parsed = SimulateTrafficObservationBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const recommendation = signalRecommendation(parsed.data.density, parsed.data.vehiclesPerMinute);
  const [row] = await db.insert(trafficObservationsTable).values({
    ...parsed.data,
    suggestedGreenSeconds: recommendation.suggestedGreenSeconds,
    recommendation: recommendation.recommendation,
    source: "simulated",
  }).returning();
  if (!row) {
    res.status(500).json({ error: "Traffic scenario could not be saved" });
    return;
  }
  await db.insert(notificationsTable).values({
    title: `${parsed.data.density} traffic scenario added`,
    detail: `Signal advice for ${parsed.data.intersection} is for demonstration only.`,
    severity: parsed.data.density === "severe" ? "warning" : "info",
    source: "simulated",
  });
  res.status(201).json(SimulateTrafficObservationResponse.parse({
    ...trafficObservationResponse(row),
  }));
});

router.get("/incidents", async (_req, res): Promise<void> => {
  const rows = await db.select().from(incidentsTable).orderBy(desc(incidentsTable.detectedAt)).limit(100);
  res.json(ListIncidentsResponse.parse(rows.map(incidentResponse)));
});

router.post("/incidents", async (req, res): Promise<void> => {
  const parsed = CreateIncidentBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const responseCategory = recommendedIncidentResponseCategory(parsed.data.eventType);
  const [row] = await db.insert(incidentsTable).values({
    ...parsed.data,
    responseCategory,
    verificationStatus: "unverified",
    status: "new",
    recommendedResponse: incidentResponseText[responseCategory] ?? incidentResponseText["traffic-authority"]!,
    source: "simulated",
  }).returning();
  if (!row) {
    res.status(500).json({ error: "Incident record could not be saved" });
    return;
  }
  await db.insert(notificationsTable).values({
    title: `Simulated ${parsed.data.eventType.replaceAll("-", " ")} event`,
    detail: `${parsed.data.location} · ${parsed.data.severity} severity. No emergency service was contacted.`,
    severity: severityToNotification[parsed.data.severity] ?? "warning",
    source: "simulated",
  });
  res.status(201).json(CreateIncidentResponse.parse(incidentResponse(row)));
});

router.patch("/incidents/:id", async (req, res): Promise<void> => {
  const params = UpdateIncidentParams.safeParse(req.params);
  const body = UpdateIncidentBody.safeParse(req.body);
  if (!params.success || !body.success) {
    res.status(400).json({ error: !params.success ? params.error.message : body.success ? "" : body.error.message });
    return;
  }
  if (Object.keys(body.data).length === 0) {
    res.status(400).json({ error: "Provide a status or verification update" });
    return;
  }
  const [row] = await db.update(incidentsTable)
    .set({ ...body.data, updatedAt: new Date() })
    .where(eq(incidentsTable.id, params.data.id))
    .returning();
  if (!row) {
    res.status(404).json({ error: "Incident not found" });
    return;
  }
  res.json(UpdateIncidentResponse.parse(incidentResponse(row)));
});

router.get("/driver-events", async (_req, res): Promise<void> => {
  const rows = await db.select().from(driverEventsTable).orderBy(desc(driverEventsTable.occurredAt)).limit(100);
  res.json(ListDriverEventsResponse.parse(rows.map(driverEventResponse)));
});

router.get("/driver-sessions", async (_req, res): Promise<void> => {
  const rows = await db.select().from(driverSessionsTable).orderBy(desc(driverSessionsTable.startedAt)).limit(50);
  res.json(ListDriverSessionsResponse.parse(rows.map(driverSessionResponse)));
});

router.post("/driver-sessions", async (req, res): Promise<void> => {
  const parsed = CreateDriverSessionBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [active] = await db.select().from(driverSessionsTable).where(eq(driverSessionsTable.status, "active")).limit(1);
  if (active) {
    res.status(409).json({ error: "A demonstration driving session is already active" });
    return;
  }
  const [row] = await db.insert(driverSessionsTable).values({
    label: parsed.data.label.trim(),
    status: "active",
    eventCount: 0,
    source: "simulated",
  }).returning();
  if (!row) {
    res.status(500).json({ error: "Driving session could not be started" });
    return;
  }
  await db.insert(notificationsTable).values({
    title: "Simulated driving session started",
    detail: `${row.label} is a local demonstration workflow; device sensors are not being read.`,
    severity: "info",
    source: "simulated",
  });
  res.status(201).json(CreateDriverSessionResponse.parse(driverSessionResponse(row)));
});

router.patch("/driver-sessions/:id", async (req, res): Promise<void> => {
  const params = UpdateDriverSessionParams.safeParse(req.params);
  const body = UpdateDriverSessionBody.safeParse(req.body);
  if (!params.success || !body.success) {
    res.status(400).json({ error: !params.success ? params.error.message : body.success ? "" : body.error.message });
    return;
  }
  const [row] = await db.update(driverSessionsTable)
    .set({ status: body.data.status, endedAt: new Date() })
    .where(and(eq(driverSessionsTable.id, params.data.id), eq(driverSessionsTable.status, "active")))
    .returning();
  if (!row) {
    res.status(404).json({ error: "Active driving session not found" });
    return;
  }
  await db.insert(notificationsTable).values({
    title: "Simulated driving session completed",
    detail: `${row.label} ended with ${row.eventCount} recorded demonstration events. No GPS distance was collected.`,
    severity: "info",
    source: "simulated",
  });
  res.json(UpdateDriverSessionResponse.parse(driverSessionResponse(row)));
});

router.post("/driver-events", async (req, res): Promise<void> => {
  const parsed = CreateDriverEventBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  if (parsed.data.sessionId) {
    const [activeSession] = await db.select().from(driverSessionsTable)
      .where(and(eq(driverSessionsTable.id, parsed.data.sessionId), eq(driverSessionsTable.status, "active")))
      .limit(1);
    if (!activeSession) {
      res.status(409).json({ error: "Choose an active simulated driving session for this event" });
      return;
    }
  }
  const [row] = await db.insert(driverEventsTable).values({
    ...parsed.data,
    source: "simulated",
  }).returning();
  if (!row) {
    res.status(500).json({ error: "Driver event could not be saved" });
    return;
  }
  if (row.sessionId !== null) {
    await db.update(driverSessionsTable)
      .set({ eventCount: sql`${driverSessionsTable.eventCount} + 1` })
      .where(eq(driverSessionsTable.id, row.sessionId));
  }
  await db.insert(notificationsTable).values({
    title: `Simulated ${parsed.data.eventType.replaceAll("-", " ")} event`,
    detail: `${parsed.data.location} · ${parsed.data.severity} severity. No phone sensors are being read.`,
    severity: parsed.data.severity === "high" ? "warning" : "info",
    source: "simulated",
  });
  res.status(201).json(CreateDriverEventResponse.parse(driverEventResponse(row)));
});

router.get("/road-reports", async (_req, res): Promise<void> => {
  const rows = await db.select().from(roadReportsTable).orderBy(desc(roadReportsTable.reportedAt)).limit(100);
  res.json(ListRoadReportsResponse.parse(rows.map(roadReportResponse)));
});

router.post("/road-reports", async (req, res): Promise<void> => {
  const parsed = CreateRoadReportBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  if (parsed.data.source === "simulated") {
    const duplicateCutoff = new Date(Date.now() - 60_000);
    const [duplicate] = await db.select({ id: roadReportsTable.id }).from(roadReportsTable).where(and(
      eq(roadReportsTable.issueType, parsed.data.issueType),
      eq(roadReportsTable.source, "simulated"),
      eq(roadReportsTable.verificationStatus, "unverified"),
      gte(roadReportsTable.reportedAt, duplicateCutoff),
      sql`lower(trim(${roadReportsTable.location})) = ${parsed.data.location.trim().toLowerCase()}`,
      sql`abs(${roadReportsTable.latitude} - ${parsed.data.latitude}) < 0.0001`,
      sql`abs(${roadReportsTable.longitude} - ${parsed.data.longitude}) < 0.0001`,
    )).limit(1);
    if (duplicate) {
      res.status(409).json({
        error: "Possible duplicate simulated road-impact report suppressed for this location.",
        duplicateId: duplicate.id,
      });
      return;
    }
  }
  const [row] = await db.insert(roadReportsTable).values({
    ...parsed.data,
    supportingObservations: 1,
    verificationStatus: "unverified",
    maintenancePriority: calculateMaintenancePriority(parsed.data.severity, 1),
    maintenanceStatus: "reported",
  }).returning();
  if (!row) {
    res.status(500).json({ error: "Road report could not be saved" });
    return;
  }
  await db.insert(notificationsTable).values({
    title: `Road report: ${parsed.data.issueType.replaceAll("-", " ")}`,
    detail: `${parsed.data.location} · one unverified observation`,
    severity: parsed.data.severity === "high" ? "warning" : "info",
    source: parsed.data.source === "simulated" ? "simulated" : "demonstration",
  });
  res.status(201).json(CreateRoadReportResponse.parse(roadReportResponse(row)));
});

router.patch("/road-reports/:id", async (req, res): Promise<void> => {
  const params = UpdateRoadReportParams.safeParse(req.params);
  const body = UpdateRoadReportBody.safeParse(req.body);
  if (!params.success || !body.success) {
    res.status(400).json({ error: !params.success ? params.error.message : body.success ? "" : body.error.message });
    return;
  }
  if (Object.keys(body.data).length === 0) {
    res.status(400).json({ error: "Provide a verification, maintenance, or observation update" });
    return;
  }
  const current = await db.select().from(roadReportsTable).where(eq(roadReportsTable.id, params.data.id)).limit(1);
  if (!current[0]) {
    res.status(404).json({ error: "Road report not found" });
    return;
  }
  const nextObservations = body.data.supportingObservations ?? current[0].supportingObservations;
  const nextSeverity = current[0].severity;
  const [row] = await db.update(roadReportsTable)
    .set({
      ...body.data,
      maintenancePriority: calculateMaintenancePriority(nextSeverity, nextObservations),
      updatedAt: new Date(),
    })
    .where(eq(roadReportsTable.id, params.data.id))
    .returning();
  if (!row) {
    res.status(404).json({ error: "Road report not found" });
    return;
  }
  res.json(UpdateRoadReportResponse.parse(roadReportResponse(row)));
});

router.get("/vehicles", async (_req, res): Promise<void> => {
  const rows = await db.select().from(vehiclesTable).orderBy(desc(vehiclesTable.addedAt)).limit(100);
  res.json(ListVehiclesResponse.parse(rows.map(vehicleResponse)));
});

router.post("/vehicles", async (req, res): Promise<void> => {
  const parsed = CreateVehicleBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [row] = await db.insert(vehiclesTable).values(parsed.data).returning();
  if (!row) {
    res.status(500).json({ error: "Vehicle could not be saved" });
    return;
  }
  res.status(201).json(CreateVehicleResponse.parse(vehicleResponse(row)));
});

router.patch("/vehicles/:id", async (req, res): Promise<void> => {
  const params = UpdateVehicleParams.safeParse(req.params);
  const body = UpdateVehicleBody.safeParse(req.body);
  if (!params.success || !body.success) {
    res.status(400).json({ error: !params.success ? params.error.message : body.success ? "" : body.error.message });
    return;
  }
  if (Object.keys(body.data).length === 0) {
    res.status(400).json({ error: "Provide vehicle fields to update" });
    return;
  }
  const [row] = await db.update(vehiclesTable)
    .set({ ...body.data, updatedAt: new Date() })
    .where(eq(vehiclesTable.id, params.data.id))
    .returning();
  if (!row) {
    res.status(404).json({ error: "Vehicle not found" });
    return;
  }
  res.json(UpdateVehicleResponse.parse(vehicleResponse(row)));
});

router.get("/fleet/operations", async (_req, res): Promise<void> => {
  const rows = await db.select().from(fleetOperationsTable)
    .orderBy(desc(fleetOperationsTable.createdAt))
    .limit(50);
  const operations = rows.map((row) => ({
    id: row.id,
    vehicleId: row.vehicleId,
    origin: row.origin,
    destination: row.destination,
    options: row.options.map((route) => ({
      ...route,
      roadSuitability: route.safetyAssessment?.status === "rejected" ? "unsuitable" as const : "caution" as const,
      restrictions: route.restrictions.length
        ? route.restrictions
        : ["Road-network suitability and authority restrictions are not verified in this demonstration."],
      source: "simulated",
      distanceSource: "modeled",
      durationSource: "modeled",
      fuelSource: "modeled",
      roadSuitabilitySource: "unverified",
      nearbyContext: [],
      explanation: savedModeledExplanation(route.explanation),
    })),
    recommendedRouteId: row.recommendedRouteId,
    selectedRouteId: row.options.some((route) => route.id === row.selectedRouteId)
      ? row.selectedRouteId!
      : row.recommendedRouteId,
    recommendedReason: row.recommendedReason,
    assumptions:
      "Saved history contains modeled route values and explicitly labeled road-profile examples only. It is not verified against a physical road network; unmatched traffic and reports are not used.",
    createdAt: row.createdAt,
    source: "simulated",
    providerStatus: "not-refreshed",
    providerNotice:
      "This saved record contains only the demonstration scenario. Google Maps data is returned only for the current request and is not retained.",
  }));
  res.json(ListFleetOperationsResponse.parse(operations));
});

router.post("/fleet/optimize", async (req, res): Promise<void> => {
  const parsed = OptimizeFleetRouteBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [vehicle] = await db.select().from(vehiclesTable).where(eq(vehiclesTable.id, parsed.data.vehicleId)).limit(1);
  if (!vehicle) {
    res.status(404).json({ error: "Vehicle not found; add or select a vehicle first" });
    return;
  }
  const modeled = calculateFleetRoutes(parsed.data, vehicle);
  const [row] = await db.insert(fleetOperationsTable).values({
    vehicleId: vehicle.id,
    origin: parsed.data.origin.trim(),
    destination: parsed.data.destination.trim(),
    options: modeled.options,
    recommendedRouteId: modeled.recommendedRouteId,
    selectedRouteId: modeled.recommendedRouteId,
    recommendedReason: modeled.recommendedReason,
    assumptions:
      "Saved history stores modeled route values only. Unmatched traffic and road reports do not affect the estimate.",
    source: "simulated",
  }).returning();
  if (!row) {
    res.status(500).json({ error: "Fleet route scenario could not be saved" });
    return;
  }

  const session = await createGoogleRoutesSession();
  const contextPoints = session.available ? await nearbyContextPoints() : [];
  const providerRoutes = session.available
    ? await session.computeRoutes(
        parsed.data.origin,
        parsed.data.destination,
        "DRIVE",
        true,
      )
    : [];
  const liveFleet = applyGoogleFleetRoutes(
    providerRoutes.map((route) => ({
      distanceKm: route.distanceKm,
      durationMinutes: route.durationMinutes,
      nearbyContext: matchNearbyRouteContext(route.encodedPolyline, contextPoints),
    })),
    vehicle,
  );
  const options = liveFleet?.options ?? modeled.options;
  const provider = routeProviderSummary(options);
  const recommendedRouteId = liveFleet?.recommendedRouteId ?? modeled.recommendedRouteId;
  const recommendedReason = liveFleet?.recommendedReason ?? modeled.recommendedReason;
  const assumptions =
    `${provider.providerNotice} Fuel remains modeled from the vehicle's entered consumption and cargo. ` +
    `Road suitability is unverified; nearby local traffic and user reports are spatial context only. ` +
    `Live Google Maps route results are not stored or cached.`;
  res.setHeader("Cache-Control", "no-store, private");
  res.status(201).json(OptimizeFleetRouteResponse.parse({
    id: row.id,
    vehicleId: row.vehicleId,
    origin: row.origin,
    destination: row.destination,
    options,
    recommendedRouteId,
    selectedRouteId: recommendedRouteId,
    recommendedReason,
    assumptions,
    createdAt: row.createdAt,
    ...provider,
  }));
});

router.patch("/fleet/operations/:id", async (req, res): Promise<void> => {
  const params = UpdateFleetOperationParams.safeParse(req.params);
  const body = UpdateFleetOperationBody.safeParse(req.body);
  if (!params.success || !body.success) {
    res.status(400).json({ error: !params.success ? params.error.message : body.success ? "" : body.error.message });
    return;
  }
  const [current] = await db.select().from(fleetOperationsTable)
    .where(eq(fleetOperationsTable.id, params.data.id))
    .limit(1);
  if (!current) {
    res.status(404).json({ error: "Fleet comparison not found" });
    return;
  }
  const selectedRoute = current.options.find((route) => route.id === body.data.selectedRouteId);
  if (!selectedRoute) {
    res.status(400).json({ error: "Selected route is not part of this fleet comparison" });
    return;
  }
  if (selectedRoute.safetyAssessment?.status === "rejected") {
    res.status(400).json({ error: "A route that fails a mandatory demonstration restriction cannot be selected" });
    return;
  }
  const [vehicle] = await db.select().from(vehiclesTable).where(eq(vehiclesTable.id, current.vehicleId)).limit(1);
  if ((vehicle?.vehicleType === "fuel-truck" || vehicle?.vehicleType === "heavy-truck") &&
      selectedRoute.safetyAssessment?.status !== "scenario-compatible") {
    res.status(409).json({ error: "A heavy or hazardous-cargo route cannot be selected without route-specific access evidence" });
    return;
  }
  const [row] = await db.update(fleetOperationsTable)
    .set({ selectedRouteId: body.data.selectedRouteId })
    .where(eq(fleetOperationsTable.id, params.data.id))
    .returning();
  if (!row) {
    res.status(404).json({ error: "Fleet comparison not found" });
    return;
  }
  res.json(UpdateFleetOperationResponse.parse({
    id: row.id,
    vehicleId: row.vehicleId,
    origin: row.origin,
    destination: row.destination,
    options: row.options.map((route) => ({
      ...route,
      roadSuitability: route.safetyAssessment?.status === "rejected" ? "unsuitable" as const : "caution" as const,
      restrictions: route.restrictions.length
        ? route.restrictions
        : ["Road-network suitability and authority restrictions are not verified in this demonstration."],
      source: "simulated",
      distanceSource: "modeled",
      durationSource: "modeled",
      fuelSource: "modeled",
      roadSuitabilitySource: "unverified",
      nearbyContext: [],
      explanation: savedModeledExplanation(route.explanation),
    })),
    recommendedRouteId: row.recommendedRouteId,
    selectedRouteId: row.selectedRouteId ?? row.recommendedRouteId,
    recommendedReason: row.recommendedReason,
    assumptions:
      "Saved history contains modeled distance, time, and fuel only. Unmatched traffic and road reports are not used; live Google Maps results are not stored.",
    createdAt: row.createdAt,
    source: "simulated",
    providerStatus: "not-refreshed",
    providerNotice:
      "This saved record contains only the demonstration scenario. Google Maps data is returned only for the current request and is not retained.",
  }));
});

router.get("/notifications", async (_req, res): Promise<void> => {
  const rows = await db.select().from(notificationsTable).orderBy(desc(notificationsTable.occurredAt)).limit(50);
  res.json(ListNotificationsResponse.parse(rows.map(notificationResponse)));
});

router.get("/_internal/health", async (_req, res): Promise<void> => {
  res.sendStatus(204);
});

export default router;
