import type { FleetRoute, JourneyOption, JourneyInput, FleetOptimizationInput } from "@workspace/api-zod";
import type { RouteContextNotice } from "@workspace/api-zod";

const round = (value: number, digits = 1): number => {
  const factor = 10 ** digits;
  return Math.round(value * factor) / factor;
};

/** Repeatable fallback values for requests that have no live route result. */
const scenarioDistance = (origin: string, destination: string): number =>
  6 + ((origin.trim().length * 11 + destination.trim().length * 7) % 19);

export interface RouteContextPoint {
  id: number;
  kind: "traffic" | "road-report";
  label: string;
  detail: string;
  source: "simulated" | "user-report";
  latitude: number;
  longitude: number;
  radiusMeters: number;
}

export const journeyScenarioDefaults = {
  emissionFactorsKgPerKm: { walk: 0, transit: 1.1, car: 0.21, bicycle: 0 },
  occupancyByMode: { walk: 1, transit: 24, car: 1.5, bicycle: 1 },
} as const;

type JourneySegment = NonNullable<JourneyOption["segments"]>[number];
type JourneyMode = "walk" | "transit" | "car" | "bicycle";

function buildJourneySegment(
  input: JourneyInput,
  mode: JourneyMode,
  distanceKm: number,
  durationMinutes: number,
  costEstimate: number,
): JourneySegment {
  const factor =
    input.emissionFactorsKgPerKm?.[mode] ?? journeyScenarioDefaults.emissionFactorsKgPerKm[mode];
  const occupancy =
    input.occupancyByMode?.[mode] ?? journeyScenarioDefaults.occupancyByMode[mode];
  return {
    mode,
    distanceKm: round(distanceKm),
    durationMinutes,
    costEstimate: round(costEstimate, 2),
    emissionsFactorKgPerVehicleKm: factor,
    occupancy,
    emissionsKg: round((distanceKm * factor) / occupancy, 3),
  };
}

interface RoutePoint {
  latitude: number;
  longitude: number;
}

function decodePolyline(encoded: string): RoutePoint[] {
  const points: RoutePoint[] = [];
  let index = 0;
  let latitude = 0;
  let longitude = 0;

  while (index < encoded.length) {
    let result = 0;
    let shift = 0;
    let byte: number;
    do {
      if (index >= encoded.length) return points;
      byte = encoded.charCodeAt(index++) - 63;
      result |= (byte & 0x1f) << shift;
      shift += 5;
    } while (byte >= 0x20);
    latitude += result & 1 ? ~(result >> 1) : result >> 1;

    result = 0;
    shift = 0;
    do {
      if (index >= encoded.length) return points;
      byte = encoded.charCodeAt(index++) - 63;
      result |= (byte & 0x1f) << shift;
      shift += 5;
    } while (byte >= 0x20);
    longitude += result & 1 ? ~(result >> 1) : result >> 1;
    points.push({ latitude: latitude / 1e5, longitude: longitude / 1e5 });
  }
  return points;
}

function distanceMeters(a: RoutePoint, b: RoutePoint): number {
  const radians = (degrees: number) => (degrees * Math.PI) / 180;
  const earthRadius = 6_371_000;
  const latitudeDelta = radians(b.latitude - a.latitude);
  const longitudeDelta = radians(b.longitude - a.longitude);
  const firstLatitude = radians(a.latitude);
  const secondLatitude = radians(b.latitude);
  const haversine =
    Math.sin(latitudeDelta / 2) ** 2 +
    Math.cos(firstLatitude) *
      Math.cos(secondLatitude) *
      Math.sin(longitudeDelta / 2) ** 2;
  return earthRadius * 2 * Math.atan2(Math.sqrt(haversine), Math.sqrt(1 - haversine));
}

export function matchNearbyRouteContext(
  encodedPolyline: string,
  contextPoints: RouteContextPoint[],
): RouteContextNotice[] {
  const routePoints = decodePolyline(encodedPolyline);
  if (routePoints.length < 2) return [];

  return contextPoints
    .map((point) => {
      let nearestMeters = Number.POSITIVE_INFINITY;
      for (const routePoint of routePoints) {
        nearestMeters = Math.min(
          nearestMeters,
          distanceMeters(routePoint, point),
        );
        if (nearestMeters === 0) break;
      }
      return { point, nearestMeters };
    })
    .filter(({ point, nearestMeters }) => nearestMeters <= point.radiusMeters)
    .sort((a, b) => a.nearestMeters - b.nearestMeters)
    .slice(0, 8)
    .map(({ point, nearestMeters }) => ({
      id: point.id,
      kind: point.kind,
      label: point.label,
      detail: point.detail,
      source: point.source,
      distanceMeters: Math.round(nearestMeters),
      influencesScore: false,
    }));
}

