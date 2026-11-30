import test from "node:test";
import assert from "node:assert/strict";
import {
  applyGoogleFleetRoutes,
  applyGoogleJourneyRoutes,
  assessRoadImpact,
  assessSpeedWarning,
  buildSignalSafetyPlan,
  calculateFleetRoutes,
  calculateJourneyOptions,
  matchNearbyRouteContext,
  recommendedIncidentResponseCategory,
} from "../artifacts/api-server/src/lib/mobility-calculations.ts";

const samplePolyline = "_p~iF~ps|U_ulLnnqC_mqNvxq`@";

test("route context includes only local records near the returned route geometry", () => {
  const matches = matchNearbyRouteContext(samplePolyline, [
    {
      id: 7,
      kind: "road-report",
      label: "Sample report",
      detail: "unverified",
      source: "user-report",
      latitude: 38.5,
      longitude: -120.2,
      radiusMeters: 250,
    },
    {
      id: 8,
      kind: "traffic",
      label: "Distant sample",
      detail: "severe demonstration traffic",
      source: "simulated",
      latitude: 0,
      longitude: 0,
      radiusMeters: 150,
    },
  ]);

  assert.deepEqual(matches.map((item) => item.id), [7]);
  assert.equal(matches[0].distanceMeters, 0);
  assert.equal(matches[0].influencesScore, false);
});

test("journey fallback values do not change with unmatched traffic", () => {
  const input = {
    origin: "Downtown",
    destination: "Airport",
    preference: "fastest",
    accessibilityRequired: false,
    modes: ["car", "transit"],
  };
  const ordinary = calculateJourneyOptions(input);
  const withUnmatchedSevereTraffic = calculateJourneyOptions(input, "severe");
  assert.deepEqual(
    withUnmatchedSevereTraffic.map(({ id, durationMinutes }) => ({ id, durationMinutes })),
    ordinary.map(({ id, durationMinutes }) => ({ id, durationMinutes })),
  );
  assert.ok(ordinary.every((option) => option.source === "simulated"));
});

test("live journey metrics keep model-only values labeled as modeled", () => {
  const input = {
    origin: "Downtown",
    destination: "Airport",
    preference: "fastest",
    accessibilityRequired: false,
    modes: ["car", "transit"],
  };
  const fallback = calculateJourneyOptions(input);
  const live = applyGoogleJourneyRoutes(input.modes.map((id) => fallback.find((option) => option.id === id)), input.preference, new Map([
    ["car", {
      distanceKm: 14.25,
      durationMinutes: 27,
      nearbyContext: [],
    }],
  ]), input);
  const car = live.find((option) => option.id === "car");
  const transit = live.find((option) => option.id === "transit");

  assert.equal(car.source, "google-maps");
  assert.equal(car.distanceSource, "google-maps");
  assert.equal(car.durationSource, "google-maps");
  assert.equal(car.costSource, "modeled");
  assert.equal(car.emissionsSource, "modeled");
  assert.equal(transit.source, "simulated");
});

test("journey emissions expose editable factor and occupancy math for every segment", () => {
  const input = {
    origin: "Downtown",
    destination: "Airport",
    preference: "balanced",
    accessibilityRequired: false,
    modes: ["car", "transit-walk"],
    emissionFactorsKgPerKm: { walk: 0.02, transit: 0.8, car: 0.3, bicycle: 0.01 },
    occupancyByMode: { walk: 1, transit: 20, car: 2, bicycle: 1 },
  };
  const options = calculateJourneyOptions(input);
  const car = options.find((option) => option.id === "car");
  const combined = options.find((option) => option.id === "transit-walk");

  assert.equal(car.segments.length, 1);
  assert.equal(car.segments[0].emissionsFactorKgPerVehicleKm, 0.3);
  assert.equal(car.segments[0].occupancy, 2);
  assert.equal(car.emissionsKg, Number(((car.distanceKm * 0.3) / 2).toFixed(3)));
  assert.equal(combined.segments.length, 2);
  assert.equal(combined.emissionsKg, Number(combined.segments.reduce((sum, segment) => sum + segment.emissionsKg, 0).toFixed(3)));
  assert.ok(combined.segments.every((segment) => segment.emissionsKg >= 0));
});

