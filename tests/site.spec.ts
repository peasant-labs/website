import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { parse } from "yaml";

/*
 * What holds on every page, whatever the page says: its metadata, the sitemap, the addresses that
 * moved, the script the install command serves, the type and themes, and accessibility.
 */

type Route = Readonly<{
  id: string;
  path: string;
  h1: string;
  metadata: {
    title: string;
    description: string;
    canonical: string;
    openGraph: { title: string; description: string; url: string; type: string };
    twitter: { card: string; title: string; description: string };
  };
}>;

type SiteFixture = Readonly<{
  version: 1;
  site: { baseUrl: string; routes: Route[]; sitemap: string[] };
  redirects: Array<{ from: string; to: string }>;
  oldAnchors: string[];
  install: { command: string };
  viewports: Array<{ id: string; width: number; height: number; theme: "dark" | "light" }>;
}>;

const REQUIRED = {
  routes: ["home", "docs", "guide-evals", "guide-reviews", "blog", "post-reclaiming", "about", "contact"],
  redirects: ["/projects", "/projects/peasant", "/projects/village"],
  viewports: ["desktop-dark", "desktop-light", "phone-dark", "phone-light"],
} as const;

function loadSiteFixture(): SiteFixture {
  const path = "testdata/site/site.yaml";
  const root = parse(readFileSync(resolve(path), "utf8")) as SiteFixture;
  const held = {
    routes: root.site.routes.map((route) => route.id),
    redirects: root.redirects.map((redirect) => redirect.from),
    viewports: root.viewports.map((viewport) => viewport.id),
  };
  for (const key of Object.keys(REQUIRED) as Array<keyof typeof REQUIRED>) {
    const missing = REQUIRED[key].filter((name) => !held[key].includes(name));
    if (missing.length) throw new Error(`${path}: ${key} must keep ${missing.join(", ")}`);
  }
  return root;
}

const fixture = loadSiteFixture();

for (const route of fixture.site.routes) {
  test(`${route.path} serves its heading and metadata`, async ({ page }) => {
    const response = await page.goto(route.path);
    expect(response?.status()).toBe(200);
    expect(await response!.text()).toContain(route.h1);
    await expect(page.locator("main")).toHaveCount(1);
    await expect(page.locator("h1")).toHaveCount(1);
    await expect(page.locator("h1")).toHaveText(route.h1);

    const { metadata } = route;
    await expect(page).toHaveTitle(metadata.title);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", metadata.canonical);
    for (const [selector, content] of [
      ['meta[name="description"]', metadata.description],
      ['meta[property="og:title"]', metadata.openGraph.title],
      ['meta[property="og:description"]', metadata.openGraph.description],
      ['meta[property="og:url"]', metadata.openGraph.url],
      ['meta[property="og:type"]', metadata.openGraph.type],
      ['meta[name="twitter:card"]', metadata.twitter.card],
      ['meta[name="twitter:title"]', metadata.twitter.title],
      ['meta[name="twitter:description"]', metadata.twitter.description],
    ] as const) {
      await expect(page.locator(selector), selector).toHaveAttribute("content", content);
    }
  });
}

test("the sitemap exposes exactly the fixture's addresses", async ({ request }) => {
  const response = await request.get("/sitemap.xml");
  expect(response.status()).toBe(200);
  const body = await response.text();
  const locations = [...body.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1]!.replace(/\/$/, ""));
  expect(locations).toEqual(fixture.site.sitemap);
  expect(body).not.toContain("<lastmod>");
});

test("the removed pages' addresses lead to the docs for good, and nothing links to them", async ({ page, request }) => {
  for (const { from, to } of fixture.redirects) {
    const response = await request.get(from, { maxRedirects: 0 });
    expect(response.status(), from).toBe(308);
    expect(new URL(response.headers()["location"]!, fixture.site.baseUrl).pathname, from).toBe(to);
    // an old link to one part of the page opens the docs too, from the top
    for (const address of [from, ...fixture.oldAnchors.map((anchor) => `${from}#${anchor}`)]) {
      await page.goto("about:blank");
      expect((await page.goto(address))?.status(), address).toBe(200);
      expect(new URL(page.url()).pathname, address).toBe(to);
      await expect(page.locator("h1"), address).toBeInViewport();
    }
  }
  const removed = fixture.redirects.map(({ from }) => from);
  for (const route of fixture.site.routes) {
    await page.goto(route.path);
    const links = await page
      .locator("a[href]")
      .evaluateAll((anchors) => anchors.map((anchor) => new URL(anchor.getAttribute("href")!, document.baseURI).pathname));
    expect(links.filter((path) => removed.includes(path)), route.path).toEqual([]);
  }
});

