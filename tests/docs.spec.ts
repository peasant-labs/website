import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { parse } from "yaml";
import { loadLandingFixture, PHONE } from "./landing-fixture";

type AnchorsFixture = { version: 1; pages: Array<{ path: string; ids: string[] }> };
type SearchFixture = {
  version: 1;
  cases: Array<{ query: string; href: string }>;
  openers: Array<{ key: string }>;
};

const anchors = parse(readFileSync(resolve("testdata/docs/anchors.yaml"), "utf8")) as AnchorsFixture;
const llms = parse(readFileSync(resolve("testdata/docs/llms.yaml"), "utf8")) as {
  path: string;
  opens: string;
  rules: string[];
  headings: string[];
  commands: string[];
};
const agentPages = parse(readFileSync(resolve("testdata/docs/agent-pages.yaml"), "utf8")) as {
  start: string;
  pages: Array<{ path: string; maxWords: number; headings: string[]; says: string[]; commands: string[]; never: string[] }>;
};
const search = parse(readFileSync(resolve("testdata/docs/search.yaml"), "utf8")) as SearchFixture;
const landing = parse(readFileSync(resolve("testdata/landing/landing.yaml"), "utf8")) as {
  posts: Array<{ slug: string }>;
  docsNavigation: string[];
  docsShortcuts: string[];
};

test("every docs address the apps link to still lands on its section", async ({ page }) => {
  for (const { path, ids } of anchors.pages) {
    await page.goto(path);
    for (const id of ids) {
      await expect(page.locator(`[id="${id}"]`), `${path}#${id} is gone`).toHaveCount(1);
    }
  }
});

test("the search index holds every docs page, every linked section and every post", async ({ request }) => {
  const response = await request.get("/docs/search-index.json");
  expect(response.status()).toBe(200);
  const index = (await response.json()) as { docs: Array<{ href: string; text: string }> };
  const hrefs = new Set(index.docs.map((doc) => doc.href));
  for (const { path, ids } of anchors.pages) {
    expect(hrefs.has(path), `${path} is not indexed`).toBe(true);
    for (const id of ids) expect(hrefs.has(`${path}#${id}`), `${path}#${id} is not indexed`).toBe(true);
  }
  for (const post of landing.posts) expect(hrefs.has(`/blog/${post.slug}`), `${post.slug} is not indexed`).toBe(true);
  for (const doc of index.docs) expect(doc.text.length, `${doc.href} is indexed empty`).toBeGreaterThan(0);
});

