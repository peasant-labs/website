import { expect, test, type Locator, type Page } from "@playwright/test";
import { loadLandingFixture, PHONE } from "./landing-fixture";
import { openViewerFilters } from "./landing-viewer";

const fixture = loadLandingFixture();

test("on a phone the header is the mark and one menu button, and the menu behaves", async ({ browser }) => {
  const context = await browser.newContext(PHONE);
  const page = await context.newPage();
  await page.goto("/");
  const header = page.locator(".site-bar");
  await expect(header.getByRole("navigation", { name: "site" })).toBeHidden();
  const button = header.getByRole("button", { name: "open the menu" });
  await expect(button).toHaveAttribute("aria-expanded", "false");
  await expect(button).toHaveAttribute("aria-controls", "site-sheet");
  const box = await button.boundingBox();
  expect(box!.width).toBeGreaterThanOrEqual(44);
  expect(box!.height).toBeGreaterThanOrEqual(44);

  await button.tap();
  const close = header.getByRole("button", { name: "close the menu" });
  await expect(close).toHaveAttribute("aria-expanded", "true");
  const menu = page.getByRole("navigation", { name: "menu" });
  expect(
    await menu.getByRole("link").evaluateAll((links) =>
      links.map((link) => ({ label: link.textContent?.trim(), href: link.getAttribute("href") })),
    ),
  ).toEqual(fixture.header.menu);
  await expect(menu.getByRole("link").first()).toBeFocused();
  const sheet = page.locator("#site-sheet");
  await expect(sheet.getByRole("link", { name: fixture.header.login.label })).toHaveAttribute(
    "href",
    fixture.header.login.href,
  );
  // install lives on the page and in the footer, never in the header
  await expect(sheet.getByText(fixture.footer.cta.primary.label)).toHaveCount(0);
  await expect(sheet.locator("[data-theme-toggle]")).toBeVisible();
  // the sheet fills the screen under the bar, so none of the page shows below it
  await expect
    .poll(async () => {
      const bottom = await sheet.evaluate((element) => element.getBoundingClientRect().bottom);
      return Math.abs(bottom - PHONE.viewport.height);
    })
    .toBeLessThanOrEqual(1);
  // the page behind does not scroll while the menu is open
  expect(await page.evaluate(() => document.documentElement.style.overflow)).toBe("hidden");

  // focus stays inside: past the last stop, tab comes back to the button
  const stops = await sheet.locator("a:visible, button:visible").count();
  for (let index = 0; index < stops; index += 1) await page.keyboard.press("Tab");
  await expect(close).toBeFocused();

  await page.keyboard.press("Escape");
  await expect(button).toHaveAttribute("aria-expanded", "false");
  await expect(button).toBeFocused();
  expect(await page.evaluate(() => document.documentElement.style.overflow)).toBe("");

  // its button closes it, and so does following a link
  await button.tap();
  await expect(close).toHaveAttribute("aria-expanded", "true");
  await close.tap();
  await expect(button).toHaveAttribute("aria-expanded", "false");
  await button.tap();
  await menu.getByRole("link", { name: "blog" }).tap();
  await expect(page).toHaveURL(/\/blog$/);
  await context.close();
});

test("on a wide screen the header steps away while reading down and never offers install", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  const header = page.locator(".site-bar");
  await expect(header).toHaveAttribute("data-scrolled", "false");
  await page.mouse.wheel(0, 1500);
  await expect(header).toHaveAttribute("data-hidden", "true");
  await expect(header).toHaveAttribute("data-scrolled", "true");
  await page.mouse.wheel(0, -400);
  await expect(header).toHaveAttribute("data-hidden", "false");
  await expect(header.getByText(fixture.footer.cta.primary.label)).toHaveCount(0);
  await expect(header.getByRole("button", { name: "open the menu" })).toBeHidden();
});

