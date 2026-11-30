import type { FleetRoute, JourneyOption, JourneyInput, FleetOptimizationInput } from "@workspace/api-zod";

const round = (value: number, digits = 1): number => {
  const factor = 10 ** digits;
  return Math.round(value * factor) / factor;
};

/**
 * The demo has no geocoder, transit feed, or routing provider.
 * This gives repeatable scenario values without claiming real route data.
 */
const scenarioDistance = (origin: string, destination: string): number =>
  6 + ((origin.trim().length * 11 + destination.trim().length * 7) % 19);

const trafficTimeFactor = (density?: string): number =>
  density === "severe" ? 1.5 : density === "high" ? 1.28 : density === "moderate" ? 1.12 : 1;

export const calculateJourneyOptions = (input: JourneyInput, sharedTrafficDensity?: string): JourneyOption[] => {
  const distanceKm = scenarioDistance(input.origin, input.destination);
  const trafficFactor = trafficTimeFactor(sharedTrafficDensity);
  const trafficNote = sharedTrafficDensity
    ? ` Latest shared traffic record is ${sharedTrafficDensity} (demonstration) and applies a ${Math.round((trafficFactor - 1) * 100)}% scenario time adjustment; it is not spatially matched to this route.`
    : " No traffic record is available, so the base scenario time is used.";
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
    },
    {
      id: "transit",
      label: "Balanced recommendation",
      mode: "Public transport",
      durationMinutes: Math.round(((distanceKm / 19) * 60 + 12) * trafficFactor),
      distanceKm: round(distanceKm * 1.08),
      costEstimate: round(0.55 + distanceKm * 0.13, 2),
      emissionsKg: round(distanceKm * 0.045),
      transfers: 1,
      explanation: `Illustrative urban transit speed, one assumed transfer, and a generic per-kilometre fare and emissions factor.${trafficNote}`,
    },
    {
      id: "car",
      label: "Fastest",
      mode: "Private car",
      durationMinutes: Math.round(((distanceKm / 31) * 60 + 5) * trafficFactor),
      distanceKm: round(distanceKm * 1.12),
      costEstimate: round(distanceKm * 0.22, 2),
      emissionsKg: round(distanceKm * 0.17),
      transfers: 0,
      explanation: `Illustrative urban driving speed and generic operating-cost and emissions factors.${trafficNote}`,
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

export const calculateFleetRoutes = (
  input: FleetOptimizationInput,
  vehicle: { vehicleType: string; cargoWeightKg: number; fuelLitersPer100Km: number },
  sharedTrafficDensity?: string,
): { options: FleetRoute[]; recommendedRouteId: string; recommendedReason: string } => {
  const baseDistance = scenarioDistance(input.origin, input.destination);
  const trafficFactor = trafficTimeFactor(sharedTrafficDensity);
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
      durationMinutes: Math.round(baseDistance * 2.2 * trafficFactor),
      estimatedFuelLiters: round((baseDistance * 0.9 * vehicle.fuelLitersPer100Km * cargoFactor) / 100),
      roadSuitability: "caution",
      restrictions: [suitabilityWarning],
      score: 0,
      explanation: `Shortest illustrative path; suitability is uncertain because no authority road-restriction feed is connected.${sharedTrafficDensity ? ` Latest shared traffic record is ${sharedTrafficDensity} (demonstration); its time factor is not spatially matched.` : ""}`,
    },
    {
      id: "arterial",
      label: "Arterial road option",
      distanceKm: round(baseDistance * 1.14),
      durationMinutes: Math.round(baseDistance * 2.55 * trafficFactor),
      estimatedFuelLiters: round((baseDistance * 1.14 * vehicle.fuelLitersPer100Km * cargoFactor * 0.94) / 100),
      roadSuitability: "caution",
      restrictions: [suitabilityWarning],
      score: 0,
      explanation: "Longer illustrative route with a modest fuel-efficiency assumption and no verified restriction data.",
    },
    {
      id: "low-stress",
      label: "Lower-stress route",
      distanceKm: round(baseDistance * 1.24),
      durationMinutes: Math.round(baseDistance * 2.95 * trafficFactor),
      estimatedFuelLiters: round((baseDistance * 1.24 * vehicle.fuelLitersPer100Km * cargoFactor * 0.91) / 100),
      roadSuitability: "caution",
      restrictions: [suitabilityWarning],
      score: 0,
      explanation: "Lower speed and fewer assumed conflicts; the route geometry is a scenario, not a validated road path.",
    },
  ];

  for (const route of routes) {
    const suitabilityPenalty = route.roadSuitability === "unsuitable" ? 100 : route.roadSuitability === "caution" ? 24 : 0;
    route.score = round(route.durationMinutes * 0.42 + route.estimatedFuelLiters * 5 + suitabilityPenalty, 2);
  }
  const recommended = [...routes].sort((a, b) => a.score - b.score)[0] ?? routes[0]!;
  const recommendedReason =
    "Lowest combined demonstration score across estimated time and fuel; route suitability is unverified, so confirm restrictions before real use.";
  return { options: routes, recommendedRouteId: recommended.id, recommendedReason };
};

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