export const calculateJourneyOptions = (input: JourneyInput): JourneyOption[] => {
  const distanceKm = scenarioDistance(input.origin, input.destination);
  const availableModes = input.modes?.length
    ? new Set(input.modes)
    : new Set(["walk", "transit", "car", "bicycle", "transit-walk"]);

  const makeOption = (
    id: string,
    label: string,
    mode: string,
    segments: JourneySegment[],
    transfers: number,
    explanation: string,
  ): JourneyOption => ({
    id,
    label,
    mode,
    durationMinutes: segments.reduce((sum, segment) => sum + segment.durationMinutes, 0),
    distanceKm: round(segments.reduce((sum, segment) => sum + segment.distanceKm, 0)),
    costEstimate: round(segments.reduce((sum, segment) => sum + segment.costEstimate, 0), 2),
    emissionsKg: round(segments.reduce((sum, segment) => sum + segment.emissionsKg, 0), 3),
    transfers,
    explanation,
    source: "simulated",
    distanceSource: "modeled",
    durationSource: "modeled",
    costSource: "modeled",
    emissionsSource: "modeled",
    transfersSource: "modeled",
    nearbyContext: [],
    segments,
  });

  const walkKm = distanceKm;
  const transitKm = distanceKm * 1.08;
  const carKm = distanceKm * 1.12;
  const bicycleKm = distanceKm * 1.04;
  const combinationKm = distanceKm * 1.1;
  const transitWalkKm = combinationKm * 0.75;
  const walkConnectorKm = combinationKm - transitWalkKm;
  const candidates: JourneyOption[] = [
    makeOption("walk", "Walk", "Walking", [
      buildJourneySegment(input, "walk", walkKm, Math.round((walkKm / 4.4) * 60), 0),
    ], 0, "Illustrative walking speed; direct operational emissions only, with no routing or accessibility data connected."),
    makeOption("transit", "Public transport", "Public transport", [
      buildJourneySegment(input, "transit", transitKm, Math.round((transitKm / 19) * 60 + 12), 0.55 + transitKm * 0.13),
    ], 1, "Illustrative transit speed, one assumed transfer, and unitless demonstration cost."),
    makeOption("car", "Private car", "Private car", [
      buildJourneySegment(input, "car", carKm, Math.round((carKm / 31) * 60 + 5), carKm * 0.22),
    ], 0, "Illustrative urban driving speed and unitless demonstration operating cost."),
    makeOption("bicycle", "Bicycle", "Bicycle", [
      buildJourneySegment(input, "bicycle", bicycleKm, Math.round((bicycleKm / 15) * 60), 0),
    ], 0, "Illustrative cycling speed; cycle-lane and terrain data are not connected."),
    makeOption("transit-walk", "Transit + walking", "Public transport + walking", [
      buildJourneySegment(input, "transit", transitWalkKm, Math.round((transitWalkKm / 19) * 60 + 8), 0.55 + transitWalkKm * 0.13),
      buildJourneySegment(input, "walk", walkConnectorKm, Math.round((walkConnectorKm / 4.4) * 60), 0),
    ], 1, "Modeled combination with a 75% transit / 25% walking distance split and one assumed transfer; split is a demonstration input."),
  ].filter((option) => availableModes.has(option.id));

  if (input.accessibilityRequired) {
    for (const option of candidates) {
      option.explanation += " Accessibility attributes are not connected or verified; confirm access needs with the provider.";
    }
  }

  const sorters: Record<JourneyInput["preference"], (a: JourneyOption, b: JourneyOption) => number> = {
    balanced: (a, b) =>
      a.durationMinutes * 0.4 + a.costEstimate * 9 + a.emissionsKg * 7 -
      (b.durationMinutes * 0.4 + b.costEstimate * 9 + b.emissionsKg * 7),
    fastest: (a, b) => a.durationMinutes - b.durationMinutes,
    "lowest-cost": (a, b) => a.costEstimate - b.costEstimate,
    "lowest-carbon": (a, b) => a.emissionsKg - b.emissionsKg,
  };
  return candidates.sort(sorters[input.preference]);
};

