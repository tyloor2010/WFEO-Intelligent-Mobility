import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { chromium, type BrowserContext, type Page, type Route } from "playwright-core";

const webBase = new URL(process.env.WFEO_TEST_WEB_URL ?? "http://localhost:22817");
const apiBase = new URL(process.env.WFEO_TEST_API_URL ?? "http://localhost:8080/api");
const localHosts = new Set(["localhost", "127.0.0.1", "::1"]);

function assertLocalHttpUrl(url: URL, label: string): void {
  assert.equal(url.protocol, "http:", `${label} must use local HTTP.`);
  assert.ok(localHosts.has(url.hostname), `${label} must target a loopback host, not production or a remote server.`);
  assert.equal(url.username, "", `${label} must not contain credentials.`);
  assert.equal(url.password, "", `${label} must not contain credentials.`);
}

assert.notEqual(process.env.NODE_ENV, "production", "Browser tests must not run with NODE_ENV=production.");
assertLocalHttpUrl(webBase, "WFEO_TEST_WEB_URL");
assertLocalHttpUrl(apiBase, "WFEO_TEST_API_URL");
assert.equal(apiBase.pathname.replace(/\/$/, ""), "/api", "WFEO_TEST_API_URL must end in /api.");

const apiOrigin = apiBase.origin;
const apiPrefix = apiBase.pathname.replace(/\/$/, "");
const runId = new Date().toISOString().replace(/[-:.TZ]/g, "");
const tag = `E2E-${runId}`;
const origin = `${tag} journey origin`;
const destination = `${tag} journey destination`;
const intersection = `${tag} traffic intersection`;
const incidentLocation = `${tag} incident location`;
const sessionLabel = `${tag} driving session`;
const driverLocation = `${tag} driver event`;
const roadLocation = `${tag} road report`;
const vehicleName = `${tag} delivery van`;
const fleetOrigin = `${tag} fleet depot`;
const fleetDestination = `${tag} fleet destination`;
let assertions = 0;

function check(condition: unknown, message: string): asserts condition {
  assert.ok(condition, message);
  assertions += 1;
}

async function waitForText(page: Page, text: string): Promise<void> {
  await page.getByText(text, { exact: false }).filter({ visible: true }).first().waitFor({ state: "visible", timeout: 20_000 });
  assertions += 1;
}

async function proxyApiRequest(route: Route): Promise<void> {
  const incoming = new URL(route.request().url());
  const apiPath = incoming.pathname.slice("/api".length);
  const target = `${apiOrigin}${apiPrefix}${apiPath}${incoming.search}`;
  const request = route.request();
  const response = await fetch(target, {
    method: request.method(),
    headers: {
      "content-type": request.headers()["content-type"] ?? "application/json",
      accept: request.headers().accept ?? "application/json",
    },
    body: ["GET", "HEAD"].includes(request.method()) ? undefined : request.postData() ?? undefined,
  });
  await route.fulfill({
    status: response.status,
    headers: { "content-type": response.headers.get("content-type") ?? "application/json" },
    body: await response.text(),
  });
}

async function openPage(page: Page, path: string): Promise<void> {
  await page.goto(new URL(path, webBase).toString(), { waitUntil: "domcontentloaded" });
}

async function checkPhoneLayout(page: Page, path: string): Promise<void> {
  await page.setViewportSize({ width: 390, height: 844 });
  await openPage(page, path);
  await page.locator("main").waitFor({ state: "visible" });
  const dimensions = await page.evaluate("({ viewport: document.documentElement.clientWidth, content: document.documentElement.scrollWidth })") as {
    viewport: number;
    content: number;
  };
  check(dimensions.content <= dimensions.viewport + 2, `${path} overflows horizontally at 390px (${dimensions.content}px content, ${dimensions.viewport}px viewport).`);
  const menu = page.getByTestId("button-work-menu");
  if (await menu.isVisible()) {
    await menu.click();
    check(await menu.getAttribute("aria-expanded") === "true", `${path} mobile module menu should open.`);
  }
}