test("the agents drift past under the hero, hold when hovered, and stand still for reduced motion", async ({
  page,
}) => {
  await page.goto("/");
  const band = page.locator("[data-agents]");
  // one row is the list a screen reader hears, each name led by its mark; the loop's copies are hidden
  const list = band.getByRole("list", { name: fixture.agents.label });
  await expect(list.getByRole("listitem")).toHaveText(fixture.agents.names);
  await expect(list.locator("svg.brand")).toHaveCount(fixture.agents.names.length);
  await expect(band.locator('ul[aria-hidden="true"]')).toHaveCount(3);

  const track = band.locator(".lp-agents-track");
  await band.scrollIntoViewIfNeeded();
  await expect(band).toHaveAttribute("data-playing", "true");
  expect(await track.evaluate((element) => getComputedStyle(element).animationName)).toBe("lp-agents");
  expect(await track.evaluate((element) => getComputedStyle(element).animationPlayState)).toBe("running");
  await band.hover();
  expect(await track.evaluate((element) => getComputedStyle(element).animationPlayState)).toBe("paused");
  // one lap long at least as the screen is wide: wherever the row stands, no harness is in view twice
  for (const width of fixture.agents.widths) {
    await page.setViewportSize({ width, height: 900 });
    const [lap, widest] = await band.locator("ul").first().evaluate((row) => [
      row.getBoundingClientRect().width,
      Math.max(...[...row.children].map((item) => item.getBoundingClientRect().width)),
    ]);
    expect(lap! - widest!, `the row at ${width}`).toBeGreaterThanOrEqual(width);
  }
  await page.setViewportSize({ width: 1280, height: 720 });
  // off screen it holds as well
  await page.mouse.move(0, 0);
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  await expect(band).toHaveAttribute("data-playing", "false");

  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await expect(band.locator("ul")).toHaveCount(1);
  expect(await track.evaluate((element) => getComputedStyle(element).animationName)).toBe("none");
});

test("one demo stands on the page's column, its messages under it in level rows of equal cards", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  for (const { name, width, inRow } of fixture.session.stage.layouts) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/");
    const stage = page.locator("#session .lp-session-stage");
    await stage.scrollIntoViewIfNeeded();
    const demo = stage.locator(width < 768 ? "[data-session-phone]" : ".lp-session-win");
    await expect(demo.locator(".txn-turn").first(), name).toBeVisible();
    // one window at most: nothing stands behind the demo
    await expect(page.locator("#session .mac-win").filter({ visible: true })).toHaveCount(width < 768 ? 0 : 1);
    const reader = (await demo.boundingBox())!;
    const bubbles = await stage.locator(".lp-msg").evaluateAll((items) =>
      items.map((item) => {
        const box = item.getBoundingClientRect();
        return { x: box.x, y: box.y + 0, right: box.right, bottom: box.bottom, cut: item.scrollWidth - item.clientWidth };
      }),
    );
    const boxes = await demo.evaluate((element) => { const box = element.getBoundingClientRect(); return { y: box.y, bottom: box.bottom, right: box.right }; });
    expect(bubbles).toHaveLength(fixture.messages.items.length);
    expect(bubbles[0]!.y - boxes.bottom, `the messages stand clear of the demo, ${name}`).toBeGreaterThanOrEqual(fixture.session.stage.messagesClear);
    for (const [index, bubble] of bubbles.entries()) {
      const at = `message ${index + 1}, ${name}`;
      expect(bubble.x, at).toBeGreaterThanOrEqual(0);
      expect(bubble.right, at).toBeLessThanOrEqual(width);
      expect(bubble.cut, at).toBeLessThanOrEqual(0);
      expect(bubble.y, `${at} follows the demo`).toBeGreaterThanOrEqual(boxes.bottom);
      for (const other of bubbles.slice(index + 1)) {
        const apart = other.x >= bubble.right || other.right <= bubble.x || other.y >= bubble.bottom || other.bottom <= bubble.y;
        expect(apart, `${at} overlaps another`).toBe(true);
      }
    }
    // the demo keeps the page's column, the edges the sections before it stand on
    const column = (await page.locator("#install .gs").boundingBox())!;
    expect(Math.abs(reader.x - column.x), `the demo starts at the column, ${name}`).toBeLessThan(1);
    expect(Math.abs(reader.width - column.width), `the demo fills the column, ${name}`).toBeLessThan(1);
    for (let start = 0; start < bubbles.length; start += inRow) {
      const row = bubbles.slice(start, start + inRow);
      expect(Math.abs(row[0]!.x - reader.x), `a row starts at the demo's edge, ${name}`).toBeLessThan(1);
      expect(Math.abs(row.at(-1)!.right - boxes.right), `a row ends at the demo's edge, ${name}`).toBeLessThan(1);
      for (const card of row) {
        expect(Math.abs(card.y - row[0]!.y) + Math.abs(card.bottom - row[0]!.bottom), `a row is level, ${name}`).toBeLessThan(1);
        expect(Math.abs(card.right - card.x - (row[0]!.right - row[0]!.x)), `its cards are equally wide, ${name}`).toBeLessThan(1);
      }
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), name).toBe(0);
  }
});

