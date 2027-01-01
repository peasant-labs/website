import { readFileSync } from "node:fs";
import { join } from "node:path";

/**
 * The setup page a coding agent reads and follows, served at /setup.md: the address in the landing
 * page's prompt. Read from content/setup.md once, at build time. text/plain, like /install, so a
 * browser shows the page to a person who wants to check it instead of downloading it.
 */
export const dynamic = "force-static";

const PAGE = readFileSync(join(process.cwd(), "content", "setup.md"), "utf8").replace(/\r\n/g, "\n");

export function GET() {
  return new Response(PAGE, {
    headers: {
      "content-type": "text/plain; charset=utf-8",
      "cache-control": "public, max-age=300, must-revalidate",
    },
  });
}
