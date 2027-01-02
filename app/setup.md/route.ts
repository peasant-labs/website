import { agentPage } from "@/lib/agent-pages";

/* the page the landing's prompt sends an agent to, read once at build time */
export const dynamic = "force-static";

export function GET() {
  return agentPage("setup.md");
}