test("the transcript browser fits at a tablet's width, a long line scrolling inside its own block", async ({
  browser,
}) => {
  for (const width of [768]) {
    const context = await browser.newContext({ ...PHONE, viewport: { width, height: 900 } });
    const page = await context.newPage();
    await page.goto("/");
    const viewer = page.locator("#session [data-session-viewer]");
    await viewer.scrollIntoViewIfNeeded();
    // the tool call whose result carries the redacted key, opened in place
    const env = viewer.locator(".tc-head", { hasText: ".env" }).first();
    await env.scrollIntoViewIfNeeded();
    await env.tap();
    const result = env.locator("xpath=..").locator("pre").first();
    await expect(result).toContainText("<AWS_ACCESS_KEY>");
    const fit = await result.evaluate((box) => ({
      page: document.documentElement.scrollWidth - window.innerWidth,
      // a line wider than the window scrolls inside the code block, as in the transcript browser itself
      contained: box.scrollWidth <= box.clientWidth || /auto|scroll/.test(getComputedStyle(box).overflowX),
    }));
    expect(fit, `the transcript browser does not fit at ${width}`).toEqual({ page: 0, contained: true });
    await context.close();
  }
});

test("on a phone the session is a short slice at the column's width, its redacted key read whole", async ({
  browser,
}) => {
  for (const width of fixture.session.phone.widths) {
    const context = await browser.newContext({ ...PHONE, viewport: { width, height: 844 } });
    const page = await context.newPage();
    await page.goto("/");
    const section = page.locator("#session");
    const slice = section.locator("[data-session-phone]");
    await slice.scrollIntoViewIfNeeded();
    // no window: no browser chrome around the slice
    await expect(section.locator(".lp-session-win")).toBeHidden();
    await expect(section.locator(".mac-win").filter({ visible: true })).toHaveCount(0);
    await expect(slice).toBeVisible();
    const turnHeadings = slice.locator(".txn-turn-heading");
    await expect(turnHeadings).not.toHaveCount(0);
    expect(await turnHeadings.evaluateAll((headings) => headings.map((heading) => heading.tagName)))
      .toEqual(Array(await turnHeadings.count()).fill(`H${fixture.session.phone.headingLevel}`));
    // the prompt, the tool call that read .env open on its redacted key, and the commit with its churn
    await expect(slice.locator(".txn-turn.user")).toContainText(fixture.session.phone.prompt);
    const env = slice.locator(".tc-head", { hasText: fixture.session.phone.tool });
    await expect(env).toHaveAttribute("aria-expanded", "true");
    const result = env.locator("xpath=..").locator("pre");
    await expect(result).toContainText(`${fixture.session.phone.key}${fixture.session.phone.marker}`);
    await expect(slice.locator(".lp-phone-commit")).toContainText(fixture.session.phone.commit);
    await expect(slice.locator(".lp-phone-commit")).toContainText(fixture.session.phone.stat);

    const layout = await slice.evaluate((element, marker) => {
      const pre = element.querySelector("pre")!;
      // the marker sits on one line, never split by a wrap
      const node = [...pre.childNodes].find((child) => child.textContent?.includes(marker))!;
      const range = document.createRange();
      const at = node.textContent!.indexOf(marker);
      range.setStart(node, at);
      range.setEnd(node, at + marker.length);
      const texts = [...element.querySelectorAll("*")].filter(
        (item) => item.getClientRects().length && [...item.childNodes].some((child) => child.nodeType === 3 && child.textContent?.trim()),
      );
      const targets = [...element.querySelectorAll("button")].filter((item) => item.getClientRects().length);
      return {
        page: document.documentElement.scrollWidth - window.innerWidth,
        width: Math.round(element.getBoundingClientRect().width),
        column: Math.round(element.closest("section")!.querySelector(".lp-head")!.getBoundingClientRect().width),
        overflowing: [...element.children].filter((child) => child.getBoundingClientRect().right > window.innerWidth).length,
        markerLines: new Set([...range.getClientRects()].map((rect) => Math.round(rect.top))).size,
        smallestText: Math.min(...texts.map((item) => parseFloat(getComputedStyle(item).fontSize))),
        smallestTarget: Math.min(...targets.map((item) => item.getBoundingClientRect().height)),
      };
    }, fixture.session.phone.marker);
    expect(layout, `the slice at ${width}`).toMatchObject({ page: 0, overflowing: 0, markerLines: 1 });
    expect(layout.width).toBe(layout.column);
    expect(layout.smallestText, `text under 14px at ${width}`).toBeGreaterThanOrEqual(14);
    expect(layout.smallestTarget, `a target under 44px at ${width}`).toBeGreaterThanOrEqual(44);

    // the tool call closes and opens on the reader's tap, and on nothing else
    await env.tap();
    await expect(env).toHaveAttribute("aria-expanded", "false");
    await env.tap();
    await expect(env).toHaveAttribute("aria-expanded", "true");
    await context.close();
  }
});