test("fleet provider routes use modeled fuel and retain an explicit caution", () => {
  const vehicle = { vehicleType: "delivery-van", cargoWeightKg: 1200, fuelLitersPer100Km: 10 };
  const live = applyGoogleFleetRoutes(
    [{ distanceKm: 20, durationMinutes: 35, nearbyContext: [] }],
    vehicle,
  );
  const fallback = calculateFleetRoutes(
    { vehicleId: 1, origin: "Downtown", destination: "Airport" },
    vehicle,
  );

  assert.equal(live.options[0].source, "google-maps");
  assert.equal(live.options[0].distanceSource, "google-maps");
  assert.equal(live.options[0].durationSource, "google-maps");
  assert.equal(live.options[0].fuelSource, "modeled");
  assert.equal(live.options[0].roadSuitabilitySource, "unverified");
  assert.ok(fallback.options.every((route) => route.source === "simulated"));
});

test("signal recommendations remain bounded and preserve pedestrian clearance", () => {
  const plan = buildSignalSafetyPlan("severe", 120);
  assert.equal(plan.signalSafetyPlan.status, "valid-recommendation");
  assert.ok(plan.suggestedGreenSeconds >= plan.signalSafetyPlan.minimumGreenSeconds);
  assert.ok(plan.suggestedGreenSeconds <= plan.signalSafetyPlan.maximumGreenSeconds);
  assert.ok(plan.suggestedGreenSeconds >= plan.signalSafetyPlan.pedestrianWalkSeconds + plan.signalSafetyPlan.pedestrianClearanceSeconds);
  assert.ok(plan.signalSafetyPlan.yellowSeconds > 0);
  assert.ok(plan.signalSafetyPlan.allRedSeconds > 0);
  assert.equal(plan.signalSafetyPlan.conflictCheckPassed, true);
  assert.equal(plan.signalSafetyPlan.humanApprovalRequired, true);
  assert.equal(plan.signalSafetyPlan.source, "demonstration-configuration");
  assert.deepEqual(plan.signalSafetyPlan.phaseSchedule.map((phase) => phase.phase), [
    "vehicle-green",
    "yellow-transition",
    "all-red-clearance",
    "pedestrian-walk",
    "pedestrian-clearance",
  ]);
  assert.ok(plan.signalSafetyPlan.phaseSchedule.every((phase, index, schedule) =>
    index === 0 || phase.startSecond >= schedule[index - 1].endSecond,
  ));
});

test("incident categories map to simulated responder recommendations", () => {
  assert.equal(recommendedIncidentResponseCategory("medical-emergency"), "ambulance");
  assert.equal(recommendedIncidentResponseCategory("fire"), "fire-service");
  assert.equal(recommendedIncidentResponseCategory("road-hazard"), "road-maintenance");
  assert.equal(recommendedIncidentResponseCategory("collision"), "traffic-authority");
});

test("driver warning threshold and cooldown are explicit and deterministic", () => {
  assert.equal(assessSpeedWarning(50, 50).exceedsThreshold, false);
  const warning = assessSpeedWarning(78, 60);
  assert.equal(warning.exceedsThreshold, true);
  assert.equal(warning.severity, "moderate");
  assert.equal(warning.cooldownSeconds, 30);
});

test("road impact simulation distinguishes a candidate from a verified defect", () => {
  const below = assessRoadImpact(0.2, 0.5);
  const candidate = assessRoadImpact(1.1, 0.5);
  assert.equal(below.candidate, false);
  assert.equal(candidate.candidate, true);
  assert.equal(candidate.classification, "possible-road-impact");
  assert.equal(candidate.duplicateWindowSeconds, 60);
  assert.match(candidate.notice, /not proof/i);
});

test("fleet recommendations exclude routes that violate sample restrictions", () => {
  const vehicle = { vehicleType: "fuel-truck", cargoWeightKg: 18_000, fuelLitersPer100Km: 28 };
  const result = calculateFleetRoutes(
    { vehicleId: 4, origin: "Depot", destination: "Port" },
    vehicle,
  );
  const rejected = result.options.find((route) => route.id === "direct");
  assert.equal(rejected.safetyAssessment.status, "rejected");
  assert.equal(rejected.roadSuitability, "unsuitable");
  assert.ok(result.options.some((route) => route.safetyAssessment.status === "scenario-compatible"));
  assert.ok(result.recommendedRouteId);
  assert.match(result.recommendedReason, /not verified/i);

  const liveRoutes = applyGoogleFleetRoutes([{ distanceKm: 20, durationMinutes: 35, nearbyContext: [] }], vehicle);
  assert.equal(liveRoutes.recommendedRouteId, "");
  assert.equal(liveRoutes.options[0].safetyAssessment.status, "unverified");
});
