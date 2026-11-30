import assert from "node:assert/strict";

type JourneyOption = {
  id: string;
  label: string;
  durationMinutes: number;
  costEstimate: number;
  emissionsKg: number;
};

type FleetRoute = {
  id: string;
  label: string;
};

type Journey = {
  id: number;
  options: JourneyOption[];
  selectedRouteId: string;
};

type FleetOperation = {
  id: number;
  options: FleetRoute[];
  selectedRouteId: string;
};

type PlatformSummary = {
  estimatedCarbonKg: number;
};

type ActivityItem = {
  id: string;
  detail: string;
};

const apiBase = process.env.WFEO_API_URL ?? "http://localhost:8080/api";
const parsedBase = new URL(apiBase);
assert.ok(
  ["localhost", "127.0.0.1", "::1"].includes(parsedBase.hostname),
  "This smoke test only writes to a local development API.",
);

let passed = 0;

async function request<T>(path: string, expectedStatus: number, init?: RequestInit): Promise<T> {
  const response = await fetch(`${apiBase.replace(/\/$/, "")}${path}`, {
    ...init,
    headers: { "content-type": "application/json", ...init?.headers },
  });
  const body = await response.json() as T;
  assert.equal(response.status, expectedStatus, `${init?.method ?? "GET"} ${path} returned ${response.status}: ${JSON.stringify(body)}`);
  passed += 1;
  return body;
}

function json(method: string, body: unknown): RequestInit {
  return { method, body: JSON.stringify(body) };
}

const runId = new Date().toISOString();
const baseline = await request<PlatformSummary>("/platform/summary", 200);
const createdJourney = await request<Journey>("/journeys/plan", 201, json("POST", {
  origin: `Route-selection test origin ${runId}`,
  destination: `Route-selection test destination ${runId}`,
  preference: "balanced",
  accessibilityRequired: false,
  modes: ["walk", "transit", "car", "bicycle"],
}));

assert.ok(createdJourney.options.length >= 2, "Journey planning should return route alternatives.");
passed += 1;
const initialJourneyRoute = createdJourney.options.find((route) => route.id === createdJourney.selectedRouteId);
assert.ok(initialJourneyRoute, "New journeys should have a selected route.");
passed += 1;
const alternateJourneyRoute = createdJourney.options.find((route) =>
  route.id !== createdJourney.selectedRouteId && route.emissionsKg !== initialJourneyRoute.emissionsKg
);
assert.ok(alternateJourneyRoute, "Journey options should include an alternative with a distinct emissions estimate.");
passed += 1;

const updatedJourney = await request<Journey>(`/journeys/${createdJourney.id}`, 200, json("PATCH", {
  selectedRouteId: alternateJourneyRoute.id,
}));
assert.equal(updatedJourney.selectedRouteId, alternateJourneyRoute.id, "The API should return the chosen journey route.");
passed += 1;
await request(`/journeys/${createdJourney.id}`, 400, json("PATCH", { selectedRouteId: "not-a-route" }));

const savedJourneys = await request<Journey[]>("/journeys", 200);
assert.equal(savedJourneys.find((journey) => journey.id === createdJourney.id)?.selectedRouteId, alternateJourneyRoute.id);
passed += 1;

const summaryAfterSelection = await request<PlatformSummary>("/platform/summary", 200);
const expectedCarbonDelta = Math.round((alternateJourneyRoute.emissionsKg - initialJourneyRoute.emissionsKg) * 10) / 10;
assert.equal(
  Math.round((summaryAfterSelection.estimatedCarbonKg - baseline.estimatedCarbonKg) * 10) / 10,
  expectedCarbonDelta,
  "The shared summary should use the selected route emissions.",
);
passed += 1;

const vehicles = await request<Array<{ id: number }>>("/vehicles", 200);
assert.ok(vehicles.length > 0, "Fleet optimization requires an available vehicle profile.");
passed += 1;
const createdFleetOperation = await request<FleetOperation>("/fleet/optimize", 201, json("POST", {
  vehicleId: vehicles[0]!.id,
  origin: `Route-selection test depot ${runId}`,
  destination: `Route-selection test delivery ${runId}`,
}));
assert.ok(createdFleetOperation.options.length >= 2, "Fleet optimization should return route alternatives.");
passed += 1;
const alternateFleetRoute = createdFleetOperation.options.find((route) => route.id !== createdFleetOperation.selectedRouteId);
assert.ok(alternateFleetRoute, "Fleet route comparison should provide an alternative to select.");
passed += 1;

const updatedFleetOperation = await request<FleetOperation>(`/fleet/operations/${createdFleetOperation.id}`, 200, json("PATCH", {
  selectedRouteId: alternateFleetRoute.id,
}));
assert.equal(updatedFleetOperation.selectedRouteId, alternateFleetRoute.id, "The API should return the chosen fleet route.");
passed += 1;
await request(`/fleet/operations/${createdFleetOperation.id}`, 400, json("PATCH", { selectedRouteId: "not-a-route" }));

const savedFleetOperations = await request<FleetOperation[]>("/fleet/operations", 200);
assert.equal(
  savedFleetOperations.find((operation) => operation.id === createdFleetOperation.id)?.selectedRouteId,
  alternateFleetRoute.id,
  "Fleet route selection should persist when the history is reloaded.",
);
passed += 1;

const activity = await request<ActivityItem[]>("/platform/activity", 200);
assert.ok(
  activity.some((item) => item.id === `journey-${createdJourney.id}` && item.detail.includes(alternateJourneyRoute.label)),
  "Shared activity should show the selected journey route.",
);
passed += 1;
assert.ok(
  activity.some((item) => item.id === `fleet-${createdFleetOperation.id}` && item.detail.includes(alternateFleetRoute.label)),
  "Shared activity should show the selected fleet route.",
);
passed += 1;

console.log(`Route-selection smoke test passed: ${passed} assertions. Created two local demo records; no records were deleted.`);