export function applyGoogleJourneyRoutes(
  options: JourneyOption[],
  preference: JourneyInput["preference"],
  routes: Map<string, { distanceKm: number; durationMinutes: number; nearbyContext: RouteContextNotice[] }>,
  input: JourneyInput,
): JourneyOption[] {
  const updated = options.map((option): JourneyOption => {
    const route = routes.get(option.id);
    if (!route) return option;
    const distanceKm = round(route.distanceKm);
    const costEstimate =
      option.id === "transit"
        ? round(0.55 + distanceKm * 0.13, 2)
        : option.id === "car"
          ? round(distanceKm * 0.22, 2)
          : 0;
    const mode = option.id as JourneyMode;
    const segment = buildJourneySegment(
      input,
      mode,
      distanceKm,
      route.durationMinutes,
      costEstimate,
    );
    return {
      ...option,
      distanceKm,
      durationMinutes: route.durationMinutes,
      costEstimate,
      emissionsKg: segment.emissionsKg,
      source: "google-maps",
      distanceSource: "google-maps",
      durationSource: "google-maps",
      costSource: "modeled",
      emissionsSource: "modeled",
      transfersSource: "modeled",
      nearbyContext: route.nearbyContext,
      segments: [segment],
      explanation:
        `Route distance and duration from Google Maps. Cost, emissions, and transfer count remain modeled; ` +
        `fare, accessibility, and service coverage are not guaranteed.${route.nearbyContext.length ? " Nearby local observations are shown as context only and do not alter this route time." : ""}`,
    };
  });
  const sorters: Record<JourneyInput["preference"], (a: JourneyOption, b: JourneyOption) => number> = {
    balanced: (a, b) =>
      a.durationMinutes * 0.4 + a.costEstimate * 9 + a.emissionsKg * 7 -
      (b.durationMinutes * 0.4 + b.costEstimate * 9 + b.emissionsKg * 7),
    fastest: (a, b) => a.durationMinutes - b.durationMinutes,
    "lowest-cost": (a, b) => a.costEstimate - b.costEstimate,
    "lowest-carbon": (a, b) => a.emissionsKg - b.emissionsKg,
  };
  return updated.sort(sorters[preference]);
}