test("pictures grow their dots in once, and only when motion is allowed", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("html")).toHaveClass(/js-reveal/);
  await expect(page.locator("#hero-title")).toHaveAttribute("data-shown", "true");
  const art = page.locator(".lp-vision-art");
  await art.scrollIntoViewIfNeeded();
  await expect(art).toHaveAttribute("data-revealed", "done", { timeout: 5000 });

  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await expect(page.locator("html")).not.toHaveClass(/js-reveal/);
  expect(
    await page.locator(".lp-vision-art .art-img").first().evaluate((image) => getComputedStyle(image).maskImage),
  ).toBe("none");
});

test("a heading that mounts after load is still revealed", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("html")).toHaveClass(/js-reveal/);
  await page.evaluate(() => {
    const late = document.createElement("p");
    late.id = "late";
    late.dataset.fade = "";
    late.textContent = "late";
    document.querySelector("#hero-title")!.after(late);
  });
  await expect(page.locator("#late")).toHaveAttribute("data-shown", "true");
});

/** what the hero film did on the page: every state it wore, and the layout shift the reader saw */
async function watchFilm(page: Page) {
  await page.addInitScript(() => {
    const log = { shift: 0, largest: [] as string[] };
    Object.assign(window, { filmLog: log });
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) log.largest.push((entry as unknown as { element?: Element }).element?.className ?? "");
    }).observe({ type: "largest-contentful-paint", buffered: true });
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries() as Array<PerformanceEntry & { value: number }>) log.shift += entry.value;
    }).observe({ type: "layout-shift", buffered: true });
  });
}
const shiftOf = (page: Page) => page.evaluate(() => (window as unknown as { filmLog: { shift: number } }).filmLog.shift);
/** what the browser timed the page's arrival by, each larger than the one before */
const largestOf = (page: Page) =>
  page.evaluate(() => (window as unknown as { filmLog: { largest: string[] } }).filmLog.largest);
/** the film's files as they are asked for, by name */
function filmRequests(page: Page) {
  const names: string[] = [];
  page.on("request", (request) => {
    const name = new URL(request.url()).pathname.split("/").at(-1)!;
    if (name.endsWith(".mp4")) names.push(name);
  });
  return names;
}
/** where layout puts the film, whatever its entrance is doing to it */
const placeOf = (film: Locator) =>
  film.evaluate((figure: HTMLElement) => ({ top: figure.offsetTop, left: figure.offsetLeft, width: figure.offsetWidth, height: figure.offsetHeight }));
const clockOf = (film: Locator) => film.locator("video").evaluate((video: HTMLVideoElement) => video.currentTime);

test("the hero's film stays inside its budget", async ({ request }) => {
  for (const { file, max } of fixture.hero.film.budgets) {
    const response = await request.get(`/art/${file}`);
    expect(response.status(), file).toBe(200);
    expect((await response.body()).length, `${file} grew past its budget`).toBeLessThanOrEqual(max);
  }
});

for (const { name, width, colorScheme, file } of fixture.hero.layouts) {
  test(`the hero shows a still, then plays its film without moving the page: ${name}`, async ({ page }) => {
    await page.emulateMedia({ colorScheme, reducedMotion: "no-preference" });
    await page.setViewportSize({ width, height: 900 });
    await watchFilm(page);
    const requests = filmRequests(page);
    const stills: string[] = [];
    page.on("request", (request) => { if (request.url().includes("-still.webp")) stills.push(new URL(request.url()).pathname.split("/").at(-1)!); });
    const html = await (await page.request.get("/")).text();
    expect(html, "the still is in the page itself").toContain(`hero-film-${colorScheme}-still.webp`);
    expect(html, "the film is not").not.toContain(".mp4");

    await page.goto("/");
    const film = page.locator(".lp-film");
    const picture = page.getByRole("img", { name: new RegExp(fixture.hero.film.label.join(".*")) });
    await expect(picture).toHaveCount(1);
    await film.scrollIntoViewIfNeeded();
    const before = await placeOf(film);
    expect(before.width / before.height, "the film's place is held in its own shape").toBeCloseTo(16 / 9, 1);
    await expect(film).toHaveAttribute("data-film", "playing");
    await expect.poll(() => clockOf(film)).toBeGreaterThan(0.3);
    expect(new Set(requests), "one file, the one for this width and theme").toEqual(new Set([file]));
    expect(new Set(stills), "one still, this theme's").toEqual(new Set([`hero-film-${colorScheme}-still.webp`]));
    expect(await placeOf(film)).toEqual(before);
    expect(await largestOf(page), "the page has arrived without the film").not.toContain("lp-film-video");
    expect(await shiftOf(page), "nothing on the page moved").toBeLessThan(0.01);
    // it is a picture that moves: nothing in it to press
    await expect(film.locator("button, a, [tabindex='0'], video[controls]")).toHaveCount(0);
    expect(await film.locator("video").evaluate((video: HTMLVideoElement) => video.loop)).toBe(true);
    expect(await film.locator("video").evaluate((video: HTMLVideoElement) => video.duration)).toBeGreaterThanOrEqual(fixture.hero.film.seconds);
    expect(await film.locator("video").evaluate((video: HTMLVideoElement) => video.muted)).toBe(true);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(0);
  });
}