test("the advertised install command resolves to a readable script", async ({ request }) => {
  /*
   * `curl -f` swallows a 404 and pipes nothing, so a command whose address drifted from the route
   * that serves it looks exactly like a silent success.
   */
  const advertised = fixture.install.command.match(/https:\/\/\S+/);
  expect(advertised, "the install command names no URL").not.toBeNull();
  const response = await request.get(new URL(advertised![0]).pathname);
  expect(response.status()).toBe(200);

  // readable in a browser, not an opaque download: a reader has to be able to inspect it first
  expect(response.headers()["content-type"]).toContain("text/plain");
  const script = await response.text();
  expect(script).toContain("peasant-labs/peasant");

  // not one carriage return: bash rejects `set -euo pipefail\r` and the install dies silently
  expect(script).not.toContain("\r");

  // the body is functions and the last line calls one, so a dropped connection runs nothing
  expect(script.trimEnd().endsWith('main "$@"')).toBe(true);
});

test("skip navigation and the chosen theme work by keyboard, and the theme follows to the next page", async ({ page }) => {
  await page.goto("/about");
  await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: "skip to content" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.locator("main#content")).toBeFocused();

  await page.locator("[data-theme-toggle]").first().focus();
  await page.keyboard.press("Enter");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  expect(await page.evaluate(() => window.localStorage.getItem("peasant-labs-theme"))).toBe("light");

  await page.getByRole("navigation", { name: "site" }).getByRole("link", { name: "docs" }).click();
  await expect(page).toHaveURL(/\/docs$/);
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
});

test("the Atkinson faces load from their stylesheet, and prose and controls wear them", async ({ page }) => {
  const fonts: string[] = [];
  page.on("response", (response) => {
    if (new URL(response.url()).hostname === "fonts.gstatic.com" && response.ok()) fonts.push(response.url());
  });
  await page.goto("/about");
  await expect(
    page.locator('link[rel="stylesheet"][href^="https://fonts.googleapis.com/css2?family=Atkinson"]'),
  ).toHaveCount(1);
  await expect.poll(() => fonts.length, { message: "no Atkinson font file was served" }).toBeGreaterThan(0);
  await expect
    .poll(() =>
      page.evaluate(async () => {
        await document.fonts.ready;
        return ['16px "Atkinson Hyperlegible"', '14px "Atkinson Hyperlegible Mono"'].map((font) => document.fonts.check(font));
      }),
    )
    .toEqual([true, true]);

  const style = (selector: string) =>
    page
      .locator(selector)
      .first()
      .evaluate((element) => {
        const { fontFamily, fontSize, lineHeight, borderRadius } = getComputedStyle(element);
        return { family: fontFamily, size: fontSize, leading: Number.parseFloat(lineHeight), radius: borderRadius };
      });
  const prose = await style("main p[data-reading-text]:not(.pj-lede)");
  expect(prose.family).toContain("Atkinson Hyperlegible");
  expect(prose.family).not.toContain("Mono");
  expect(prose.size).toBe("16px");
  expect(prose.leading).toBeGreaterThanOrEqual(24);
  expect((await style(".site-nav-link")).family).toContain("Atkinson Hyperlegible Mono");

  await page.goto("/docs");
  expect((await style(".cli-cmd")).radius).toBe("0px");
  expect((await style(".cli-cmd code")).family).toContain("Atkinson Hyperlegible Mono");
});

for (const viewport of fixture.viewports) {
  test(`${viewport.id}: every page is accessible, themed and never scrolls sideways`, async ({ page }) => {
    await page.setViewportSize({ width: viewport.width, height: viewport.height });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.addInitScript((theme) => window.localStorage.setItem("peasant-labs-theme", theme), viewport.theme);
    for (const route of fixture.site.routes) {
      await page.goto(route.path);
      await expect(page.locator("html")).toHaveAttribute("data-theme", viewport.theme);
      const accessibility = await new AxeBuilder({ page }).analyze();
      expect(accessibility.violations, `${route.path} at ${viewport.id}`).toEqual([]);
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1),
        `${route.path} scrolls sideways at ${viewport.id}`,
      ).toBe(false);
    }
  });
}
