import { expect, test } from "@playwright/test";
import { EMPTY_SITE, ROUTES } from "./routes";

// No sample of the Approved Design may reach a visitor, whatever is published (docs/launch.md, 8.7).
const SAMPLE = /class="(?:[^"]* )?ph"|——|28 Aug|142 entries|06:00 IST|Project name|hotograph —|a bank will accept|Enrolment, attendance|awaiting upload|Named person|Mudra/;
const SAMPLE_ADDRESSES = ["/projects/featured", "/knowledge/writing-a-project-report-a-bank-will-accept", "/work/womens-economic-independence"];

for (const empty of [false, true]) {
  test.describe(empty ? "with nothing published" : "with a few records", () => {
    if (empty) test.use({ baseURL: EMPTY_SITE });
    test.skip(empty && !process.env.CI && !process.env.BUILT, "needs the built site");
    const routes = ROUTES.filter((route) => !empty || !route.includes("/test-"));

    test("no page holds a sample, and every link leads to a page", async ({ request }) => {
      test.setTimeout(180_000);
      const links = new Set<string>();
      for (const route of routes) {
        const res = await request.get(route);
        expect(res.status(), route).toBe(200);
        const html = await res.text();
        expect(html.match(SAMPLE)?.[0], route).toBeUndefined();
        for (const [, href] of html.matchAll(/<a [^>]*href="(\/[^"#]*)/g)) links.add(href!);
      }
      expect(links.size).toBeGreaterThan(40);
      for (const href of links) expect((await request.get(href)).status(), href).toBe(200);
    });

    test("the addresses of the sample pages are not found", async ({ request }) => {
      for (const path of SAMPLE_ADDRESSES.flatMap((p) => [`/en${p}`, `/hi${p}`])) expect((await request.get(path)).status(), path).toBe(404);
    });
  });
}

test.describe("with nothing published", () => {
  test.skip(!process.env.CI && !process.env.BUILT, "needs the built site");
  test.use({ baseURL: EMPTY_SITE });

  for (const width of [360, 1280]) {
    test(`every page keeps its heading order and fits ${width}px`, async ({ page }) => {
      test.setTimeout(180_000);
      await page.setViewportSize({ width, height: 900 });
      for (const route of ROUTES.filter((r) => !r.includes("/test-"))) {
        await page.goto(route);
        expect(await page.evaluate(() => document.documentElement.scrollWidth), route).toBeLessThanOrEqual(width);
        const levels = await page.locator("main").locator("h1, h2, h3, h4").evaluateAll((all) => all.filter((h) => h.checkVisibility()).map((h) => Number(h.tagName[1])));
        expect(levels.filter((level) => level === 1), route).toHaveLength(1);
        expect(levels.some((level, i) => i > 0 && level > levels[i - 1]! + 1), `${route} ${levels.join("")}`).toBe(false);
      }
    });
  }

  test("the health address says the database cannot be reached", async ({ request }) => {
    expect((await request.get("/api/health")).status()).toBe(503);
  });
});