async function tabTo(page: Page, selector: string, label: string): Promise<number> {
  for (let step = 1; step <= 100; step += 1) {
    await page.keyboard.press("Tab");
    const isFocused = await page.evaluate(`document.activeElement === document.querySelector(${JSON.stringify(selector)})`) as boolean;
    if (isFocused) {
      const visibleFocus = await page.evaluate(`(()=>{const element=document.querySelector(${JSON.stringify(selector)});if(!element)return false;const style=getComputedStyle(element);return element.matches(":focus-visible")&&style.outlineStyle!=="none"&&parseFloat(style.outlineWidth)>=2})()`) as boolean;
      check(visibleFocus, `${label} should show a visible keyboard focus indicator.`);
      return step;
    }
  }
  throw new Error(`Keyboard Tab could not reach ${label} in the dashboard.`);
}

async function checkDashboardKeyboardAccess(page: Page): Promise<void> {
  await page.setViewportSize({ width: 1280, height: 900 });
  await openPage(page, "/dashboard");
  await page.locator(".dashboard-data-status[role=status][aria-live=polite]").waitFor({ state: "visible", timeout: 20_000 });
  await page.waitForFunction('Boolean(document.querySelector("[data-testid=\\"button-refresh-dashboard\\"]") && !document.querySelector("[data-testid=\\"button-refresh-dashboard\\"]").disabled)', null, { timeout: 20_000 });
  await page.getByTestId("button-map-layer-traffic").waitFor({ state: "visible", timeout: 20_000 });
  await page.getByTestId("button-export-records-by-domain.csv").waitFor({ state: "visible", timeout: 20_000 });

  await page.keyboard.press("Tab");
  check(await page.evaluate('document.activeElement === document.querySelector(".dashboard-topline .work-brand")') as boolean, "The first dashboard Tab should focus the dashboard home link.");
  check(await page.evaluate('document.activeElement?.matches(".dashboard-topline .work-brand:focus-visible")') as boolean, "The dashboard home link should display visible keyboard focus.");

  const sequence = [
    ['#dashboard-navigation a[href$="/prototype"]', "Prototype navigation"],
    ['#dashboard-navigation a[href$="/prototype/traffic"]', "Traffic navigation"],
    ['#dashboard-navigation a[href$="/prototype/incidents"]', "Incident navigation"],
    ['#dashboard-navigation a[href$="/prototype/road-conditions"]', "Road reports navigation"],
    ['#dashboard-navigation a[href$="/prototype/fleet"]', "Fleet navigation"],
    ['[data-testid="button-refresh-dashboard"]', "Dashboard refresh"],
    ['[data-testid="button-refresh-options"]', "Refresh options"],
  ] as const;
  for (const [selector, label] of sequence) await tabTo(page, selector, label);

  const refreshOptions = page.getByTestId("button-refresh-options");
  check((await refreshOptions.getAttribute("aria-expanded")) === "false", "Refresh options should expose their closed state.");
  check((await refreshOptions.getAttribute("aria-controls")) === "dashboard-refresh-menu", "Refresh options should identify the controlled schedule menu.");
  await page.keyboard.press("Enter");
  check((await refreshOptions.getAttribute("aria-expanded")) === "true", "Enter should open the refresh schedule.");
  check(await page.getByRole("group", { name: "Refresh schedule" }).isVisible(), "The refresh menu should have an accessible group name.");

  await page.keyboard.press("Tab");
  const autoRefresh = page.getByLabel("Enable opt-in auto-refresh");
  check(await page.evaluate('document.activeElement === document.querySelector("#dashboard-refresh-menu input[type=checkbox]")') as boolean, "Tab from refresh options should reach the labeled auto-refresh checkbox.");
  await page.keyboard.press("Space");
  check(await autoRefresh.isChecked(), "The auto-refresh checkbox should toggle with Space.");
  await page.keyboard.press("Space");
  check(!(await autoRefresh.isChecked()), "The auto-refresh checkbox should toggle off with Space.");

  await page.keyboard.press("Tab");
  check(await page.evaluate('document.activeElement === document.querySelector("#dashboard-refresh-menu button:nth-of-type(1)")') as boolean, "The refresh interval buttons should follow the checkbox in tab order.");
  check((await page.getByRole("button", { name: "Every 5 minutes" }).getAttribute("aria-pressed")) === "true", "The selected refresh interval should be announced as pressed.");
  await page.keyboard.press("Tab");
  check(await page.evaluate('document.activeElement === document.querySelector("#dashboard-refresh-menu button:nth-of-type(2)")') as boolean, "The 15-minute interval should be reachable by Tab.");
  await page.keyboard.press("Enter");
  check((await refreshOptions.getAttribute("aria-expanded")) === "false", "Choosing an interval should close the menu.");
  check(await page.evaluate('document.activeElement === document.querySelector("[data-testid=\\"button-refresh-options\\"]")') as boolean, "Choosing an interval should return focus to Refresh options.");
  await page.keyboard.press("Enter");
  check((await page.getByRole("button", { name: "Every 15 minutes" }).getAttribute("aria-pressed")) === "true", "The changed refresh interval should expose its selected state.");
  await page.keyboard.press("Tab");
  check(await page.evaluate('document.activeElement === document.querySelector("#dashboard-refresh-menu input[type=checkbox]")') as boolean, "The open refresh menu should keep its checkbox in keyboard order.");
  await page.keyboard.press("Escape");
  check((await refreshOptions.getAttribute("aria-expanded")) === "false", "Escape should close refresh options.");
  check(await page.evaluate('document.activeElement === document.querySelector("[data-testid=\\"button-refresh-options\\"]")') as boolean, "Escape should return focus to Refresh options.");

  for (const [selector, label] of [
    ['[data-testid="button-print-dashboard"]', "Print or save dashboard as PDF"],
    ['[data-testid="button-dashboard-dark"]', "Dashboard theme"],
  ] as const) await tabTo(page, selector, label);

  const theme = page.getByTestId("button-dashboard-dark");
  check((await theme.getAttribute("aria-label")) === "Enable dark mode", "The theme control should explain its next action.");
  check((await theme.getAttribute("aria-pressed")) === "false", "The initial light theme state should be exposed.");
  await page.keyboard.press("Space");
  check((await theme.getAttribute("aria-label")) === "Enable light mode" && (await theme.getAttribute("aria-pressed")) === "true", "Keyboard theme changes should update the accessible name and pressed state.");
  await page.keyboard.press("Space");

  await tabTo(page, '[data-testid="button-export-records-by-domain.csv"]', "Records-by-domain CSV export");
  const csvExport = page.getByRole("button", { name: "Export Records by domain chart data as CSV" });
  check(await csvExport.isVisible(), "The CSV export should have a meaningful accessible name.");
  const downloadPromise = page.waitForEvent("download");
  await page.keyboard.press("Enter");
  check((await (await downloadPromise).suggestedFilename()) === "records-by-domain.csv", "Enter should activate the chart CSV export.");

  const layerNames = [
    ["button-map-layer-traffic", "Traffic observation"],
    ["button-map-layer-incident", "Incident"],
    ["button-map-layer-road", "Road report"],
  ] as const;
  for (const [testId, name] of layerNames) {
    const layer = page.getByTestId(testId);
    await tabTo(page, `[data-testid="${testId}"]`, `${name} map layer`);
    check(await page.getByRole("button", { name }).isVisible(), `${name} should be understandable from its accessible name.`);
    const before = await layer.getAttribute("aria-pressed");
    await page.keyboard.press("Space");
    check((await layer.getAttribute("aria-pressed")) !== before, `${name} map layer state should change with Space.`);
    await page.keyboard.press("Space");
    check((await layer.getAttribute("aria-pressed")) === before, `${name} map layer state should be restorable with Space.`);
  }

  await tabTo(page, '[data-testid="input-dashboard-search"]', "Record search");
  check(await page.getByRole("searchbox", { name: "Search records" }).isVisible(), "Dashboard search should have a programmatic label.");
  await tabTo(page, '[data-testid="select-dashboard-source"]', "Source filter");
  check(await page.getByRole("combobox", { name: "Source filter" }).isVisible(), "The source filter should have a programmatic label.");
  check(await page.getByRole("img", { name: "Records by domain chart" }).isVisible(), "Dashboard charts should be identified to assistive technology.");
  check(await page.getByRole("status").filter({ hasText: "Data sources: application API" }).isVisible(), "The last-updated data status should be announced politely.");
}

