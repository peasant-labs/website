import { readFileSync } from "node:fs";
import { join } from "node:path";

/** The pages a coding agent reads and follows. Each is content/<file>, served at /<file>. */
export const AGENT_PAGES = [
  {
    file: "setup.md",
    title: "set up Peasant",
    summary: "Steps for an agent that sets up Peasant for a person: install, choose projects, open this session.",
  },
  {
    file: "publish.md",
    title: "find, upload and publish sessions",
    summary: "Steps for an agent when a person asks to find a session, upload it for themselves, or publish it for others.",
  },
] as const;

/**
 * One of them, as the site serves it. text/plain, like /install, so a browser shows the page to a
 * person who wants to check it instead of downloading it.
 */
export function agentPage(file: (typeof AGENT_PAGES)[number]["file"]) {
  const page = readFileSync(join(process.cwd(), "content", file), "utf8").replace(/\r\n/g, "\n");
  return new Response(page, {
    headers: {
      "content-type": "text/plain; charset=utf-8",
      "cache-control": "public, max-age=300, must-revalidate",
    },
  });
}
