import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { parse } from "yaml";
import { INSTALL } from "../lib/landing";
import { PHONE } from "./landing-fixture";

/* /neurips as a reader meets it: the paper's claim, then the same install command as the landing page */

const copy = parse(readFileSync(resolve("testdata/neurips/page.yaml"), "utf8")) as {
  version: 1;
  heading: string;
  claim: string;
  install: string;
  what: string;
  absent: string[];
};

test("the claim, the landing's install command, and no form or accessibility violations", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/neurips");
  const main = page.locator("main");
  await expect(main.getByRole("heading", { level: 1 })).toHaveText(copy.heading);
  await expect(main).toContainText(copy.claim);
  await expect(main.getByRole("heading", { name: copy.what })).toBeVisible();
  await expect(main.locator("form, input, textarea")).toHaveCount(0);
  for (const words of copy.absent) await expect(main).not.toContainText(new RegExp(words, "i"));

  const install = page.getByRole("region", { name: copy.install });
  for (const platform of INSTALL.platforms) {
    await install.getByRole("tab", { name: platform.label }).click();
    await install.getByRole("button", { name: /^copy / }).click();
    expect(await page.evaluate(() => navigator.clipboard.readText()), platform.id).toBe(platform.command);
  }
  // the page's own call to action is the only one
  await expect(page.locator("[data-footer-cta]")).toHaveCount(0);

  const accessibility = await new AxeBuilder({ page }).include("main").analyze();
  expect(accessibility.violations, JSON.stringify(accessibility.violations, null, 2)).toEqual([]);
});

test("on a phone the command follows the claim, whole, and nothing runs off the side", async ({ browser }) => {
  const context = await browser.newContext(PHONE);
  const page = await context.newPage();
  await page.goto("/neurips");
  const top = async (selector: string) => (await page.locator(selector).boundingBox())!.y;
  expect(await top("h1")).toBeLessThan(await top(".nw-install"));
  expect(await top(".nw-install")).toBeLessThan(await top(".nw-what"));
  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
  const line = page.locator(".nw-install .cli-cmd-line:visible");
  expect(await line.evaluate((box) => box.scrollWidth - box.clientWidth)).toBeLessThanOrEqual(1);
  for (const control of await page.locator(".nw-install :is(.tab, .cli-copy):visible").all()) {
    expect((await control.boundingBox())!.height).toBeGreaterThanOrEqual(44);
  }
  await context.close();
});