export const calculateFleetRoutes = (
  input: FleetOptimizationInput,
  vehicle: { vehicleType: string; cargoWeightKg: number; fuelLitersPer100Km: number },
): { options: FleetRoute[]; recommendedRouteId: string; recommendedReason: string } => {
  const baseDistance = scenarioDistance(input.origin, input.destination);
  const isHeavyVehicle = vehicle.vehicleType === "heavy-truck" || vehicle.vehicleType === "fuel-truck";
  const carriesHazardousCargo = vehicle.vehicleType === "fuel-truck";
  const cargoFactor = Math.max(1, 1 + vehicle.cargoWeightKg / 18000);
  const suitabilityWarning = isHeavyVehicle
    ? "Heavy-vehicle height, weight, and road restrictions are not verified in this demonstration."
    : "Road-network suitability and authority restrictions are not verified in this demonstration.";
  const demoProfiles = {
    direct: { roadWidthMeters: 3.2, roadCondition: "poor" as const, residentialExposure: "high" as const, hazardousCargoPermitted: false, maximumCargoKg: 12_000 },
    arterial: { roadWidthMeters: 4.5, roadCondition: "good" as const, residentialExposure: "moderate" as const, hazardousCargoPermitted: true, maximumCargoKg: 28_000 },
    "low-stress": { roadWidthMeters: 5.2, roadCondition: "good" as const, residentialExposure: "low" as const, hazardousCargoPermitted: true, maximumCargoKg: 40_000 },
  };
  const safetyAssessment = (id: keyof typeof demoProfiles): NonNullable<FleetRoute["safetyAssessment"]> => {
    const profile = demoProfiles[id];
    const violations: string[] = [];
    if (isHeavyVehicle && profile.roadWidthMeters < 3.5) violations.push("sample road width is below the configured heavy-vehicle minimum");
    if (vehicle.cargoWeightKg > profile.maximumCargoKg) violations.push("cargo exceeds this sample route's configured capacity");
    if (carriesHazardousCargo && !profile.hazardousCargoPermitted) violations.push("sample profile prohibits hazardous cargo");
    return {
      status: violations.length ? "rejected" : "scenario-compatible",
      source: "simulated",
      roadWidthMeters: profile.roadWidthMeters,
      roadCondition: profile.roadCondition,
      residentialExposure: profile.residentialExposure,
      hazardousCargoPermitted: profile.hazardousCargoPermitted,
      explanation: violations.length
        ? `Rejected by demonstration rule: ${violations.join("; ")}.`
        : "Passes the editable demonstration profile only; no physical road or authority restriction has been verified.",
    };
  };
  const routes: FleetRoute[] = [
    {
      id: "direct",
      label: "Direct urban corridor",
      distanceKm: round(baseDistance * 0.9),
      durationMinutes: Math.round(baseDistance * 2.2),
      estimatedFuelLiters: round((baseDistance * 0.9 * vehicle.fuelLitersPer100Km * cargoFactor) / 100),
      roadSuitability: "caution",
      restrictions: [suitabilityWarning],
      score: 0,
      explanation: "Shortest illustrative path; sample road attributes are not mapped to a real road.",
      source: "simulated",
      distanceSource: "modeled",
      durationSource: "modeled",
      fuelSource: "modeled",
      roadSuitabilitySource: "unverified",
      nearbyContext: [],
      safetyAssessment: safetyAssessment("direct"),
    },
    {
      id: "arterial",
      label: "Arterial road option",
      distanceKm: round(baseDistance * 1.14),
      durationMinutes: Math.round(baseDistance * 2.55),
      estimatedFuelLiters: round((baseDistance * 1.14 * vehicle.fuelLitersPer100Km * cargoFactor * 0.94) / 100),
      roadSuitability: "caution",
      restrictions: [suitabilityWarning],
      score: 0,
      explanation: "Longer illustrative route with a modest fuel-efficiency assumption and no verified restriction data.",
      source: "simulated",
      distanceSource: "modeled",
      durationSource: "modeled",
      fuelSource: "modeled",
      roadSuitabilitySource: "unverified",
      nearbyContext: [],
      safetyAssessment: safetyAssessment("arterial"),
    },
    {
      id: "low-stress",
      label: "Lower-stress route",
      distanceKm: round(baseDistance * 1.24),
      durationMinutes: Math.round(baseDistance * 2.95),
      estimatedFuelLiters: round((baseDistance * 1.24 * vehicle.fuelLitersPer100Km * cargoFactor * 0.91) / 100),
      roadSuitability: "caution",
      restrictions: [suitabilityWarning],
      score: 0,
      explanation: "Lower speed and fewer assumed conflicts; the route geometry is a scenario, not a validated road path.",
      source: "simulated",
      distanceSource: "modeled",
      durationSource: "modeled",
      fuelSource: "modeled",
      roadSuitabilitySource: "unverified",
      nearbyContext: [],
      safetyAssessment: safetyAssessment("low-stress"),
    },
  ];

  for (const route of routes) {
    if (route.safetyAssessment?.status === "rejected") route.roadSuitability = "unsuitable";
    const profilePenalty =
      route.safetyAssessment?.roadCondition === "poor" ? 35 :
        route.safetyAssessment?.residentialExposure === "high" && carriesHazardousCargo ? 30 : 0;
    route.score = round(route.durationMinutes * 0.42 + route.estimatedFuelLiters * 5 + 24 + profilePenalty, 2);
  }
  const eligible = routes.filter((route) => route.safetyAssessment?.status !== "rejected");
  const recommended = [...eligible].sort((a, b) => a.score - b.score)[0];
  const recommendedReason = recommended
    ? `Lowest combined demonstration score among ${eligible.length} routes that pass the sample vehicle, cargo, and road-profile constraints. These profiles are not verified against a real road network.`
    : "No candidate passes the demonstration vehicle and cargo restrictions; no route is recommended.";
  return { options: routes, recommendedRouteId: recommended?.id ?? "", recommendedReason };
};