test("the hero's film holds while it is out of view, plays over and over, and stops when asked", async ({ page }) => {
  await page.goto("/");
  const film = page.locator(".lp-film");
  await expect(film).toHaveAttribute("data-film", "playing");
  await page.locator("#install").scrollIntoViewIfNeeded();
  await page.evaluate(() => window.scrollBy(0, 400));
  await expect(film).toHaveAttribute("data-film", "paused");
  const held = await clockOf(film);
  await page.waitForTimeout(400);
  expect(await clockOf(film)).toBe(held);
  await page.evaluate(() => window.scrollTo(0, 0));
  await expect(film).toHaveAttribute("data-film", "playing");

  // its end leads into its start, with nothing between
  await film.locator("video").evaluate((video: HTMLVideoElement) => { video.currentTime = video.duration - 0.2; });
  await expect.poll(() => clockOf(film)).toBeLessThan(5);
  await expect(film).toHaveAttribute("data-film", "playing");

  await page.getByRole("button", { name: fixture.hero.film.pause }).click();
  await expect(film).toHaveAttribute("data-film", "paused");
  const stopped = await clockOf(film);
  // it stays stopped, also after the reader has been away
  await page.locator("#install").scrollIntoViewIfNeeded();
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(400);
  expect(await clockOf(film)).toBe(stopped);
  await page.getByRole("button", { name: fixture.hero.film.play }).click();
  await expect(film).toHaveAttribute("data-film", "playing");
});

test("a change of theme changes the film at the same moment of it, playing or held", async ({ page }) => {
  const requests = filmRequests(page);
  await page.goto("/");
  const film = page.locator(".lp-film");
  await expect(film).toHaveAttribute("data-film", "playing");
  await expect.poll(() => clockOf(film)).toBeGreaterThan(1);
  // the film being watched is the last one: how far its clock ever leaves the wall's
  const drift = page.evaluate(async () => {
    const start = performance.now();
    let from: number | null = null;
    let most = 0;
    while (performance.now() - start < 2500) {
      const now = await new Promise(requestAnimationFrame);
      const watched = [...document.querySelectorAll<HTMLVideoElement>(".lp-film-video")].at(-1)!;
      const ahead = watched.currentTime - now / 1000;
      from ??= ahead;
      most = Math.max(most, Math.abs(ahead - from));
      if (watched.readyState < 2) most = Infinity;
    }
    return most;
  });
  await page.evaluate(() => document.querySelector<HTMLButtonElement>("[data-theme-toggle]")!.click());
  const light = film.locator('video[data-tone="light"]:not([data-stand-in])');
  await expect(film.locator("video")).toHaveCount(1);
  await expect(light).toHaveCount(1);
  expect(await drift, "it neither stops nor jumps").toBeLessThan(fixture.hero.film.themeDrift);
  await expect(film).toHaveAttribute("data-film", "playing");
  expect(new Set(requests)).toEqual(new Set(["hero-film-dark.mp4", "hero-film-light.mp4"]));

  await page.getByRole("button", { name: fixture.hero.film.pause }).click();
  await expect(film).toHaveAttribute("data-film", "paused");
  const held = await clockOf(film);
  await page.evaluate(() => document.querySelector<HTMLButtonElement>("[data-theme-toggle]")!.click());
  await expect(film.locator("video")).toHaveCount(1);
  await expect(film.locator('video[data-tone="dark"]:not([data-stand-in])')).toHaveCount(1);
  expect(await clockOf(film)).toBeCloseTo(held, 2);
  expect(await film.locator("video").evaluate((video: HTMLVideoElement) => video.paused)).toBe(true);
});

