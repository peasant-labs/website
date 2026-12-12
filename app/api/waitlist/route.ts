import { createRateLimiter, handleWaitlist, WAITLIST_RATE } from "@/lib/neurips-waitlist-route";

/*
 * The NeurIPS waitlist: the page's form posts here as JSON, and the response is forwarded to the
 * team's Google Form. The answer is `{ ok: true }` only when Google confirmed it recorded the
 * response; otherwise `{ reason, fields }`, where reason is validation, upstream or rate_limited.
 */

const limiter = createRateLimiter(WAITLIST_RATE);

export function POST(request: Request) {
  return handleWaitlist(request, { fetch: (input, init) => fetch(input, init), limiter, now: Date.now });
}