async function checkModuleReadRecovery(
  context: BrowserContext,
  options: { path: string; apiPath: string; expectedRecord: string; errorText: string; recoveredBody?: unknown },
): Promise<void> {
  const page = await context.newPage();
  page.on("pageerror", (error) => pageErrors.push(error.message));
  let apiRecovered = false;
  let failedRequests = 0;
  let recoveredRequests = 0;
  await page.route("**/api/**", proxyApiRequest);
  await page.route(`**/api${options.apiPath}`, async (route) => {
    if (!apiRecovered) {
      failedRequests += 1;
      await route.fulfill({
        status: 503,
        contentType: "application/json",
        body: JSON.stringify({ error: "Test-only unavailable response" }),
      });
      return;
    }
    recoveredRequests += 1;
    if (options.recoveredBody !== undefined) {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(options.recoveredBody),
      });
      return;
    }
    await proxyApiRequest(route);
  });

  await openPage(page, options.path);
  const alert = page.getByRole("alert").filter({ hasText: options.errorText });
  await alert.waitFor({ state: "visible", timeout: 20_000 });
  check(failedRequests > 0, `${options.apiPath} should be mocked unavailable before recovery.`);

  apiRecovered = true;
  await page.getByTestId("button-refresh-module").click();
  await waitForText(page, options.expectedRecord);
  check(recoveredRequests > 0, `${options.apiPath} should be requested again after refresh.`);
  await page.close();
}