test("when the other theme's film does not come, the one being watched stays, turned round", async ({ page }) => {
  await page.route("**/hero-film-light*.mp4*", (route) => route.abort());
  await page.goto("/");
  const film = page.locator(".lp-film");
  await expect(film).toHaveAttribute("data-film", "playing");
  await page.evaluate(() => document.querySelector<HTMLButtonElement>("[data-theme-toggle]")!.click());
  const dark = film.locator('video[data-tone="dark"][data-stand-in]');
  await expect(dark).toHaveCSS("filter", /invert/);
  const before = await dark.evaluate((video: HTMLVideoElement) => video.currentTime);
  await expect.poll(() => dark.evaluate((video: HTMLVideoElement) => video.currentTime)).toBeGreaterThan(before);
  await expect(film).toHaveAttribute("data-film", "playing");
});

test("nothing that moves on the page is masked, filtered or blended", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator(".lp-film")).toHaveAttribute("data-film", "playing");
  const costly = await page.evaluate((roots) => {
    const found = new Set<string>();
    const look = (element: Element) => {
      const { maskImage, filter, backdropFilter, mixBlendMode } = getComputedStyle(element);
      if (maskImage !== "none" || filter !== "none" || backdropFilter !== "none" || mixBlendMode !== "normal") found.add(element.className.toString() || element.tagName);
    };
    for (const root of roots) {
      const top = document.querySelector(root);
      if (!top) { found.add(`${root} is not on the page`); continue; }
      for (const inside of [top, ...top.querySelectorAll("*")]) look(inside);
      for (let around = top.parentElement; around; around = around.parentElement) look(around);
    }
    return [...found];
  }, fixture.hero.film.plain);
  expect(costly).toEqual([]);
});

test("reduced motion gets the still alone, and stops a film that is playing", async ({ page }) => {
  const requests = filmRequests(page);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/", { waitUntil: "networkidle" });
  const film = page.locator(".lp-film");
  await expect(film.locator("img:visible")).toHaveCount(1);
  await expect(film).toHaveAttribute("data-film", "still");
  expect(requests, "the film is never fetched").toEqual([]);
  await expect(page.locator(".lp-film-hold"), "nothing moves, so there is nothing to stop").toHaveCount(0);

  await page.emulateMedia({ reducedMotion: "no-preference" });
  await expect(film).toHaveAttribute("data-film", "playing");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(film).toHaveAttribute("data-film", "still");
  expect(await film.locator("video").evaluate((video: HTMLVideoElement) => video.paused)).toBe(true);
});

test("a film that cannot play leaves the still", async ({ page }) => {
  await page.route("**/*.mp4*", (route) => route.abort());
  await page.goto("/", { waitUntil: "networkidle" });
  const film = page.locator(".lp-film");
  await expect(film).toHaveAttribute("data-film", "still");
  await expect(film.locator("img:visible")).toHaveCount(1);
});

/** the field's picture as drawn: how much of it has ink, and a mark that changes with any stroke */
const pictureOf = (page: Page) =>
  page.locator(".lp-field .wheat-board").evaluate((board: HTMLCanvasElement) => {
    const { data } = board.getContext("2d")!.getImageData(0, 0, board.width, board.height);
    let ink = 0;
    let mark = 0;
    for (let at = 3; at < data.length; at += 4) {
      if (data[at]! > 0) ink += 1;
      mark = (mark * 31 + data[at]!) % 1_000_000_007;
    }
    return { ink, mark };
  });

