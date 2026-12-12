import { expect, test } from "@playwright/test";
import {
  ALL_CARE_ABOUT,
  ALL_EMPLOYMENT,
  ALL_USE_CASES,
  ALL_WAITLIST_FAILURES,
  failedWith,
  GOOGLE_FORM,
  outcomeWire,
  parseWaitlistAnswer,
} from "../lib/neurips-waitlist";
import { createRateLimiter, handleWaitlist, WAITLIST_RATE, type WaitlistDeps } from "../lib/neurips-waitlist-route";
import { invalidRequest, loadNeuripsFixture } from "./neurips-fixture";

/*
 * The waitlist route, run in-process with a stand-in for Google: what it forwards, what it refuses
 * before anything is sent, and when it reports a response as recorded. Nothing here reaches Google.
 */

const fixture = loadNeuripsFixture();
const confirmation = fixture.upstream.find((entry) => entry.recorded && !entry.throws)!;

type Sent = { url: string; init: RequestInit };

/** a stand-in for Google that keeps what it was sent and answers as told */
function google(answer: () => Promise<Response> = async () => new Response(confirmation.page, { status: 200 })) {
  const sent: Sent[] = [];
  const fetchGoogle = (async (input: RequestInfo | URL, init?: RequestInit) => {
    sent.push({ url: String(input), init: init ?? {} });
    return answer();
  }) as typeof fetch;
  return { sent, fetchGoogle };
}

function deps(fetchGoogle: typeof fetch, now: () => number = () => 0): WaitlistDeps {
  return { fetch: fetchGoogle, limiter: createRateLimiter(WAITLIST_RATE), now };
}

function post(body: string, address: string | null = "203.0.113.7") {
  return new Request("http://127.0.0.1/api/waitlist", {
    method: "POST",
    headers: { "content-type": "application/json", ...(address ? { "x-forwarded-for": address } : {}) },
    body,
  });
}

const validRequest = JSON.stringify(fixture.invalid.base);

test("the module carries the live form's address and every option's exact text", () => {
  expect(GOOGLE_FORM.action).toBe(fixture.google.action);
  expect(ALL_EMPLOYMENT.map((option) => option.google)).toEqual(fixture.google.options.employment);
  expect(ALL_USE_CASES.map((option) => option.google)).toEqual(fixture.google.options.use);
  expect(ALL_CARE_ABOUT.map((option) => option.google)).toEqual(fixture.google.options.care);
});

for (const entry of fixture.recorded) {
  test(`forwards: ${entry.name}`, async () => {
    const { sent, fetchGoogle } = google();
    const response = await handleWaitlist(post(JSON.stringify(entry.request)), deps(fetchGoogle));
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ ok: true });
    expect(sent).toHaveLength(1);
    const [{ url, init }] = sent;
    expect(url).toBe(fixture.google.action);
    expect(init.method).toBe("POST");
    expect(new Headers(init.headers).get("content-type")).toBe("application/x-www-form-urlencoded");
    expect(init.redirect).toBe("manual");
    expect([...new URLSearchParams(String(init.body))]).toEqual(entry.google);
  });
}

for (const entry of fixture.invalid.cases) {
  test(`refuses before sending: ${entry.name}`, async () => {
    const { sent, fetchGoogle } = google();
    const response = await handleWaitlist(post(JSON.stringify(invalidRequest(fixture, entry))), deps(fetchGoogle));
    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ reason: "validation", fields: entry.fields });
    expect(sent).toHaveLength(0);
  });
}

test("refuses a body that is not JSON", async () => {
  const { sent, fetchGoogle } = google();
  const response = await handleWaitlist(post("name=Ada"), deps(fetchGoogle));
  expect(response.status).toBe(400);
  expect(await response.json()).toEqual({ reason: "validation", fields: [] });
  expect(sent).toHaveLength(0);
});

for (const entry of fixture.upstream) {
  test(`google's answer: ${entry.name}`, async () => {
    const { fetchGoogle } = google(async () => {
      if (entry.throws) throw new TypeError("fetch failed");
      return new Response(entry.page, { status: entry.status });
    });
    const response = await handleWaitlist(post(validRequest), deps(fetchGoogle));
    if (entry.recorded) {
      expect(response.status).toBe(200);
      expect(await response.json()).toEqual({ ok: true });
    } else {
      expect(response.status).toBe(502);
      expect(await response.json()).toEqual({ reason: "upstream", fields: [] });
    }
  });
}

test("an address is limited after its window's worth of sign-ups, and only sign-ups that would be sent count", async () => {
  let clock = 0;
  const { sent, fetchGoogle } = google();
  const shared = deps(fetchGoogle, () => clock);
  const refused = JSON.stringify({ ...fixture.invalid.base, email: "nope" });

  for (let index = 0; index < WAITLIST_RATE.max; index += 1) {
    expect((await handleWaitlist(post(validRequest), shared)).status).toBe(200);
    // a refused request never reaches the limit
    expect((await handleWaitlist(post(refused), shared)).status).toBe(400);
  }
  const limited = await handleWaitlist(post(validRequest), shared);
  expect(limited.status).toBe(429);
  expect(await limited.json()).toEqual({ reason: "rate_limited", fields: [] });
  expect(sent).toHaveLength(WAITLIST_RATE.max);

  // another address is not held back, nor is a request the proxy gave no address, and the first
  // address is let through once its window has passed
  expect((await handleWaitlist(post(validRequest, "198.51.100.4"), shared)).status).toBe(200);
  expect((await handleWaitlist(post(validRequest, null), shared)).status).toBe(200);
  clock += WAITLIST_RATE.windowMs;
  expect((await handleWaitlist(post(validRequest), shared)).status).toBe(200);
});

for (const entry of fixture.answers) {
  test(`the page reads the answer: ${entry.name}`, () => {
    const outcome = parseWaitlistAnswer(entry.raw);
    if (entry.recorded) {
      expect(outcome?.failure).toBeNull();
    } else if (entry.reason === null) {
      expect(outcome).toBeNull();
    } else {
      expect(outcome?.failure?.wire).toBe(entry.reason);
      expect(outcome?.fields.map((field) => field.wire)).toEqual(entry.fields);
    }
  });
}

test("every failure survives the trip from the route to the page as the same member", () => {
  for (const failure of ALL_WAITLIST_FAILURES) {
    const wire = JSON.parse(JSON.stringify(outcomeWire(failedWith(failure))));
    expect(parseWaitlistAnswer(wire)?.failure).toBe(failure);
  }
});