export function applyGoogleFleetRoutes(
  routes: Array<{ distanceKm: number; durationMinutes: number; nearbyContext: RouteContextNotice[] }>,
  vehicle: { vehicleType: string; cargoWeightKg: number; fuelLitersPer100Km: number },
): { options: FleetRoute[]; recommendedRouteId: string; recommendedReason: string } | null {
  if (!routes.length) return null;
  const ids = ["direct", "arterial", "low-stress"];
  const cargoFactor = Math.max(1, 1 + vehicle.cargoWeightKg / 18_000);
  const suitabilityWarning =
    "Road-network suitability and authority restrictions are not verified; nearby local reports are context only.";
  const options = routes.slice(0, 3).map((route, index): FleetRoute => {
    const id = ids[index]!;
    const estimatedFuelLiters = round(
      (route.distanceKm * vehicle.fuelLitersPer100Km * cargoFactor) / 100,
    );
    return {
      id,
      label: `Google Maps option ${index + 1}`,
      distanceKm: round(route.distanceKm),
      durationMinutes: route.durationMinutes,
      estimatedFuelLiters,
      roadSuitability: "caution",
      restrictions: [suitabilityWarning],
      score: round(route.durationMinutes * 0.42 + estimatedFuelLiters * 5 + 24, 2),
      explanation:
        "Route distance and duration come from Google Maps. Fuel is modeled from the entered vehicle rate and cargo; road restrictions remain unverified.",
      source: "google-maps",
      distanceSource: "google-maps",
      durationSource: "google-maps",
      fuelSource: "modeled",
      roadSuitabilitySource: "unverified",
      nearbyContext: route.nearbyContext,
      safetyAssessment: {
        status: "unverified",
        source: "unavailable",
        roadWidthMeters: null,
        roadCondition: "unknown",
        residentialExposure: "unknown",
        hazardousCargoPermitted: null,
        explanation: "Google Maps route geometry does not verify vehicle restrictions, road width, condition, or hazardous-cargo access.",
      },
    };
  });
  const carriesHazardousCargo = vehicle.vehicleType === "fuel-truck";
  const recommended = carriesHazardousCargo
    ? undefined
    : [...options].sort((a, b) => a.score - b.score)[0];
  return {
    options,
    recommendedRouteId: recommended?.id ?? "",
    recommendedReason: carriesHazardousCargo
      ? "No route is approved for hazardous cargo because authority restrictions and route-specific access data are not connected."
      : "Lowest combined Google Maps travel-time and modeled fuel score; road suitability is unverified.",
  };
}

export const signalDemoPolicy = {
  minimumGreenSeconds: 10,
  maximumGreenSeconds: 60,
  yellowSeconds: 3,
  allRedSeconds: 2,
  pedestrianWalkSeconds: 7,
  pedestrianClearanceSeconds: 8,
} as const;

export function recommendedIncidentResponseCategory(eventType: string):
  "traffic-authority" | "ambulance" | "fire-service" | "road-maintenance" {
  if (eventType === "medical-emergency") return "ambulance";
  if (eventType === "fire") return "fire-service";
  if (eventType === "road-hazard") return "road-maintenance";
  return "traffic-authority";
}

export const DRIVER_WARNING_COOLDOWN_SECONDS = 30;

export function assessSpeedWarning(speedKph: number, thresholdKph: number) {
  const exceedsThreshold = speedKph > thresholdKph;
  return {
    exceedsThreshold,
    severity: exceedsThreshold && speedKph - thresholdKph >= 20 ? "high" as const : exceedsThreshold ? "moderate" as const : "low" as const,
    message: exceedsThreshold
      ? `Simulation: speed is ${Math.round(speedKph - thresholdKph)} km/h above the configured ${thresholdKph} km/h threshold.`
      : `Simulation: speed is at or below the configured ${thresholdKph} km/h threshold.`,
    cooldownSeconds: DRIVER_WARNING_COOLDOWN_SECONDS,
  };
}

export function assessRoadImpact(impactG: number, thresholdG: number) {
  const candidate = impactG >= thresholdG;
  return {
    candidate,
    severity: impactG >= thresholdG * 1.75 ? "high" as const : candidate ? "moderate" as const : "low" as const,
    classification: candidate
      ? "possible-road-impact" as const
      : "below-demo-threshold" as const,
    duplicateWindowSeconds: 60,
    notice: candidate
      ? "Potential impact candidate only; an acceleration spike is not proof of a pothole or road defect."
      : "No candidate report generated because the sample is below the configured demonstration threshold.",
  };
}

