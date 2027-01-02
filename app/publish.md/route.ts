import { agentPage } from "@/lib/agent-pages";

/* the page /setup.md sends an agent to when the person asks for more, read once at build time */
export const dynamic = "force-static";

export function GET() {
  return agentPage("publish.md");
}