for (const { name, width, colorScheme } of fixture.hero.layouts) {
  test(`the hero's field stands up once, settles, and moves nothing else: ${name}`, async ({ page }) => {
    await page.emulateMedia({ colorScheme, reducedMotion: "no-preference" });
    await page.setViewportSize({ width, height: 900 });
    await page.addInitScript(() => {
      const seen = { shift: 0 };
      Object.assign(window, { seen });
      new PerformanceObserver((list) => {
        for (const entry of list.getEntries() as Array<PerformanceEntry & { value: number }>) seen.shift += entry.value;
      }).observe({ type: "layout-shift", buffered: true });
    });
    await page.goto("/");
    const board = page.locator(".lp-field .wheat-board");
    await expect(board).toHaveAttribute("data-field", "still", { timeout: fixture.hero.settledBy + 1500 });
    const settled = await pictureOf(page);
    expect(settled.ink, "the field is drawn").toBeGreaterThan(500);
    await page.waitForTimeout(400);
    expect(await pictureOf(page), "it stays still").toEqual(settled);
    expect(await page.evaluate(() => (window as unknown as { seen: { shift: number } }).seen.shift), "nothing on the page moved").toBeLessThan(0.01);
    // a picture that repeats the words: nothing to read, press or stop at
    await expect(page.locator('.lp-field[aria-hidden="true"]')).toHaveCount(1);
    await expect(page.locator(".lp-field").locator("button, a, [tabindex]")).toHaveCount(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(0);
  });
}

test("the hero's field leans toward the cursor and comes back to rest when it leaves", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  const board = page.locator(".lp-field .wheat-board");
  await expect(board).toHaveAttribute("data-field", "still", { timeout: fixture.hero.settledBy + 1500 });
  const rest = await pictureOf(page);
  const hero = (await page.locator(".lp-hero").boundingBox())!;
  await page.mouse.move(hero.x + hero.width * fixture.hero.cursor.x, Math.min(880, hero.y + hero.height * fixture.hero.cursor.y));
  await expect(board).toHaveAttribute("data-field", "moving");
  // it follows, then waits: a cursor that rests moves nothing
  await expect(board).toHaveAttribute("data-field", "still", { timeout: 8000 });
  expect((await pictureOf(page)).mark, "the stalks lean").not.toBe(rest.mark);
  await page.mouse.move(700, 20);
  await expect(board).toHaveAttribute("data-field", "still", { timeout: 8000 });
  await expect.poll(() => pictureOf(page), "the field comes back to rest").toEqual(rest);

  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.mouse.move(hero.x + hero.width * fixture.hero.cursor.x, Math.min(880, hero.y + hero.height * fixture.hero.cursor.y));
  await page.waitForTimeout(400);
  expect(await pictureOf(page), "reduced motion keeps it still").toEqual(rest);
});

test("a field at rest draws nothing, also under a cursor that rests", async ({ page }) => {
  await page.addInitScript(() => {
    // every stroke on a board of wheat, by the field it belongs to
    const strokes: Record<string, number> = {};
    Object.assign(window, { strokes });
    const pens = CanvasRenderingContext2D.prototype as unknown as Record<string, (...args: unknown[]) => unknown>;
    for (const name of ["clearRect", "drawImage", "fillText", "fillRect", "fill", "stroke", "putImageData"]) {
      const stroke = pens[name]!;
      pens[name] = function (this: CanvasRenderingContext2D, ...args) {
        const place = this.canvas.closest(".wheat")?.className;
        if (place) strokes[place] = (strokes[place] ?? 0) + 1;
        return stroke.apply(this, args);
      };
    }
  });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  /** how many strokes each field takes while the browser shows some frames */
  const strokesOver = (frames: number) =>
    page.evaluate(async (left) => {
      const { strokes } = window as unknown as { strokes: Record<string, number> };
      const before = { ...strokes };
      for (let frame = 0; frame < left; frame += 1) await new Promise(requestAnimationFrame);
      return Object.fromEntries(Object.entries(strokes).map(([place, count]) => [place, count - (before[place] ?? 0)]));
    }, frames);
  const still = { "wheat lp-field": 0, "wheat site-foot-field": 0 };

  const hero = page.locator(".lp-field .wheat-board");
  await expect(hero).toHaveAttribute("data-field", "still", { timeout: fixture.hero.settledBy + 1500 });
  // both fields are in the count, so each was drawn at least once
  expect(await strokesOver(fixture.hero.restFrames), "after it stood up").toEqual(still);

  const box = (await page.locator(".lp-hero").boundingBox())!;
  await page.mouse.move(box.x + box.width * fixture.hero.cursor.x, Math.min(880, box.y + box.height * fixture.hero.cursor.y));
  await expect(hero).toHaveAttribute("data-field", "moving");
  await expect(hero).toHaveAttribute("data-field", "still", { timeout: 8000 });
  expect(await strokesOver(fixture.hero.restFrames), "under a cursor that rests").toEqual(still);

  const foot = page.locator(".site-foot-field .wheat-board");
  await foot.scrollIntoViewIfNeeded();
  await expect(foot).toHaveAttribute("data-field", "still", { timeout: fixture.hero.settledBy + 1500 });
  expect(await strokesOver(fixture.hero.restFrames), "in the footer").toEqual(still);
});

test("the hero's field is still at once for reduced motion, and follows the theme and the width", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "dark", reducedMotion: "reduce" });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  const board = page.locator(".lp-field .wheat-board");
  await expect(board).toHaveAttribute("data-field", "still", { timeout: 1000 });
  const wide = await pictureOf(page);
  expect(wide.ink).toBeGreaterThan(500);
  await page.setViewportSize({ width: 390, height: 900 });
  await expect.poll(async () => (await pictureOf(page)).ink).toBeLessThan(wide.ink);
  const colorAt = () =>
    board.evaluate((canvas: HTMLCanvasElement) => {
      const { data } = canvas.getContext("2d")!.getImageData(0, 0, canvas.width, canvas.height);
      let light = 0;
      let count = 0;
      for (let at = 0; at < data.length; at += 4) if (data[at + 3]! > 80) { light += data[at + 1]!; count += 1; }
      return light / count;
    });
  const dark = await colorAt();
  await page.evaluate(() => document.documentElement.setAttribute("data-theme", "light"));
  await expect.poll(colorAt).toBeLessThan(dark - 40);
});

