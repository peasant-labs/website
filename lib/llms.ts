import { DOCS_GUIDES, DOCS_HOME, DOCS_HOME_SECTIONS } from "@/lib/docs-content";
import { partsOf, plain } from "@/lib/docs-search";
import { HERO } from "@/lib/landing";
import { SITE_NAME, SITE_URL } from "@/lib/projects";

/*
 * What an agent must know before it runs anything. The docs tell the reader the same in their own
 * voice, under "log in" and "cli".
 */
const AGENT_RULES = [
  "Ask the person before you publish a session, share it, or make it public. Publish only what they chose.",
  "You may run the commands below, and you may start `peasant village login`. The person signs in, in the browser.",
  "Run `peasant sessions review --session <id>` before you publish, and show the person what it finds.",
];

/** content/setup.md, served at /setup.md: the page the landing's prompt sends an agent to */
const SETUP_PAGE = {
  title: "set up Peasant",
  href: "/setup.md",
  summary: "Steps for an agent that sets up Peasant for a person: install, choose projects, open this session.",
} as const;

const link = (label: string, href: string, note?: string) =>
  `- [${label}](${SITE_URL}${href})${note ? `: ${plain(note)}` : ""}`;

/**
 * The guide served at /llms.txt, in the llms.txt format (https://llmstxt.org): a title, a summary,
 * then lists of links. The pages, sections and commands come from the data the docs draw, so the
 * guide cannot name one the docs do not have.
 */
export function buildLlmsText(): string {
  const { cli } = DOCS_HOME;
  return [
    `# ${SITE_NAME}`,
    `> ${HERO.title}. ${HERO.lede}`,
    "Rules for agents:",
    AGENT_RULES.map((rule) => `- ${rule}`).join("\n"),
    "## docs",
    [link(SETUP_PAGE.title, SETUP_PAGE.href, SETUP_PAGE.summary), link("overview", "/docs", DOCS_HOME.lede), ...DOCS_GUIDES.map((guide) => link(guide.title, guide.href, guide.summary))].join("\n"),
    "## sections of the overview",
    DOCS_HOME_SECTIONS.flatMap((section) => [section, ...partsOf(section)])
      .map(({ id, title }) => link(title, `/docs#${id}`))
      .join("\n"),
    "## commands",
    cli.commands.map(({ command, does }) => link(`\`${command}\``, `/docs#${cli.id}`, does)).join("\n"),
  ].join("\n\n") + "\n";
}
