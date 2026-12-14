import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { NO_ANSWER_MESSAGE, WaitlistFailure, WaitlistField } from "../lib/neurips-waitlist";
import { PHONE } from "./landing-fixture";
import { loadNeuripsFixture } from "./neurips-fixture";

/*
 * /neurips as a reader meets it. The route is answered in the browser in every test, so nothing
 * here reaches Google: by default it refuses, and a test that needs another answer says so.
 */

const { page: copy } = loadNeuripsFixture();

async function answer(page: Page, status: number, body: unknown) {
  await page.route("**/api/waitlist", (route) =>
    route.fulfill({
      status,
      contentType: typeof body === "string" ? "text/html" : "application/json",
      body: typeof body === "string" ? body : JSON.stringify(body),
    }),
  );
}

test.beforeEach(async ({ page }) => {
  await answer(page, 502, { reason: "upstream", fields: [] });
});

const status = (page: Page) => page.locator(".nw-status");
const submit = (page: Page) => page.getByRole("button", { name: copy.submit });

async function fillValid(page: Page) {
  await page.getByLabel(WaitlistField.Name.label, { exact: true }).fill("Ada Example");
  await page.getByLabel(WaitlistField.Email.label, { exact: true }).fill("ada@example.org");
  await page.getByRole("group", { name: WaitlistField.Employment.label }).getByRole("radio", { name: "student" }).check();
  await page
    .getByRole("group", { name: /what would you use peasant for/ })
    .getByRole("checkbox", { name: /^research/ })
    .check();
}

test("the claim, the form's questions in labelled groups, and no accessibility violations", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/neurips");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(copy.heading);
  await expect(page.getByRole("heading", { name: copy.join })).toBeVisible();
  await expect(page.getByRole("heading", { name: copy.what })).toBeVisible();
  await expect(page.getByRole("group", { name: WaitlistField.Employment.label }).getByRole("radio")).toHaveCount(7);
  await expect(page.getByRole("group", { name: /what would you use peasant for/ }).getByRole("checkbox")).toHaveCount(4);
  await expect(page.getByRole("group", { name: /which of these do you care about/ }).getByRole("checkbox")).toHaveCount(9);
  await expect(page.getByRole("link", { name: copy.privacy.label })).toHaveAttribute("href", copy.privacy.href);
  await expect(submit(page)).toBeVisible();

  const accessibility = await new AxeBuilder({ page }).include("main").analyze();
  expect(accessibility.violations, JSON.stringify(accessibility.violations, null, 2)).toEqual([]);
});

test("an empty submit marks the questions, focuses the first and sends nothing", async ({ page }) => {
  await page.goto("/neurips");
  let posts = 0;
  page.on("request", (request) => {
    if (request.url().endsWith("/api/waitlist")) posts += 1;
  });
  await submit(page).click();

  const name = page.getByLabel(WaitlistField.Name.label, { exact: true });
  await expect(name).toBeFocused();
  await expect(name).toHaveAttribute("aria-invalid", "true");
  await expect(name).toHaveAccessibleDescription(WaitlistField.Name.message);
  await expect(page.getByLabel(WaitlistField.Email.label, { exact: true })).toHaveAccessibleDescription(
    WaitlistField.Email.message,
  );
  await expect(
    page.getByRole("group", { name: WaitlistField.Employment.label }).getByRole("radio").first(),
  ).toHaveAccessibleDescription(WaitlistField.Employment.message);
  await expect(status(page)).toHaveText(WaitlistFailure.Validation.label);
  expect(posts).toBe(0);

  // answering a question clears its mark
  await name.fill("Ada");
  await expect(name).not.toHaveAttribute("aria-invalid", "true");
});

test("picking other asks for the text, and leaving it empty marks it", async ({ page }) => {
  await page.goto("/neurips");
  await fillValid(page);
  await page.getByRole("group", { name: WaitlistField.Employment.label }).getByRole("radio", { name: "other" }).check();
  const other = page.getByLabel(WaitlistField.EmploymentOther.label);
  await expect(other).toBeVisible();
  await submit(page).click();
  await expect(other).toBeFocused();
  await expect(other).toHaveAccessibleDescription(WaitlistField.EmploymentOther.message);
});

test("a recorded response shows the confirmation and moves focus to it", async ({ page }) => {
  await answer(page, 200, { ok: true });
  await page.goto("/neurips");
  await fillValid(page);
  const sent = page.waitForRequest((request) => request.url().endsWith("/api/waitlist"));
  await submit(page).click();
  expect((await sent).postDataJSON()).toEqual({
    name: "Ada Example",
    email: "ada@example.org",
    employment: "student",
    employmentOther: "",
    organization: "",
    use: ["research"],
    useOther: "",
    care: [],
    website: "",
  });
  const done = page.getByRole("heading", { name: copy.done });
  await expect(done).toBeFocused();
  await expect(done).toBeInViewport();
  await expect(status(page)).toHaveText("we'll email you when early access opens.");
  await expect(page.locator("[data-waitlist-form]")).toHaveCount(0);
});

test("a refused response keeps the answers and lets the person send them again", async ({ page }) => {
  await page.goto("/neurips");
  await fillValid(page);
  await submit(page).click();
  await expect(status(page)).toHaveText(WaitlistFailure.Upstream.label);
  await expect(page.getByLabel(WaitlistField.Name.label, { exact: true })).toHaveValue("Ada Example");
  await expect(submit(page)).toBeEnabled();

  await answer(page, 200, { ok: true });
  await submit(page).click();
  await expect(page.getByRole("heading", { name: copy.done })).toBeFocused();
});

test("a rate-limited answer and an unreadable answer each say what to do", async ({ page }) => {
  await answer(page, 429, { reason: "rate_limited", fields: [] });
  await page.goto("/neurips");
  await fillValid(page);
  await submit(page).click();
  await expect(status(page)).toHaveText(WaitlistFailure.RateLimited.label);

  await answer(page, 500, "<html>proxy error</html>");
  await submit(page).click();
  await expect(status(page)).toHaveText(NO_ANSWER_MESSAGE);
});

test("on a phone the form follows the claim, nothing runs off the side, and the choices are full tap targets", async ({
  browser,
}) => {
  const context = await browser.newContext(PHONE);
  const page = await context.newPage();
  await page.goto("/neurips");
  const top = async (selector: string) => (await page.locator(selector).boundingBox())!.y;
  expect(await top("h1")).toBeLessThan(await top(".nw-join"));
  expect(await top(".nw-join")).toBeLessThan(await top(".nw-what"));
  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
  expect((await submit(page).boundingBox())!.height).toBeGreaterThanOrEqual(44);
  expect((await page.locator(".nw-options .is-radio").first().boundingBox())!.height).toBeGreaterThanOrEqual(44);
  await context.close();
});
