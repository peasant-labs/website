import { buildLlmsText } from "@/lib/llms";

/* built once at build time from the docs content, then served as a static file */
export const dynamic = "force-static";

export function GET() {
  return new Response(buildLlmsText(), {
    headers: { "content-type": "text/plain; charset=utf-8" },
  });
}