test("the guide for agents holds its rules and names every docs page, linked section and command", async ({ page, request }) => {
  const response = await request.get(llms.path);
  expect(response.status()).toBe(200);
  expect(response.headers()["content-type"]).toContain("text/plain");
  const text = await response.text();
  expect(text.startsWith(llms.opens), text.slice(0, 200)).toBe(true);
  for (const rule of llms.rules) expect(text).toContain(rule);
  expect([...text.matchAll(/^## (.+)$/gm)].map((match) => match[1])).toEqual(llms.headings);

  const links = [...text.matchAll(/^- \[(.+)\]\(https:\/\/peasantlabs\.org(\/[^)]*)\)/gm)].map((match) => ({ label: match[1]!, href: match[2]! }));
  const hrefs = links.map(({ href }) => href);
  for (const { path, ids } of anchors.pages) {
    expect(hrefs).toContain(path);
    if (path === "/docs") for (const id of ids) expect(hrefs).toContain(`${path}#${id}`);
  }
  for (const command of llms.commands) expect(links.map(({ label }) => label)).toContain(`\`${command}\``);

  await page.goto("/docs");
  const shown = await page.locator("#cli dt code").allTextContents();
  expect(links.filter(({ href }) => href === "/docs#cli").slice(1).map(({ label }) => label)).toEqual(shown.map((command) => `\`${command}\``));
});

test("the prompt names a page an agent can follow, and llms.txt lists it and the page it leads to", async ({ request }) => {
  const prompt = loadLandingFixture().install.harness.prompt.join(" ");
  const address = new URL(prompt.match(/https:\/\/[^ ]+/)![0]);
  expect(address.pathname).toBe(agentPages.start);

  const guide = await (await request.get(llms.path)).text();
  for (const page of agentPages.pages) {
    const response = await request.get(page.path);
    expect(response.status(), page.path).toBe(200);
    expect(response.headers()["content-type"]).toContain("text/plain");
    const text = await response.text();
    expect(text.trim().split(/\s+/).length, `words in ${page.path}`).toBeLessThan(page.maxWords);
    expect([...text.matchAll(/^## (.+)$/gm)].map((match) => match[1])).toEqual(page.headings);
    for (const words of [...page.says, ...page.commands]) expect(text, page.path).toContain(words);
    for (const words of page.never) expect(text.toLowerCase(), page.path).not.toContain(words);

    // the addresses it sends an agent to on this site are served
    for (const path of new Set([...text.matchAll(/https:\/\/peasantlabs\.org(\/[\w./-]*\w)/g)].map((match) => match[1]!))) {
      expect((await request.get(path)).status(), path).toBe(200);
    }
    expect(guide).toContain(`](${address.origin}${page.path})`);
  }
});

async function assertPhoneCommandWrap(page: Page, address: string) {
  // Tabs retain hidden panels. Measure the rendered commands after selecting
  // each platform below, including all of the detailed reference commands.
  const commands = page.locator(".dx-cmd .cli-cmd-line code:visible");
  await expect(commands.first(), `${address}: no command is rendered`).toBeVisible();
  for (const lines of await commands.evaluateAll((codes) =>
    codes.map((code) => {
      const range = document.createRange();
      const rows = new Map<number, string>();
      const walker = document.createTreeWalker(code, NodeFilter.SHOW_TEXT);
      while (walker.nextNode()) {
        const text = walker.currentNode as Text;
        for (let index = 0; index < text.length; index += 1) {
          range.setStart(text, index);
          range.setEnd(text, index + 1);
          const top = Math.round(range.getBoundingClientRect().top);
          rows.set(top, (rows.get(top) ?? "") + text.data[index]);
        }
      }
      return [...rows.values()].map((row) => row.trim());
    }),
  )) {
    for (const line of lines.slice(0, -1)) {
      expect(line, `${address}: "${lines.join(" / ")}" wraps inside a word`).not.toMatch(/-$/);
    }
  }
}

test("on a phone no docs command wraps at a hyphen inside a word", async ({ browser }) => {
  const context = await browser.newContext(PHONE);
  const page = await context.newPage();
  for (const { path } of anchors.pages) {
    await page.goto(path);
    const tabs = page.getByRole("tablist", { name: "operating system" });
    if (await tabs.count()) {
      for (const platform of loadLandingFixture().install.platforms) {
        const tab = tabs.getByRole("tab", { name: platform.label, exact: true });
        await tab.click();
        await expect(tab).toHaveAttribute("aria-selected", "true");
        const panel = page.getByRole("tabpanel", { name: platform.label, exact: true });
        await expect(panel).toBeVisible();
        await expect(panel.locator(".cli-cmd-line code")).toContainText(platform.command);
        await assertPhoneCommandWrap(page, `${path}: ${platform.label}`);
      }
    } else {
      await assertPhoneCommandWrap(page, path);
    }
  }
  await context.close();
});

test("every shortcut opens search with the field focused, and esc gives focus back", async ({ page }) => {
  await page.goto("/docs/guides/evals");
  for (const { key } of search.openers) {
    await page.locator("main h1").click();
    await page.keyboard.press(key);
    const field = page.getByRole("combobox", { name: "search the docs and blog" });
    await expect(field, `${key} did not open search`).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(field).toHaveCount(0);
  }
  const trigger = page.getByRole("complementary", { name: "docs" }).getByRole("button", { name: /search/ });
  await trigger.click();
  await expect(page.getByRole("dialog", { name: "search the docs and blog" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(trigger).toBeFocused();
});

test("a search for a section lands on that section", async ({ page }) => {
  for (const { query, href } of search.cases) {
    await page.goto("/docs");
    await page.keyboard.press("Control+k");
    await page.getByRole("combobox").fill(query);
    const first = page.getByRole("option").first();
    await expect(first, `"${query}" has no result`).toBeVisible();
    await expect(first).toHaveAttribute("aria-selected", "true");
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL((url) => `${url.pathname}${url.hash}` === href);
    const [, id] = href.split("#");
    if (id) await expect(page.locator(`[id="${id}"]`)).toBeInViewport();
  }
});

test("a search with no match names the query", async ({ page }) => {
  await page.goto("/docs");
  await page.keyboard.press("Control+k");
  await page.getByRole("combobox").fill("zzqqzz");
  await expect(page.locator(".cp-empty")).toContainText("zzqqzz");
  const accessibility = await new AxeBuilder({ page }).include(".dx-search").analyze();
  expect(accessibility.violations).toEqual([]);
});

test("on a phone search opens from the drawer as a full-screen sheet", async ({ browser }) => {
  const context = await browser.newContext(PHONE);
  const page = await context.newPage();
  await page.goto("/docs");
  await page.getByRole("button", { name: "open the menu" }).tap();
  await page.getByRole("button", { name: /search/ }).tap();
  const panel = page.getByRole("dialog", { name: "search the docs and blog" });
  await expect(panel).toBeVisible();
  // full width once the opening motion settles
  const viewport = page.viewportSize()!;
  await expect.poll(async () => (await panel.boundingBox())?.width).toBe(viewport.width);
  await page.getByRole("combobox").fill("prune");
  await expect(page.getByRole("option").first()).toContainText("remove indexed sessions");
  const accessibility = await new AxeBuilder({ page }).include(".dx-search").analyze();
  expect(accessibility.violations).toEqual([]);
  await page.getByRole("button", { name: "close" }).tap();
  await expect(panel).toHaveCount(0);
  await context.close();
});

test("on a phone, closing search gives focus to a control the reader can see", async ({ browser }) => {
  const context = await browser.newContext(PHONE);
  const page = await context.newPage();
  await page.goto("/docs");
  const menu = page.getByRole("button", { name: "open the menu" });
  for (const close of ["Escape", "close"] as const) {
    await menu.tap();
    await page.getByRole("button", { name: /search/ }).tap();
    await expect(page.getByRole("dialog", { name: "search the docs and blog" })).toBeVisible();
    if (close === "Escape") await page.keyboard.press("Escape");
    else await page.getByRole("button", { name: "close" }).tap();
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await expect(menu, `after ${close}`).toBeFocused();
    await expect(menu).toBeVisible();
  }
  await context.close();
});

test("the docs sidebar puts pages first and search near the footer without community", async ({ page }) => {
  await page.goto("/docs");
  const sidebar = page.getByRole("complementary", { name: "docs" });
  const groups = sidebar.locator(".asb-scroll nav");
  expect(await groups.evaluateAll((items) => items.map((item) => item.getAttribute("aria-label")))).toEqual(landing.docsNavigation);
  const shortcuts = sidebar.getByRole("navigation", { name: "shortcuts" });
  const labels = await shortcuts.locator(".asb-label").allTextContents();
  expect(labels.map((label) => label.trim())).toEqual(landing.docsShortcuts);
  await expect(sidebar.getByText("community", { exact: true })).toHaveCount(0);
  await expect(sidebar.locator('a[href*="village.peasantlabs.org"]:not(.asb-account), a[href*="localhost:8690"]')).toHaveCount(0);
});
