import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { parse } from "yaml";
import { loadLandingFixture } from "./landing-fixture";

type BlogFixture = {
  version: 1;
  contentsFrom: number;
  frames: Array<{ width: number; index: number; post: number; contentsBeside: boolean }>;
  action: { line: string; label: string; href: string };
  ends: Array<{ slug: string; credit: string; next?: string }>;
};

const { posts } = loadLandingFixture();
const blog = parse(readFileSync(resolve("testdata/blog/blog.yaml"), "utf8")) as BlogFixture;

test("the fixture says how every post ends", () => {
  expect(blog.ends.map((end) => end.slug)).toEqual(posts.map((post) => post.slug));
});

for (const { width, index, post, contentsBeside } of blog.frames) {
  test(`at ${width} the list and each post are one centred column under the site's header`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    for (const [path, column] of [["/blog", index], ...posts.map(({ slug }) => [`/blog/${slug}`, post] as const)] as const) {
      await page.goto(path);
      await expect(page.locator(".site-bar")).toBeVisible();
      await expect(page.locator(".asb")).toHaveCount(0);
      const frame = await page.evaluate(() => {
        const box = (selector: string) => {
          const element = [...document.querySelectorAll(selector)].find((item) => item.getClientRects().length > 0);
          if (!element) return null;
          const { left, right, width } = element.getBoundingClientRect();
          return { left: Math.round(left), right: Math.round(right), width: Math.round(width) };
        };
        return {
          column: box("main .bx-col")!,
          title: box("#page-heading")!,
          words: box("main .dx-prose > p"),
          contents: box("main .bx-contents"),
          folded: box("main .dx-jump"),
          parts: document.querySelectorAll("main article :is(h2, h3)[id]").length,
          overflow: document.documentElement.scrollWidth - innerWidth,
        };
      });
      expect(frame.column.width, `${path}: the column`).toBe(column);
      expect(Math.abs(frame.column.left + frame.column.right - width), `${path} is centred`).toBeLessThanOrEqual(1);
      expect(frame.title.left, `${path}: the title starts the column`).toBe(frame.column.left);
      expect(frame.overflow, path).toBe(0);
      if (path === "/blog") continue;
      expect(frame.words!.left, `${path}: the words start the column`).toBe(frame.column.left);
      if (frame.parts < blog.contentsFrom) {
        expect(frame.contents, `${path}: few parts need no list`).toBeNull();
        expect(frame.folded, `${path}: few parts need no list`).toBeNull();
      } else if (contentsBeside) {
        expect(frame.contents!.left, `${path}: the contents stand clear of the column`).toBeGreaterThanOrEqual(frame.column.right + 32);
        expect(frame.contents!.right, `${path}: the contents fit`).toBeLessThanOrEqual(width);
        expect(frame.folded, path).toBeNull();
      } else {
        expect(frame.contents, path).toBeNull();
        expect(frame.folded!.width, `${path}: the folded contents`).toBe(frame.column.width);
      }
    }
  });
}

test("a post's contents list exactly its headings", async ({ page }) => {
  for (const post of posts) {
    await page.goto(`/blog/${post.slug}`);
    const headings = await page.locator("main article :is(h2, h3)[id]").evaluateAll((items) => items.map((item) => `#${item.id}`));
    const listed = await page.locator("main .bx-contents .dx-toc a").evaluateAll((links) => links.map((link) => link.getAttribute("href")));
    expect(listed, `${post.slug}: the contents and the headings differ`).toEqual(headings.length < blog.contentsFrom ? [] : headings);
  }
});

test("a post's contents mark the part being read, its last part at the end, and a part chosen from the list", async ({
  page,
}) => {
  for (const post of posts) {
    await page.goto(`/blog/${post.slug}`);
    if ((await page.locator("main article :is(h2, h3)[id]").count()) < blog.contentsFrom) continue;
    const links = page.locator("main .bx-contents .dx-toc a");
    const current = links.and(page.locator('[aria-current="location"]'));
    await expect(current, `${post.slug}: a part is marked on arrival`).toHaveCount(1);
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    await expect(current, `${post.slug}: the end of the page marks the last part`).toHaveAttribute(
      "href",
      (await links.last().getAttribute("href"))!,
    );
    await page.evaluate(() => window.scrollTo(0, 0));
    await expect(current).toHaveAttribute("href", (await links.first().getAttribute("href"))!);
    await links.last().click();
    await expect(current, `${post.slug}: a part chosen from the list is marked`).toHaveAttribute(
      "href",
      (await links.last().getAttribute("href"))!,
    );
  }
});

test("every block of a post keeps the prose rhythm: none sits flush against the one above it", async ({ page }) => {
  for (const post of posts) {
    await page.goto(`/blog/${post.slug}`);
    const flush = await page.locator("main article.dx-prose").evaluate((article) => {
      const blocks = [...article.children];
      return blocks.slice(1).flatMap((block, index) => {
        const gap = block.getBoundingClientRect().top - blocks[index]!.getBoundingClientRect().bottom;
        return gap < 8 ? [`${blocks[index]!.tagName.toLowerCase()} then ${block.tagName.toLowerCase()}: ${Math.round(gap)}px`] : [];
      });
    });
    expect(flush, `${post.slug}: blocks with no space between them`).toEqual([]);
  }
});

test("a post ends with who wrote it, one thing to do, and the next post", async ({ page }) => {
  for (const { slug, credit, next } of blog.ends) {
    await page.goto(`/blog/${slug}`);
    const end = page.locator("main .bx-end");
    await expect(end.locator(".bx-credit")).toHaveText(credit);
    await expect(end.locator(".bx-action")).toContainText(blog.action.line);
    await expect(end.getByRole("link", { name: blog.action.label, exact: true })).toHaveAttribute("href", blog.action.href);
    // one amber action: the footer below does not ask a second time
    await expect(page.locator("main .btn-primary, footer .btn-primary")).toHaveCount(1);
    const following = end.locator(".bx-post");
    await expect(following).toHaveCount(next ? 1 : 0);
    if (next) {
      await expect(following).toHaveAttribute("href", `/blog/${next}`);
      await expect(following.locator("h2")).toHaveText(posts.find((post) => post.slug === next)!.title);
    }
    await expect(end.getByRole("link", { name: "all posts" })).toHaveAttribute("href", "/blog");
  }
});

test("the shortcuts still open search from the blog", async ({ page }) => {
  await page.goto("/blog");
  await page.keyboard.press("Control+k");
  await expect(page.getByRole("dialog", { name: "search the docs and blog" })).toBeVisible();
});

for (const colorScheme of ["light", "dark"] as const) {
  test(`the blog has no accessibility violation (${colorScheme})`, async ({ page }) => {
    await page.emulateMedia({ colorScheme, reducedMotion: "reduce" });
    for (const path of ["/blog", ...posts.map((post) => `/blog/${post.slug}`)]) {
      await page.goto(path);
      const accessibility = await new AxeBuilder({ page }).analyze();
      expect(accessibility.violations, path).toEqual([]);
    }
  });
}