const moduleReadRecoveryCases = [
  {
    path: "/prototype/journey-planner",
    apiPath: "/journeys",
    expectedRecord: origin,
    errorText: "Records could not be loaded",
    recoveredBody: [{ id: 910001, origin, destination, options: [], selectedRouteId: "", assumptions: "Mock recovery", preference: "balanced", source: "simulated", createdAt: new Date().toISOString() }],
  },
  {
    path: "/prototype/traffic",
    apiPath: "/traffic",
    expectedRecord: intersection,
    errorText: "Traffic snapshot unavailable",
    recoveredBody: { mode: "demonstration", label: "Mock recovery", congestionLevel: "moderate", averageSpeedKph: 30, vehicleCounts: { cars: 1, taxis: 0, buses: 0, trucks: 0, motorcycles: 0 }, observations: [{ id: 910002, intersection, latitude: 30.0444, longitude: 31.2357, density: "moderate", vehiclesPerMinute: 12, suggestedGreenSeconds: 20, recommendation: "Mock recovery", source: "simulated", createdAt: new Date().toISOString() }], trend: [] },
  },
  {
    path: "/prototype/incidents",
    apiPath: "/incidents",
    expectedRecord: incidentLocation,
    errorText: "Records could not be loaded",
    recoveredBody: [{ id: 910003, eventType: "road-hazard", location: incidentLocation, latitude: 30.0444, longitude: 31.2357, severity: "moderate", responseCategory: "road-maintenance", recommendedResponse: "Review", description: "Mock incident recovery", status: "new", verificationStatus: "unverified", source: "simulated", detectedAt: new Date().toISOString() }],
  },
  {
    path: "/prototype/driver-safety",
    apiPath: "/driver-events",
    expectedRecord: driverLocation,
    errorText: "Records could not be loaded",
    recoveredBody: [{ id: 910004, eventType: "sudden-braking", location: driverLocation, severity: "moderate", speedKph: null, sessionId: null, source: "simulated", occurredAt: new Date().toISOString() }],
  },
  {
    path: "/prototype/driver-safety",
    apiPath: "/driver-sessions",
    expectedRecord: sessionLabel,
    errorText: "Driving session status could not be loaded",
    recoveredBody: [{ id: 910005, label: sessionLabel, status: "completed", startedAt: new Date().toISOString(), endedAt: new Date().toISOString(), eventCount: 0 }],
  },
  {
    path: "/prototype/road-conditions",
    apiPath: "/road-reports",
    expectedRecord: roadLocation,
    errorText: "Road report map unavailable",
    recoveredBody: [{ id: 910006, issueType: "pothole", location: roadLocation, latitude: 30.0444, longitude: 31.2357, severity: "moderate", supportingObservations: 0, maintenancePriority: "normal", maintenanceStatus: "reported", verificationStatus: "unverified", source: "simulated", reportedAt: new Date().toISOString() }],
  },
  {
    path: "/prototype/fleet",
    apiPath: "/vehicles",
    expectedRecord: vehicleName,
    errorText: "Records could not be loaded",
    recoveredBody: [{ id: 910007, name: vehicleName, vehicleType: "delivery-van", cargoWeightKg: 125, fuelLitersPer100Km: 9.5, source: "simulated", addedAt: new Date().toISOString() }],
  },
  {
    path: "/prototype/fleet",
    apiPath: "/fleet/operations",
    expectedRecord: fleetOrigin,
    errorText: "Records could not be loaded",
    recoveredBody: [{ id: 910008, origin: fleetOrigin, destination: fleetDestination, options: [], selectedRouteId: "", recommendedRouteId: "", recommendedReason: "Mock recovery", assumptions: "Mock recovery", source: "simulated", createdAt: new Date().toISOString() }],
  },
];

