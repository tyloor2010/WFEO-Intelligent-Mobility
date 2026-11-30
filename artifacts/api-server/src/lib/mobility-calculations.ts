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
    : new Set(["walk", "transit", "car", "bicycle"]);

  const candidates: JourneyOption[] = [
    {
      id: "walk",
      label: "Lowest-emission",
      mode: "Walking",
      durationMinutes: Math.round((distanceKm / 4.4) * 60),
      distanceKm: round(distanceKm),
      costEstimate: 0,
      emissionsKg: 0,
      transfers: 0,
      explanation: "Illustrative walking speed of 4.4 km/h; no routing or accessibility data is connected.",
      source: "simulated",
      distanceSource: "modeled",
      durationSource: "modeled",
      costSource: "modeled",
      emissionsSource: "modeled",
      transfersSource: "modeled",
      nearbyContext: [],
    },
    {
      id: "transit",
      label: "Balanced recommendation",
      mode: "Public transport",
      durationMinutes: Math.round((distanceKm / 19) * 60 + 12),
      distanceKm: round(distanceKm * 1.08),
      costEstimate: round(0.55 + distanceKm * 0.13, 2),
      emissionsKg: round(distanceKm * 0.045),
      transfers: 1,
      explanation: "Illustrative urban transit speed, one assumed transfer, and generic cost and emissions factors.",
      source: "simulated",
      distanceSource: "modeled",
      durationSource: "modeled",
      costSource: "modeled",
      emissionsSource: "modeled",
      transfersSource: "modeled",
      nearbyContext: [],
    },
    {
      id: "car",
      label: "Fastest",
      mode: "Private car",
      durationMinutes: Math.round((distanceKm / 31) * 60 + 5),
      distanceKm: round(distanceKm * 1.12),
      costEstimate: round(distanceKm * 0.22, 2),
      emissionsKg: round(distanceKm * 0.17),
      transfers: 0,
      explanation: "Illustrative urban driving speed and generic operating-cost and emissions factors.",
      source: "simulated",
      distanceSource: "modeled",
      durationSource: "modeled",
      costSource: "modeled",
      emissionsSource: "modeled",
      transfersSource: "modeled",
      nearbyContext: [],
    },
    {
      id: "bicycle",
      label: "Active travel",
      mode: "Bicycle",
      durationMinutes: Math.round((distanceKm / 15) * 60),
      distanceKm: round(distanceKm * 1.04),
      costEstimate: 0,
      emissionsKg: 0,
      transfers: 0,
      explanation: "Illustrative cycling speed; no cycle-lane or terrain data is connected.",
      source: "simulated",
      distanceSource: "modeled",
      durationSource: "modeled",
      costSource: "modeled",
      emissionsSource: "modeled",
      transfersSource: "modeled",
      nearbyContext: [],
    },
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
): JourneyOption[] {
  const updated = options.map((option) => {
    const route = routes.get(option.id);
    if (!route) return option;
    const distanceKm = round(route.distanceKm);
    const costEstimate =
      option.id === "transit"
        ? round(0.55 + distanceKm * 0.13, 2)
        : option.id === "car"
          ? round(distanceKm * 0.22, 2)
          : 0;
    const emissionsKg =
      option.id === "transit"
        ? round(distanceKm * 0.045)
        : option.id === "car"
          ? round(distanceKm * 0.17)
          : 0;
    return {
      ...option,
      distanceKm,
      durationMinutes: route.durationMinutes,
      costEstimate,
      emissionsKg,
      source: "google-maps",
      distanceSource: "google-maps",
      durationSource: "google-maps",
      costSource: "modeled",
      emissionsSource: "modeled",
      transfersSource: "modeled",
      nearbyContext: route.nearbyContext,
      explanation:
        `Route distance and duration from Google Maps. Cost, emissions, and transfer count remain modeled; ` +
        `fare, accessibility, and service coverage are not guaranteed.${route.nearbyContext.length ? " Nearby local observations are shown as context only and do not alter this route time." : ""}`,
    };
  });
  const sorters: Record<JourneyInput["preference"], (a: JourneyOption, b: JourneyOption) => number> = {
    balanced: (a, b) =>
      a.durationMinutes + a.costEstimate * 4 + a.emissionsKg * 2 -
      (b.durationMinutes + b.costEstimate * 4 + b.emissionsKg * 2),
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
  const cargoFactor = Math.max(1, 1 + vehicle.cargoWeightKg / 18000);
  const suitabilityWarning = isHeavyVehicle
    ? "Heavy-vehicle height, weight, and road restrictions are not verified in this demonstration."
    : "Road-network suitability and authority restrictions are not verified in this demonstration.";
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
      explanation: "Shortest illustrative path; suitability is uncertain because no authority road-restriction feed is connected.",
      source: "simulated",
      distanceSource: "modeled",
      durationSource: "modeled",
      fuelSource: "modeled",
      roadSuitabilitySource: "unverified",
      nearbyContext: [],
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
    },
  ];

  for (const route of routes) {
    const suitabilityPenalty = route.roadSuitability === "unsuitable" ? 100 : route.roadSuitability === "caution" ? 24 : 0;
    route.score = round(route.durationMinutes * 0.42 + route.estimatedFuelLiters * 5 + suitabilityPenalty, 2);
  }
  const recommended = [...routes].sort((a, b) => a.score - b.score)[0] ?? routes[0]!;
  const recommendedReason =
    "Lowest combined scenario score across estimated time and fuel; road suitability is unverified, so confirm restrictions before real use.";
  return { options: routes, recommendedRouteId: recommended.id, recommendedReason };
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
    };
  });
  const recommended = [...options].sort((a, b) => a.score - b.score)[0]!;
  return {
    options,
    recommendedRouteId: recommended.id,
    recommendedReason:
      "Lowest combined Google Maps travel-time and modeled fuel score; road suitability is unverified.",
  };
}

export const signalRecommendation = (density: string, vehiclesPerMinute: number) => {
  const baseSeconds = density === "severe" ? 65 : density === "high" ? 52 : density === "moderate" ? 38 : 22;
  const demandFactor = Math.max(0.8, Math.min(1.2, vehiclesPerMinute / 50));
  const suggestedGreenSeconds = Math.round(baseSeconds * demandFactor);
  return {
    suggestedGreenSeconds,
    recommendation: `Simulation only: ${vehiclesPerMinute} vehicles/minute and ${density} density suggest up to ${suggestedGreenSeconds} seconds of green time for the observed approach. This is not a control command.`,
  };
};

export const calculateMaintenancePriority = (severity: string, observations: number): string => {
  if (severity === "high" && observations >= 3) return "urgent";
  if (severity === "high" || (severity === "moderate" && observations >= 3)) return "high";
  if (severity === "moderate") return "normal";
  return "low";
};