export const buildSignalSafetyPlan = (density: string, vehiclesPerMinute: number) => {
  const baseSeconds = density === "severe" ? 65 : density === "high" ? 52 : density === "moderate" ? 38 : 22;
  const demandFactor = Math.max(0.8, Math.min(1.2, vehiclesPerMinute / 50));
  const currentGreenSeconds = 30;
  const pedestrianMinimum = signalDemoPolicy.pedestrianWalkSeconds + signalDemoPolicy.pedestrianClearanceSeconds;
  const suggestedGreenSeconds = Math.min(
    signalDemoPolicy.maximumGreenSeconds,
    Math.max(
      signalDemoPolicy.minimumGreenSeconds,
      pedestrianMinimum,
      Math.round(baseSeconds * demandFactor),
    ),
  );
  const phaseDurations = [
    ["vehicle-green", suggestedGreenSeconds],
    ["yellow-transition", signalDemoPolicy.yellowSeconds],
    ["all-red-clearance", signalDemoPolicy.allRedSeconds],
    ["pedestrian-walk", signalDemoPolicy.pedestrianWalkSeconds],
    ["pedestrian-clearance", signalDemoPolicy.pedestrianClearanceSeconds],
  ] as const;
  let phaseCursor = 0;
  const phaseSchedule = phaseDurations.map(([phase, durationSeconds]) => {
    const interval = {
      phase,
      startSecond: phaseCursor,
      durationSeconds,
      endSecond: phaseCursor + durationSeconds,
    };
    phaseCursor = interval.endSecond;
    return interval;
  });
  const conflictCheckPassed = phaseSchedule.every((interval, index) =>
    interval.durationSeconds > 0 &&
    (index === 0 || interval.startSecond >= phaseSchedule[index - 1]!.endSecond),
  );
  const status =
    suggestedGreenSeconds >= signalDemoPolicy.minimumGreenSeconds &&
    suggestedGreenSeconds <= signalDemoPolicy.maximumGreenSeconds &&
    suggestedGreenSeconds >= pedestrianMinimum &&
    conflictCheckPassed
      ? "valid-recommendation" as const
      : "rejected" as const;
  return {
    queueEstimateVehicles: round(
      vehiclesPerMinute * ({ low: 0.08, moderate: 0.16, high: 0.28, severe: 0.4 }[density as "low" | "moderate" | "high" | "severe"] ?? 0.16),
      1,
    ),
    signalSafetyPlan: {
      status,
      currentGreenSeconds,
      recommendedGreenSeconds: suggestedGreenSeconds,
      minimumGreenSeconds: signalDemoPolicy.minimumGreenSeconds,
      maximumGreenSeconds: signalDemoPolicy.maximumGreenSeconds,
      yellowSeconds: signalDemoPolicy.yellowSeconds,
      allRedSeconds: signalDemoPolicy.allRedSeconds,
      pedestrianWalkSeconds: signalDemoPolicy.pedestrianWalkSeconds,
      pedestrianClearanceSeconds: signalDemoPolicy.pedestrianClearanceSeconds,
      conflictCheckPassed,
      humanApprovalRequired: true,
      source: "demonstration-configuration" as const,
      phaseSchedule,
    },
    suggestedGreenSeconds,
    recommendation: `Simulation only: ${vehiclesPerMinute} vehicles/minute and ${density} density estimate a queue of about ${round(vehiclesPerMinute * ({ low: 0.08, moderate: 0.16, high: 0.28, severe: 0.4 }[density as "low" | "moderate" | "high" | "severe"] ?? 0.16), 1)} vehicles and suggest ${suggestedGreenSeconds} seconds of green for the observed approach. Demo bounds: ${signalDemoPolicy.minimumGreenSeconds}–${signalDemoPolicy.maximumGreenSeconds}s green, ${signalDemoPolicy.yellowSeconds}s yellow, ${signalDemoPolicy.allRedSeconds}s all-red, with a ${pedestrianMinimum}s pedestrian minimum. The sample phase schedule is checked for temporal overlap only. Human approval is required; no controller is connected.`,
  };
};

export const signalRecommendation = buildSignalSafetyPlan;

export const calculateMaintenancePriority = (severity: string, observations: number): string => {
  if (severity === "high" && observations >= 3) return "urgent";
  if (severity === "high" || (severity === "moderate" && observations >= 3)) return "high";
  if (severity === "moderate") return "normal";
  return "low";
};
