import assert from "node:assert/strict";
import { chromium } from "playwright-core";

const defaultBase = "http://localhost:4173/mobility-platform/";
const baseUrl = new URL(process.env.WFEO_TEST_WEB_URL ?? defaultBase);
if (!["localhost", "127.0.0.1", "::1"].includes(baseUrl.hostname) || baseUrl.protocol !== "http:") {
  throw new Error("WFEO_TEST_WEB_URL must point to a local HTTP preview; this check is read-only.");
}
const basePath = baseUrl.pathname.endsWith("/") ? baseUrl.pathname : `${baseUrl.pathname}/`;
const fullUrl = (route) => new URL(route.replace(/^\//, ""), `${baseUrl.origin}${basePath}`).toString();
const routes = [
  "/",
  "/about",
  "/problem",
  "/solution",
  "/platform",
  "/engineering",
  "/architecture",
  "/sustainability",
  "/cost-efficiency",
  "/scalability",
  "/technology",
  "/future",
  "/contact",
  "/team",
  "/privacy",
  "/terms",
  "/prototype",
  "/prototype/journey-planner",
  "/prototype/traffic",
  "/prototype/incidents",
  "/prototype/driver-safety",
  "/prototype/road-conditions",
  "/prototype/fleet",
  "/dashboard",
  "/sign-in",
  "/sign-up",
  "/responsive-audit-not-found",
];
const viewports = [
  { name: "small mobile", width: 320, height: 640 },
  { name: "standard mobile", width: 375, height: 812 },
  { name: "large mobile edge", width: 431, height: 932 },
  { name: "large mobile", width: 600, height: 900 },
  { name: "tablet", width: 768, height: 1024 },
  { name: "small laptop", width: 1024, height: 768 },
  { name: "desktop", width: 1280, height: 800 },
  { name: "large desktop", width: 1440, height: 900 },
  { name: "ultra-wide", width: 1920, height: 1080 },
  { name: "phone landscape", width: 844, height: 390 },
];

const executablePath = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH || "/repl/tools/bin/chromium";
const browser = await chromium.launch({ headless: true, executablePath, args: ["--no-sandbox"] });
const page = await browser.newPage({ viewport: viewports[0] });
const pageErrors = [];
page.on("pageerror", (error) => pageErrors.push(error.message));
let checked = 0;
const failures = [];

for (const viewport of viewports) {
  await page.setViewportSize({ width: viewport.width, height: viewport.height });
  for (const route of routes) {
    try {
      const response = await page.goto(fullUrl(route), { waitUntil: "domcontentloaded", timeout: 25000 });
      assert.ok(response && response.status() < 400, `${route} returned ${response?.status() ?? "no response"}`);
      await page.waitForTimeout(70);
      const layout = await page.evaluate(() => {
        const visible = (element) => {
          const style = getComputedStyle(element);
          return style.display !== "none" && style.visibility !== "hidden" && Number(style.opacity) !== 0;
        };
        const interactiveOverflow = [...document.querySelectorAll("a,button,input,select,textarea,[role=button]")]
          .filter((element) => visible(element) && element.getBoundingClientRect().width > 0)
          .filter((element) => {
            const box = element.getBoundingClientRect();
            return box.left < -1 || box.right > innerWidth + 1;
          })
          .map((element) => ({
            label: element.getAttribute("aria-label") || element.textContent?.trim().slice(0, 60) || element.tagName.toLowerCase(),
            left: Math.round(element.getBoundingClientRect().left),
            right: Math.round(element.getBoundingClientRect().right),
          }));
        const touchTargetIssues = innerWidth <= 850
          ? [...document.querySelectorAll('button, input:not([type="checkbox"]):not([type="radio"]), select, textarea, [role=button], .brand, .page-brand, .work-brand, .footer a, .page-foot a, .hero-button, .prototype-link, .page-cta, .nav-links a, .mobile-public-nav a, .work-tabs a, .leaflet-control-zoom a')]
            .filter((element) => visible(element) && element.getBoundingClientRect().width > 0)
            .filter((element) => {
              const box = element.getBoundingClientRect();
              return box.width < 44 || box.height < 44;
            })
            .map((element) => ({
              label: element.getAttribute("aria-label") || element.textContent?.trim().slice(0, 40) || element.tagName.toLowerCase(),
              width: Math.round(element.getBoundingClientRect().width),
              height: Math.round(element.getBoundingClientRect().height),
            }))
          : [];
        const brokenImages = [...document.images]
          .filter((image) => image.complete && image.naturalWidth === 0)
          .map((image) => image.currentSrc || image.src);
        return {
          viewport: innerWidth,
          documentWidth: Math.max(document.documentElement.scrollWidth, document.body.scrollWidth),
          interactiveOverflow,
          touchTargetIssues,
          brokenImages,
        };
      });
      assert.ok(layout.documentWidth <= viewport.width + 1, `${route} overflowed at ${viewport.width}px (${layout.documentWidth}px document)`);
      assert.equal(layout.interactiveOverflow.length, 0, `${route} has an interactive control outside ${viewport.width}px: ${JSON.stringify(layout.interactiveOverflow)}`);
      assert.equal(layout.touchTargetIssues.length, 0, `${route} has undersized touch targets at ${viewport.width}px: ${JSON.stringify(layout.touchTargetIssues)}`);
      assert.equal(layout.brokenImages.length, 0, `${route} has broken images: ${layout.brokenImages.join(", ")}`);
      checked += 1;
    } catch (error) {
      failures.push(`${viewport.name} ${viewport.width}px ${route}: ${error.message}`);
    }
  }
}

async function checkMobileMenu(route, buttonSelector, navSelector, linkSelector) {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(fullUrl(route), { waitUntil: "domcontentloaded", timeout: 25000 });
  const button = page.locator(buttonSelector);
  await button.waitFor({ state: "visible", timeout: 10000 });
  await button.click();
  assert.equal(await button.getAttribute("aria-expanded"), "true", `${route} menu did not open`);
  assert.ok(await page.locator(navSelector).isVisible(), `${route} menu links are not visible`);
  const destination = await page.locator(linkSelector).first().getAttribute("href");
  await page.locator(linkSelector).first().click();
  assert.ok(destination, `${route} menu has no destination`);
  const expectedPath = new URL(destination, page.url()).pathname;
  await page.waitForFunction((path) => location.pathname === path, expectedPath, { timeout: 10000 });
  await page.waitForFunction((selector) => {
    const menuButton = document.querySelector(selector);
    return !menuButton || menuButton.getAttribute("aria-expanded") === "false";
  }, buttonSelector, { timeout: 10000 });
}

try {
  await checkMobileMenu("/dashboard", '[data-testid="button-dashboard-menu"]', "#dashboard-navigation", "#dashboard-navigation a");
  await checkMobileMenu("/about", ".page-menu", ".mobile-public-nav", ".mobile-public-nav a");
  await checkMobileMenu("/prototype", '[data-testid="button-work-menu"]', ".work-tabs.is-open", ".work-tabs.is-open a");
} catch (error) {
  failures.push(`mobile navigation interaction: ${error.message}`);
}

const metrics = [];
for (const route of ["/", "/about", "/dashboard"]) {
  const metricPage = await browser.newPage({ viewport: { width: 390, height: 844 } });
  await metricPage.addInitScript(() => {
    window.__wfeoVitals = { lcp: 0, cls: 0 };
    try {
      new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) window.__wfeoVitals.lcp = entry.startTime;
      }).observe({ type: "largest-contentful-paint", buffered: true });
      new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) {
          if (!entry.hadRecentInput) window.__wfeoVitals.cls += entry.value;
        }
      }).observe({ type: "layout-shift", buffered: true });
    } catch {}
  });
  await metricPage.goto(fullUrl(route), { waitUntil: "domcontentloaded", timeout: 25000 });
  await metricPage.waitForTimeout(1800);
  metrics.push(await metricPage.evaluate(() => {
    const resources = performance.getEntriesByType("resource");
    const appResources = resources.filter((resource) => new URL(resource.name).pathname.includes("/assets/"));
    return {
      route: location.pathname,
      fcpMs: Math.round(performance.getEntriesByName("first-contentful-paint")[0]?.startTime ?? 0),
      lcpMs: Math.round(window.__wfeoVitals.lcp),
      cls: Number(window.__wfeoVitals.cls.toFixed(4)),
      appTransferBytes: appResources.reduce((total, resource) => total + (resource.transferSize || 0), 0),
      appFiles: appResources.map((resource) => new URL(resource.name).pathname.split("/").pop()),
    };
  }));
  await metricPage.close();
}

await browser.close();
assert.equal(pageErrors.length, 0, `Browser runtime errors: ${pageErrors.join(" | ")}`);
if (failures.length) {
  console.error(failures.join("\n"));
  process.exitCode = 1;
}
console.log(`Responsive route checks: ${checked}/${routes.length * viewports.length} route/viewport combinations passed.`);
console.log(`Browser runtime errors: ${pageErrors.length}; mobile navigation checks: ${failures.some((failure) => failure.startsWith("mobile navigation")) ? "failed" : "passed"}.`);
console.log("Measured Chromium metrics (local production preview):");
console.log(JSON.stringify(metrics, null, 2));
