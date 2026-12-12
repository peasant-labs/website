import {
  checkWaitlist,
  failedWith,
  GOOGLE_FORM,
  googleFormBody,
  googleRecorded,
  honeypotFilled,
  outcomeWire,
  RECORDED,
  WaitlistFailure,
  type WaitlistOutcome,
  type WaitlistSubmission,
} from "@/lib/neurips-waitlist";

/*
 * The waitlist route's work, apart from the route file so it can be run with a stand-in for Google
 * and the clock. Order matters: a request is read and checked before it counts against the
 * sender's limit, and only a checked response is forwarded.
 */

/** a sign-up is a few hundred bytes; anything far larger is not one */
const BODY_MAX = 16_000;
const GOOGLE_TIMEOUT_MS = 10_000;

/**
 * Sign-ups forwarded per address in a window. Generous on purpose: people at a poster share the
 * venue's network, so many honest sign-ups arrive from one address.
 */
export const WAITLIST_RATE = Object.freeze({ max: 30, windowMs: 10 * 60 * 1000 });

export type RateLimiter = { take(key: string, now: number): boolean };

/** An in-memory sliding window per key. It resets when the server restarts, which is fine for a waitlist. */
export function createRateLimiter({ max, windowMs }: { max: number; windowMs: number }, maxKeys = 10_000): RateLimiter {
  const hits = new Map<string, number[]>();
  return {
    take(key, now) {
      const recent = (hits.get(key) ?? []).filter((at) => now - at < windowMs);
      if (recent.length >= max) {
        hits.set(key, recent);
        return false;
      }
      recent.push(now);
      hits.set(key, recent);
      if (hits.size > maxKeys) {
        for (const [other, times] of hits) {
          if (times.every((at) => now - at >= windowMs)) hits.delete(other);
        }
      }
      return true;
    },
  };
}

/**
 * The sender's address as the hosting proxy reports it: its own header, else the last hop it
 * appended. Null when neither is there; such a request is not limited, because putting every
 * address-less request in one bucket would turn the whole venue away at once.
 */
export function clientAddress(request: Request): string | null {
  const real = request.headers.get("x-real-ip")?.trim();
  if (real) return real;
  return request.headers.get("x-forwarded-for")?.split(",").at(-1)?.trim() || null;
}

export type WaitlistDeps = {
  readonly fetch: typeof fetch;
  readonly limiter: RateLimiter;
  readonly now: () => number;
};

function answer(outcome: WaitlistOutcome): Response {
  return Response.json(outcomeWire(outcome), {
    status: outcome.failure ? outcome.failure.status : 200,
    headers: { "cache-control": "no-store" },
  });
}

/** Posts the response to Google; true only when Google answers with its confirmation page. */
async function recordWithGoogle(submission: WaitlistSubmission, fetchGoogle: typeof fetch): Promise<boolean> {
  try {
    const response = await fetchGoogle(GOOGLE_FORM.action, {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded", "accept-language": "en" },
      body: googleFormBody(submission).toString(),
      // a redirect (to a sign-in page, say) is never a recorded response
      redirect: "manual",
      cache: "no-store",
      signal: AbortSignal.timeout(GOOGLE_TIMEOUT_MS),
    });
    return googleRecorded(response.status, await response.text());
  } catch {
    return false;
  }
}

export async function handleWaitlist(request: Request, deps: WaitlistDeps): Promise<Response> {
  let raw: unknown;
  try {
    const body = await request.text();
    if (body.length > BODY_MAX) return answer(failedWith(WaitlistFailure.Validation));
    raw = JSON.parse(body);
  } catch {
    return answer(failedWith(WaitlistFailure.Validation));
  }

  // a person never sees the hidden field; whatever filled it is told no, and nothing is sent
  if (honeypotFilled(raw)) return answer(failedWith(WaitlistFailure.Validation));

  const { submission, invalid } = checkWaitlist(raw);
  if (!submission) return answer(failedWith(WaitlistFailure.Validation, invalid));

  const address = clientAddress(request);
  if (address !== null && !deps.limiter.take(address, deps.now())) {
    return answer(failedWith(WaitlistFailure.RateLimited));
  }

  return answer((await recordWithGoogle(submission, deps.fetch)) ? RECORDED : failedWith(WaitlistFailure.Upstream));
}