test("a field with no width draws nothing and breaks nothing, and stands up once it has some", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const field = page.locator(".lp-field");
  const board = field.locator(".wheat-board");
  await expect(board).toHaveAttribute("data-field", "still");
  await field.evaluate((element: HTMLElement) => { element.style.width = "0"; element.style.minWidth = "0"; });
  await expect.poll(() => board.evaluate((canvas) => canvas.getBoundingClientRect().width)).toBe(0);
  await page.waitForTimeout(300);
  await field.evaluate((element: HTMLElement) => { element.style.width = ""; element.style.minWidth = ""; });
  await expect.poll(async () => (await pictureOf(page)).ink).toBeGreaterThan(500);
  expect(errors).toEqual([]);
});

for (const theme of fixture.session.stage.themes) {
  test(`the demo reader keeps prose and keyboard-focused footer controls visible: ${theme}`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: theme, reducedMotion: "reduce" });
    for (const { name, width } of fixture.session.stage.controls.cases) {
      await page.setViewportSize({ width, height: 1000 });
      await page.mouse.move(5, 5);
      await page.goto("/");
      const viewer = page.locator("#session .lp-session-win");
      await viewer.scrollIntoViewIfNeeded();
      await expect(viewer.locator(".txn-app")).toBeVisible();
      await page.evaluate(() => document.fonts.ready);
      const filters = await openViewerFilters(viewer);
      const responses = filters.panel.getByRole("checkbox", { name: /^responses/ });
      await expect(responses).toBeChecked();
      await responses.uncheck();
      await expect(responses).not.toBeChecked();
      const prose = viewer.locator(".txn-turn.user .txn-md-prose").first();
      await expect(prose).toBeVisible();
      expect(await prose.evaluate(element => getComputedStyle(element).fontFamily), `product prose keeps its canonical font inside the mock browser at ${width}`)
        .toContain(fixture.session.stage.controls.bodyFont);
      expect(await prose.evaluate(element => element.getBoundingClientRect().width), `${name} retains readable prose at ${width}`)
        .toBeGreaterThanOrEqual(fixture.session.stage.controls.minProseWidth);
      await filters.close();
      const reopened = await openViewerFilters(viewer);
      const savedResponses = reopened.panel.getByRole("checkbox", { name: /^responses/ });
      await expect(savedResponses).not.toBeChecked();
      await savedResponses.check();
      await expect(savedResponses).toBeChecked();
      await reopened.close();
      const tabs = viewer.locator(".txn-footer [role=tab]");
      await tabs.first().focus();
      await page.keyboard.press("End");
      const last = tabs.last();
      await expect(last).toBeFocused();
      await expect(last).toHaveAttribute("aria-selected", "true");
      await expect(last).toContainText(fixture.session.tabs.at(-1)!);
      const visibility = await last.evaluate(element => {
        const box = element.getBoundingClientRect();
        const list = element.closest('[role="tablist"]')!.getBoundingClientRect();
        const frame = element.closest(".lp-session-win")!.getBoundingClientRect();
        const style = getComputedStyle(element);
        const ring = style.outlineStyle === "none" ? 0 : Math.max(0, parseFloat(style.outlineWidth) + parseFloat(style.outlineOffset));
        return {
          left: box.left - ring,
          right: box.right + ring,
          top: box.top,
          bottom: box.bottom,
          clipLeft: Math.max(0, list.left, frame.left),
          clipRight: Math.min(innerWidth, list.right, frame.right),
          clipTop: Math.max(0, frame.top),
          clipBottom: Math.min(innerHeight, frame.bottom),
        };
      });
      expect(visibility.left, `footer focus starts inside the visible area at ${width}`).toBeGreaterThanOrEqual(visibility.clipLeft - 1);
      expect(visibility.right, `footer label and focus ring stay inside the visible area at ${width}`).toBeLessThanOrEqual(visibility.clipRight + 1);
      expect(visibility.top, `footer focus stays below the clipped top at ${width}`).toBeGreaterThanOrEqual(visibility.clipTop - 1);
      expect(visibility.bottom, `footer focus stays above the clipped bottom at ${width}`).toBeLessThanOrEqual(visibility.clipBottom + 1);
    }
  });
}
