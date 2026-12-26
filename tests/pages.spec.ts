import { expect, test } from "@playwright/test";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { parse } from "yaml";
import { CONTACT_EMAIL } from "../lib/site";
import { PHONE } from "./landing-fixture";

const headings = parse(readFileSync(resolve("testdata/pages/headings.yaml"), "utf8")) as {
  version: 1;
  wordGap: number;
  paths: string[];
};

/*
 * The project, about and contact pages, checked on what a reader sees.
 */

test("/contact is one email link, a full-size tap target on a phone, and asks for nothing", async ({ browser }) => {
  const context = await browser.newContext(PHONE);
  const page = await context.newPage();
  await page.goto("/contact");
  const main = page.locator("main");
  const email = main.getByRole("link");
  await expect(email).toHaveCount(1);
  await expect(email).toHaveText(CONTACT_EMAIL);
  await expect(email).toHaveAttribute("href", `mailto:${CONTACT_EMAIL}`);
  expect((await email.boundingBox())!.height).toBeGreaterThanOrEqual(44);
  await expect(main.locator("form, input, textarea, button")).toHaveCount(0);
  await context.close();
});

test("/about says who we are, not that it will later, in sentence-case prose", async ({ page }) => {
  await page.goto("/about");
  const main = page.locator("main");
  await expect(main).not.toContainText("will carry");
  // prose is written in sentence case; only the interface's own labels are lowercase
  for (const paragraph of await main.locator("p").allTextContents()) {
    expect(paragraph.trim()[0], paragraph).toMatch(/[A-Z]/);
  }
  await expect(main.getByRole("link", { name: "our blog" })).toHaveAttribute("href", "/blog");
  // a person is their name and links: no picture, and no empty box standing in for one
  for (const person of await main.locator(".ab-person").all()) {
    await expect(person.locator(":scope > *").first()).toHaveClass("ab-person-name");
  }
});

test("on a phone every control on /projects is a full tap target", async ({ browser }) => {
  const context = await browser.newContext(PHONE);
  const page = await context.newPage();
  await page.goto("/projects");
  const small = await page.evaluate(() =>
    [...document.querySelectorAll<HTMLElement>("main a.btn, main button")]
      // a term with a definition reads inline with its sentence; quoted transcripts are the viewer's own
      .filter((control) => control.getClientRects().length && !control.matches(".term") && !control.closest("[data-transcript-demo], [inert]"))
      .filter((control) => control.getBoundingClientRect().height < 44)
      .map((control) => control.textContent?.trim() || control.getAttribute("aria-label")),
  );
  expect(small, "/projects has controls under 44px").toEqual([]);
  await context.close();
});

test("every page's headings close their words by one measure, and a name in the reading face keeps its spaces", async ({ page }) => {
  for (const path of headings.paths) {
    await page.goto(path);
    const shown = await page.locator(".site-shell, .dx-app").first().evaluate((shell) =>
      [...shell.querySelectorAll<HTMLElement>("h1, h2, h3, h4")]
        .filter((heading) => heading.checkVisibility() && !heading.closest(".lp-viewer, .lp-phone, .scn-screen"))
        .map((heading) => {
          const style = getComputedStyle(heading);
          return {
            text: heading.textContent!.trim(),
            mono: /mono/i.test(style.fontFamily.split(",")[0]!),
            gap: Math.round((parseFloat(style.wordSpacing) / parseFloat(style.fontSize)) * 100) / 100,
          };
        }),
    );
    expect(shown.length, path).toBeGreaterThan(0);
    for (const { text, mono, gap } of shown) {
      if (mono) expect(gap, `${path}: "${text}"`).toBe(headings.wordGap);
      else expect(gap, `${path}: "${text}"`).toBeGreaterThanOrEqual(0);
    }
  }
});
