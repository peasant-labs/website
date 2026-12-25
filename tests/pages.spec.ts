import { expect, test } from "@playwright/test";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { parse } from "yaml";
import { PHONE } from "./landing-fixture";

const headings = parse(readFileSync(resolve("testdata/pages/headings.yaml"), "utf8")) as {
  version: 1;
  wordGap: number;
  paths: string[];
};

/*
 * The project, about and contact pages, checked on what a reader sees. (The
 * project pages' own suite waits on its evidence ledger; these hold the layout
 * meanwhile.)
 */

for (const path of ["/projects/peasant", "/projects/village"]) {
  test(`${path}: the get-started wizard's footer sits under its command, and its step names stay inside it`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(path);
    const wizard = page.locator(".swz").first();
    // scrolled so the command is just at the bottom of the screen: a footer stuck to the screen would cover it
    await wizard.evaluate((box) => {
      const command = box.querySelector(".cli-cmd")!.getBoundingClientRect();
      window.scrollTo({ top: window.scrollY + command.bottom - window.innerHeight + 4, behavior: "instant" });
    });
    const layout = await wizard.evaluate((box) => {
      const command = box.querySelector(".cli-cmd")!.getBoundingClientRect();
      const foot = box.querySelector(".swz-foot")!.getBoundingClientRect();
      const edge = box.getBoundingClientRect();
      const labels = [...box.querySelectorAll(".swz-label")].map((label) => label.getBoundingClientRect());
      return {
        commandAboveFoot: command.bottom <= foot.top + 1,
        labelsInside: labels.every((label) => label.left >= edge.left && label.right <= edge.right),
      };
    });
    expect(layout.commandAboveFoot, "the footer covers the command").toBe(true);
    expect(layout.labelsInside, "a step name overhangs the wizard").toBe(true);
  });
}

test("on a phone the wizard shows its rail, the whole command and its copy button", async ({ browser }) => {
  const context = await browser.newContext(PHONE);
  const page = await context.newPage();
  await page.goto("/projects/peasant");
  const wizard = page.locator(".swz").first();
  await wizard.scrollIntoViewIfNeeded();
  const layout = await wizard.evaluate((box) => {
    const edge = box.getBoundingClientRect();
    const rail = box.querySelector(".swz-head")!.getBoundingClientRect();
    const foot = box.querySelector(".swz-foot")!.getBoundingClientRect();
    const line = box.querySelector<HTMLElement>(".cli-cmd-line")!;
    const copy = box.querySelector(".cli-copy")!.getBoundingClientRect();
    return {
      railAboveFoot: rail.bottom <= foot.top + 1,
      commandWhole: line.scrollWidth <= line.clientWidth + 1,
      copyInside: copy.left >= edge.left && copy.right <= edge.right,
      copyHeight: copy.height,
    };
  });
  expect(layout.railAboveFoot, "the footer covers the rail").toBe(true);
  expect(layout.commandWhole, "the command runs out of its box").toBe(true);
  expect(layout.copyInside, "copy is outside the wizard").toBe(true);
  expect(layout.copyHeight).toBeGreaterThanOrEqual(44);
  await context.close();
});

test("on a phone the contact form's field and button are full-size tap targets", async ({ browser }) => {
  const context = await browser.newContext(PHONE);
  const page = await context.newPage();
  await page.goto("/contact");
  for (const control of [page.getByRole("textbox", { name: /email/ }), page.locator(".pj-contact-form button")]) {
    const box = (await control.first().boundingBox())!;
    expect(box.height).toBeGreaterThanOrEqual(44);
  }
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
});

test("on a phone every control on the project pages is a full tap target", async ({ browser }) => {
  const context = await browser.newContext(PHONE);
  const page = await context.newPage();
  for (const path of ["/projects", "/projects/peasant", "/projects/village"]) {
    await page.goto(path);
    const small = await page.evaluate(() =>
      [...document.querySelectorAll<HTMLElement>("main a.btn, main button")]
        // a term with a definition reads inline with its sentence; quoted transcripts are the viewer's own
        .filter((control) => control.getClientRects().length && !control.matches(".term") && !control.closest("[data-transcript-demo], [inert]"))
        .filter((control) => control.getBoundingClientRect().height < 44)
        .map((control) => control.textContent?.trim() || control.getAttribute("aria-label")),
    );
    expect(small, `${path} has controls under 44px`).toEqual([]);
  }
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