const health = await fetch(`${apiBase.toString().replace(/\/$/, "")}/healthz`);
assert.equal(health.status, 200, "The local development API must be running before browser tests start.");
assert.equal((await fetch(webBase)).status, 200, "The local development web app must be running before browser tests start.");

const browser = await chromium.launch({
  executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH ?? "/repl/tools/bin/chromium",
  headless: true,
  args: ["--no-sandbox", "--disable-dev-shm-usage"],
});

const pageErrors: string[] = [];
try {
  const context = await browser.newContext({
    acceptDownloads: true,
    viewport: { width: 1280, height: 900 },
    ...(process.env.WFEO_TEST_STORAGE_STATE
      ? { storageState: process.env.WFEO_TEST_STORAGE_STATE }
      : {}),
  });
  await context.addInitScript("window.print = () => sessionStorage.setItem('__wfeoPrintCalled', 'yes')");
  const page = await context.newPage();
  page.on("pageerror", (error) => pageErrors.push(error.message));
  await page.route("**/api/**", proxyApiRequest);
  await page.route("https://*.tile.openstreetmap.org/**", (route) => route.abort());

  if (process.env.WFEO_TEST_ACCESSIBILITY_ONLY === "1") {
    await checkDashboardKeyboardAccess(page);
  } else if (process.env.WFEO_TEST_RECOVERY_ONLY === "1") {
    for (const module of moduleReadRecoveryCases) {
      await checkModuleReadRecovery(context, module);
    }
  } else {
  // Journey planning and route selection.
  await openPage(page, "/prototype/journey-planner");
  assert.equal(
    await page.getByTestId("button-plan-journey").isDisabled(),
    false,
    "A signed-in Clerk test session is required for mutating browser checks. Set WFEO_TEST_STORAGE_STATE to a local Playwright storage-state file.",
  );
  await page.getByTestId("input-journey-origin").fill(origin);
  await page.getByTestId("input-journey-destination").fill(destination);
  await page.locator("details").filter({ hasText: "Emissions method" }).locator("summary").click();
  await page.locator("#factor-car").fill("0.3");
  await page.locator("#occupancy-car").fill("2");
  await page.getByTestId("button-plan-journey").click();
  await page.locator(".option-card").nth(1).waitFor({ state: "visible", timeout: 20_000 });
  check((await page.locator(".option-card").count()) >= 2, "Journey planning should show multiple options.");
  await waitForText(page, "Lowest estimated carbon");
  await waitForText(page, "Fastest journey");
  await waitForText(page, "Lowest estimated cost");
  await page.locator(".option-card .coordinate-details summary").first().click();
  await waitForText(page, "0.3 kg/km ÷ 2 passengers");
  const journeyChoice = page.locator('[data-testid^="button-select-journey-route-"]').first();
  await journeyChoice.waitFor({ state: "visible" });
  await journeyChoice.click();
  await waitForText(page, "Journey route selection saved");
  await waitForText(page, origin);

  // Traffic observation workflow.
  await openPage(page, "/prototype/traffic");
  await page.getByTestId("input-traffic-location").fill(intersection);
  await page.locator("#traffic-density").selectOption("high");
  await page.getByTestId("button-simulate-traffic").click();
  await waitForText(page, "Simulated traffic observation added");
  await waitForText(page, intersection);
  await waitForText(page, "All-red:");
  await waitForText(page, "Sequential sample phase schedule");

  // Incident creation and review register.
  await openPage(page, "/prototype/incidents");
  await page.locator("#incident-type").selectOption("medical-emergency");
  await waitForText(page, "Ambulance");
  await page.locator("#incident-location").fill(incidentLocation);
  await page.locator("#incident-description").fill(`${tag} simulated incident description`);
  await page.getByTestId("button-create-incident").click();
  await waitForText(page, "Simulated incident created");
  await waitForText(page, incidentLocation);

  // Driver session start, simulated event, and session end.
  await openPage(page, "/prototype/driver-safety");
  await page.locator("#driver-session-label").fill(sessionLabel);
  await page.getByTestId("button-start-driver-session").click();
  await waitForText(page, sessionLabel);
  await page.locator("#driver-event").selectOption("overspeed");
  await page.locator("#driver-location").fill(driverLocation);
  await page.locator("#driver-speed").fill("90");
  await page.getByTestId("button-create-driver-event").click();
  await waitForText(page, "Simulated driver-safety event recorded");
  await waitForText(page, "Simulated overspeed warning");
  await waitForText(page, driverLocation);
  await page.getByTestId("button-end-driver-session").click();
  await waitForText(page, "Demonstration driving session ended");

  // Road report and its search/status/type filters.
  await openPage(page, "/prototype/road-conditions");
  await page.locator("#road-location").fill(roadLocation);
  await page.getByTestId("button-create-road-report").click();
  await waitForText(page, "Road report submitted");
  await waitForText(page, roadLocation);
  await page.getByTestId("input-road-search").fill(roadLocation);
  await waitForText(page, roadLocation);
  await page.getByTestId("select-road-status-filter").selectOption("reported");
  await page.getByTestId("select-road-type-filter").selectOption("pothole");
  check(await page.getByText(roadLocation, { exact: false }).count() > 0, "Road report filters should retain the matching new pothole report.");
  const sensorRoadLocation = `${tag} possible sensor impact`;
  await page.locator("#road-location").fill(sensorRoadLocation);
  await page.getByTestId("button-simulate-road-impact").click();
  await waitForText(page, "Possible road-impact report created");
  await waitForText(page, "unverified");
  await openPage(page, "/prototype/traffic");
  await openPage(page, "/prototype/road-conditions");
  await page.locator("#road-location").fill(sensorRoadLocation);
  await page.getByTestId("button-simulate-road-impact").click();
  await waitForText(page, "matching unverified report");

  // Fleet profile, route comparison, and selecting an alternative.
  await openPage(page, "/prototype/fleet");
  await page.locator("#vehicle-name").fill(vehicleName);
  await page.locator("#vehicle-cargo").fill("125");
  await page.locator("#vehicle-fuel").fill("9.5");
  await page.getByTestId("button-add-vehicle").click();
  await waitForText(page, "Vehicle profile added");
  await page.locator("#fleet-vehicle").selectOption({ label: `${vehicleName} · delivery van · 125 kg cargo` });
  await page.locator("#fleet-origin").fill(fleetOrigin);
  await page.locator("#fleet-destination").fill(fleetDestination);
  await page.getByTestId("button-optimize-fleet").click();
  await page.locator(".option-card").nth(1).waitFor({ state: "visible", timeout: 20_000 });
  check((await page.locator(".option-card").count()) >= 2, "Fleet optimization should show multiple route options.");
  const fleetChoice = page.locator('[data-testid^="button-select-fleet-route-"]').first();
  await fleetChoice.waitFor({ state: "visible" });
  await fleetChoice.click();
  await waitForText(page, "Fleet route selection saved");
  await waitForText(page, `${tag} fleet depot`);
  const tankerName = `${tag} tanker profile`;
  await page.locator("#vehicle-name").fill(tankerName);
  await page.locator("#vehicle-type").selectOption("fuel-truck");
  await page.locator("#vehicle-cargo").fill("18000");
  await page.locator("#vehicle-fuel").fill("28");
  await page.getByTestId("button-add-vehicle").click();
  await waitForText(page, "Vehicle profile added");
  await page.locator("#fleet-vehicle").selectOption({ label: `${tankerName} · fuel truck · 18000 kg cargo` });
  await page.locator("#fleet-origin").fill(`${tag} tanker depot`);
  await page.locator("#fleet-destination").fill(`${tag} tanker destination`);
  await page.getByTestId("button-optimize-fleet").click();
  await page.locator(".option-card").nth(1).waitFor({ state: "visible", timeout: 20_000 });
  check(await page.getByTestId("button-select-fleet-route-direct").isDisabled(), "A fuel truck must not be allowed to select a scenario route that fails the sample restrictions.");
  await page.locator(".option-card").filter({ hasText: "Direct urban corridor" }).locator("details summary").click();
  await waitForText(page, "Synthetic scenario profile");

  // Dashboard filters, refresh, export, print, theme, and map layers.
  await openPage(page, "/dashboard");
  await page.getByTestId("button-refresh-dashboard").waitFor({ state: "visible" });
  await page.locator(".metric-value").first().waitFor({ state: "visible", timeout: 20_000 });
  await page.getByTestId("input-dashboard-search").fill(intersection);
  await waitForText(page, intersection);
  await page.getByTestId("select-dashboard-source").selectOption("simulated");
  await waitForText(page, intersection);
  const filteredTrafficRow = page.getByRole("row").filter({ hasText: intersection });
  check((await filteredTrafficRow.getByRole("cell").nth(4).innerText()).toLowerCase() === "simulated", "Dashboard source filtering should retain the matching simulated record.");
  await page.getByTestId("input-dashboard-search").fill("no matching E2E record");
  await waitForText(page, "No records match these filters");
  await page.getByTestId("input-dashboard-search").fill(intersection);
  await page.getByTestId("button-refresh-dashboard").waitFor({ state: "visible" });
  if (await page.getByTestId("button-refresh-dashboard").isDisabled()) {
    await page.locator(".metric-value").first().waitFor({ state: "visible" });
    await page.waitForFunction("Boolean(document.querySelector('[data-testid=\"button-refresh-dashboard\"]') && !document.querySelector('[data-testid=\"button-refresh-dashboard\"]').disabled)");
  }
  await page.getByTestId("button-refresh-dashboard").click();
  await page.waitForFunction("Boolean(document.querySelector('[data-testid=\"button-refresh-dashboard\"]') && !document.querySelector('[data-testid=\"button-refresh-dashboard\"]').disabled)", { timeout: 20_000 });

  for (const exportControl of [
    { testId: "button-export-platform-traffic-trend.csv", filename: "platform-traffic-trend.csv" },
    { testId: "button-export-traffic-snapshot-trend.csv", filename: "traffic-snapshot-trend.csv" },
    { testId: "button-export-records-by-domain.csv", filename: "records-by-domain.csv" },
  ]) {
    const downloadPromise = page.waitForEvent("download");
    await page.getByTestId(exportControl.testId).click();
    const download = await downloadPromise;
    check(download.suggestedFilename() === exportControl.filename, `${exportControl.filename} should download from its dashboard chart.`);
    const downloadPath = await download.path();
    assert.ok(downloadPath, "CSV download should be available for verification.");
    check((await readFile(downloadPath, "utf8")).startsWith('"label","value"'), `${exportControl.filename} should contain CSV headers.`);
  }

  const darkToggle = page.getByTestId("button-dashboard-dark");
  await darkToggle.click();
  check(await page.locator(".dashboard-shell").evaluate((element) => element.classList.contains("is-dark")), "Dashboard dark theme should turn on.");
  await darkToggle.click();
  check(!(await page.locator(".dashboard-shell").evaluate((element) => element.classList.contains("is-dark"))), "Dashboard theme should return to light mode.");
  const trafficLayer = page.getByTestId("button-map-layer-traffic");
  const incidentLayer = page.getByTestId("button-map-layer-incident");
  const roadLayer = page.getByTestId("button-map-layer-road");
  for (const layer of [trafficLayer, incidentLayer, roadLayer]) {
    const before = await layer.getAttribute("aria-pressed");
    await layer.click();
    check(await layer.getAttribute("aria-pressed") !== before, "Each dashboard map layer should toggle its pressed state.");
  }
  await page.getByTestId("button-print-dashboard").click();
  check(await page.evaluate(() => sessionStorage.getItem("__wfeoPrintCalled")) === "yes", "Dashboard print control should invoke the browser print action.");

  // Phone-size checks on dashboard and a module page, including the mobile module menu.
  await checkPhoneLayout(page, "/dashboard");
  await checkPhoneLayout(page, "/prototype/traffic");

  // Useful empty and error feedback without writing additional records.
  const emptyPage = await context.newPage();
  await emptyPage.route("**/api/**", proxyApiRequest);
  await emptyPage.route("**/api/platform/activity**", (route) => route.fulfill({
    status: 200,
    contentType: "application/json",
    body: "[]",
  }));
  await openPage(emptyPage, "/dashboard");
  await waitForText(emptyPage, "No activity records available");
  await emptyPage.close();

  // Each case forces one read-only module request offline, checks its accessible error,
  // then retries against the recovered local API without submitting any new records.
  for (const module of moduleReadRecoveryCases) {
    await checkModuleReadRecovery(context, module);
  }
  }

  check(pageErrors.length === 0, `Browser runtime errors occurred: ${pageErrors.join("; ")}`);
  await context.close();
} finally {
  await browser.close();
}

if (process.env.WFEO_TEST_ACCESSIBILITY_ONLY === "1") {
  console.log(`Dashboard keyboard and screen-reader checks passed: ${assertions} assertions; this mode performs no writes.`);
} else if (process.env.WFEO_TEST_RECOVERY_ONLY === "1") {
  console.log(`Module recovery checks passed: ${assertions} assertions across all six modules.`);
  console.log("Recovery-only mode uses mocked module API responses and does not create or delete records.");
} else {
  console.log(`Mobility browser regression suite passed: ${assertions} assertions across six modules, dashboard controls, phone layouts, and empty/error states.`);
  console.log("The suite writes uniquely labeled demonstration records only to the local development API. It never deletes records.");
}
