import { byWire, closed, type ClosedValue } from "@/lib/closed-value";

/*
 * The NeurIPS waitlist and the Google Form behind it. This is the one file to edit when the form
 * changes: its address, its entry ids, the exact text of every option, and the answer that tells
 * us Google recorded a response. The page's form and the /api/waitlist route both read it; the
 * route alone builds the request to Google, so the address and entry ids are only used on the
 * server.
 */

/** Google's value for a choice's "Other" option; its free text goes in `<entry>.other_option_response`. */
const OTHER_OPTION = "__other_option__";

// marked pure so a client bundle, which never posts to Google, can drop the address and entry ids
export const GOOGLE_FORM = /*#__PURE__*/ Object.freeze({
  /** the form as Google renders it, for anyone who would rather answer there */
  responder: "https://forms.gle/7mmd7GYwPe7SXmko8",
  /** the form's key, which every page Google serves for this form carries */
  key: "1FAIpQLSfmsuqmww_y7e4fz2vNlXb2oP4ZSMmcpjMEUXYFZu7HKuet6g",
  /** where a response is posted, as application/x-www-form-urlencoded */
  action:
    "https://docs.google.com/forms/d/e/1FAIpQLSfmsuqmww_y7e4fz2vNlXb2oP4ZSMmcpjMEUXYFZu7HKuet6g/formResponse",
  entry: /*#__PURE__*/ Object.freeze({
    name: "entry.1644610136",
    email: "entry.1993598323",
    employment: "entry.2009270952",
    organization: "entry.245353182",
    use: "entry.1972406410",
    care: "entry.1907472083",
  }),
  otherResponseSuffix: ".other_option_response",
  /**
   * The link Google's confirmation page gives to "Submit another response". It is there only while
   * the form's setting "Show link to submit another response" is on, so `googleRecorded` does not
   * depend on it alone.
   */
  confirmation: "usp=form_confirm",
});

type OptionMeta = { readonly google: string; readonly takesText: boolean };

/** A choice on the form: its wire value on this site, its label, and the exact option text Google expects. */
export type FormOption<W extends string = string> = ClosedValue<W, string, OptionMeta>;

const option = <W extends string>(wire: W, label: string, google: string): FormOption<W> =>
  closed(wire, label, { google, takesText: false });

const other = <W extends string>(wire: W): FormOption<W> =>
  closed(wire, "other", { google: OTHER_OPTION, takesText: true });

export const Employment = Object.freeze({
  Student: option("student", "student", "Student"),
  Academic: option("academic", "academic researcher or faculty", "Academic researcher or faculty"),
  IndustryEngineer: option("industry-engineer", "industry engineer", "Industry engineer"),
  IndustryResearcher: option("industry-researcher", "industry researcher", "Industry researcher"),
  Founder: option("founder", "founder or startup", "Founder or startup"),
  NotEmployed: option("not-employed", "not currently employed", "Not currently employed"),
  Other: other("other"),
});
export type Employment = (typeof Employment)[keyof typeof Employment];

export const ALL_EMPLOYMENT = Object.freeze([
  Employment.Student,
  Employment.Academic,
  Employment.IndustryEngineer,
  Employment.IndustryResearcher,
  Employment.Founder,
  Employment.NotEmployed,
  Employment.Other,
] as const);

export const UseCase = Object.freeze({
  Engineering: option(
    "engineering",
    "software engineering (my own or my team's coding agents)",
    "Software engineering (my own or my team's coding agents)",
  ),
  Research: option(
    "research",
    "research (sharing transcripts with a paper, or studying agent sessions)",
    "Research (sharing transcripts with a paper, or studying agent sessions)",
  ),
  Security: option(
    "security",
    "security (checking what an agent actually did)",
    "Security (checking what an agent actually did)",
  ),
  Other: other("other"),
});
export type UseCase = (typeof UseCase)[keyof typeof UseCase];

export const ALL_USE_CASES = Object.freeze([
  UseCase.Engineering,
  UseCase.Research,
  UseCase.Security,
  UseCase.Other,
] as const);

export const CareAbout = Object.freeze({
  Agents: option("agents", "works with five coding agents, all in one format", "Works with five coding agents, all in one format"),
  Commits: option("commits", "each session is linked to the commit it produced", "Each session is linked to the commit it produced"),
  Redaction: option(
    "redaction",
    "secrets and personal data are removed before anything leaves my machine",
    "Secrets and personal data are removed before anything leaves my machine",
  ),
  FailClosed: option(
    "fail-closed",
    "publishing stops if a redaction rule can't be met",
    "Publishing stops if a redaction rule can't be met",
  ),
  Encrypted: option(
    "encrypted",
    "encrypted storage on village (the server only sees metadata)",
    "Encrypted storage on Village (the server only sees metadata)",
  ),
  Papers: option(
    "papers",
    "attaching redacted transcripts to a paper so reviewers can check the work",
    "Attaching redacted transcripts to a paper so reviewers can check the work",
  ),
  License: option(
    "license",
    "the license and consent stay attached to the data",
    "The licence and consent stay attached to the data",
  ),
  Dataset: option(
    "dataset",
    "an open dataset of licensed agent sessions for research",
    "An open dataset of licensed agent sessions for research",
  ),
  OpenSource: option("open-source", "open source under apache-2.0", "Open source under Apache-2.0"),
});
export type CareAbout = (typeof CareAbout)[keyof typeof CareAbout];

export const ALL_CARE_ABOUT = Object.freeze([
  CareAbout.Agents,
  CareAbout.Commits,
  CareAbout.Redaction,
  CareAbout.FailClosed,
  CareAbout.Encrypted,
  CareAbout.Papers,
  CareAbout.License,
  CareAbout.Dataset,
  CareAbout.OpenSource,
] as const);

/** A question on the form: its wire name, its label, and what to say when its answer will not do. */
export const WaitlistField = Object.freeze({
  Name: closed("name", "name", { message: "enter your name, up to 200 characters." }),
  Email: closed("email", "email", { message: "enter an email address, like you@example.com." }),
  Employment: closed("employment", "employment", { message: "pick the one that fits best." }),
  EmploymentOther: closed("employmentOther", "what do you do?", {
    message: "say what you do in up to 200 characters, or pick another answer.",
  }),
  Organization: closed("organization", "organization or affiliation", { message: "keep it to 200 characters." }),
  Use: closed("use", "what would you use peasant for?", { message: "pick at least one." }),
  UseOther: closed("useOther", "what else would you use it for?", {
    message: "say what you'd use it for in up to 200 characters, or untick other.",
  }),
  Care: closed("care", "which of these do you care about?", { message: "pick from the list." }),
});
export type WaitlistField = (typeof WaitlistField)[keyof typeof WaitlistField];

/** the questions in the order they are asked, which is also the order their errors are reported in */
export const ALL_WAITLIST_FIELDS = Object.freeze([
  WaitlistField.Name,
  WaitlistField.Email,
  WaitlistField.Employment,
  WaitlistField.EmploymentOther,
  WaitlistField.Organization,
  WaitlistField.Use,
  WaitlistField.UseOther,
  WaitlistField.Care,
] as const);

/** the hidden field only a bot fills in */
export const HONEYPOT_FIELD = "website";

const TEXT_MAX = 200;
const EMAIL_MAX = 254;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
// C0 control characters and DEL, from an escaped string so no raw control byte lives in source
const CONTROL_RE = new RegExp("[\\u0000-\\u001F\\u007F]+", "g");

/** What the page sends the route: wire values only. */
export type WaitlistRequest = {
  name: string;
  email: string;
  employment: string;
  employmentOther: string;
  organization: string;
  use: string[];
  useOther: string;
  care: string[];
  [HONEYPOT_FIELD]: string;
};

/** A response the form accepts, with every choice parsed. Free text is empty unless its "other" is picked. */
export type WaitlistSubmission = {
  readonly name: string;
  readonly email: string;
  readonly employment: Employment;
  readonly employmentOther: string;
  readonly organization: string;
  readonly uses: readonly UseCase[];
  readonly useOther: string;
  readonly cares: readonly CareAbout[];
};

/** `submission` when every answer will do; otherwise null and the questions that need another look. */
export type WaitlistCheck = {
  readonly submission: WaitlistSubmission | null;
  readonly invalid: readonly WaitlistField[];
};

const EMPLOYMENT_BY_WIRE = byWire(ALL_EMPLOYMENT);
const USE_BY_WIRE = byWire(ALL_USE_CASES);
const CARE_BY_WIRE = byWire(ALL_CARE_ABOUT);
const FIELD_BY_WIRE = byWire(ALL_WAITLIST_FIELDS);

function record(raw: unknown): Record<string, unknown> {
  return typeof raw === "object" && raw !== null && !Array.isArray(raw) ? (raw as Record<string, unknown>) : {};
}

function text(value: unknown): string {
  return typeof value === "string" ? value.replace(CONTROL_RE, " ").replace(/\s+/g, " ").trim() : "";
}

/** the picked options in the form's order, or null when any value is not one of them */
function picks<V extends FormOption>(value: unknown, lookup: ReadonlyMap<string, V>, order: readonly V[]): V[] | null {
  if (value === undefined) return [];
  if (!Array.isArray(value)) return null;
  const picked = new Set<V>();
  for (const wire of value) {
    const member = typeof wire === "string" ? lookup.get(wire) : undefined;
    if (!member) return null;
    picked.add(member);
  }
  return order.filter((member) => picked.has(member));
}

/** true when the hidden field carries anything: a person never sees it */
export function honeypotFilled(raw: unknown): boolean {
  return text(record(raw)[HONEYPOT_FIELD]) !== "";
}

/**
 * Checks what the page sent. The page runs it before sending, for answers on the spot; the route
 * runs it again, and only the route's verdict decides what reaches Google.
 */
export function checkWaitlist(raw: unknown): WaitlistCheck {
  const input = record(raw);
  const invalid = new Set<WaitlistField>();

  const name = text(input.name);
  if (name === "" || name.length > TEXT_MAX) invalid.add(WaitlistField.Name);

  const email = text(input.email);
  if (email.length > EMAIL_MAX || !EMAIL_RE.test(email)) invalid.add(WaitlistField.Email);

  const employment = (typeof input.employment === "string" && EMPLOYMENT_BY_WIRE.get(input.employment)) || null;
  if (!employment) invalid.add(WaitlistField.Employment);
  const employmentOther = employment?.takesText ? text(input.employmentOther) : "";
  if (employment?.takesText && (employmentOther === "" || employmentOther.length > TEXT_MAX)) {
    invalid.add(WaitlistField.EmploymentOther);
  }

  const organization = text(input.organization);
  if (organization.length > TEXT_MAX) invalid.add(WaitlistField.Organization);

  const uses = picks(input.use, USE_BY_WIRE, ALL_USE_CASES);
  if (!uses || uses.length === 0) invalid.add(WaitlistField.Use);
  const usesOther = uses?.some((use) => use.takesText) ?? false;
  const useOther = usesOther ? text(input.useOther) : "";
  if (usesOther && (useOther === "" || useOther.length > TEXT_MAX)) invalid.add(WaitlistField.UseOther);

  const cares = picks(input.care, CARE_BY_WIRE, ALL_CARE_ABOUT);
  if (!cares) invalid.add(WaitlistField.Care);

  if (invalid.size > 0 || !employment || !uses || !cares) {
    return { submission: null, invalid: ALL_WAITLIST_FIELDS.filter((field) => invalid.has(field)) };
  }
  return {
    submission: { name, email, employment, employmentOther, organization, uses, useOther, cares },
    invalid: [],
  };
}

function appendChoice(body: URLSearchParams, entry: string, choice: FormOption, otherText: string) {
  body.append(entry, choice.google);
  if (choice.takesText) body.append(`${entry}${GOOGLE_FORM.otherResponseSuffix}`, otherText);
}

/** The response Google records: one `entry.N` per answer, repeated once per ticked box. */
export function googleFormBody(submission: WaitlistSubmission): URLSearchParams {
  const { entry } = GOOGLE_FORM;
  const body = new URLSearchParams();
  body.append(entry.name, submission.name);
  body.append(entry.email, submission.email);
  appendChoice(body, entry.employment, submission.employment, submission.employmentOther);
  if (submission.organization !== "") body.append(entry.organization, submission.organization);
  for (const use of submission.uses) appendChoice(body, entry.use, use, submission.useOther);
  for (const care of submission.cares) appendChoice(body, entry.care, care, "");
  return body;
}

/**
 * True when Google's answer says it recorded the response: a 2xx page that is not the form served
 * again. Google refuses a response by serving the form again with its questions, whose ids then
 * appear in the page. Its confirmation page carries none of them. That page is recognised by its
 * "Submit another response" link, or, when the form's settings hide that link, by being a page of
 * this form at all (it still carries the form's key, in its own `FB_PUBLIC_LOAD_DATA_`, which
 * there lists no questions). Any other status, a redirect included, is a failure.
 */
export function googleRecorded(status: number, page: string): boolean {
  if (status < 200 || status > 299) return false;
  const questionIds = Object.values(GOOGLE_FORM.entry).map((entry) => entry.slice("entry.".length));
  if (questionIds.some((id) => new RegExp(`\\b${id}\\b`).test(page))) return false;
  return page.includes(GOOGLE_FORM.confirmation) || page.includes(GOOGLE_FORM.key);
}

/** Why a sign-up did not go through. The label is what the page tells the person. */
export const WaitlistFailure = Object.freeze({
  Validation: closed("validation", "some answers need another look. they're marked in the form.", { status: 400 }),
  Upstream: closed("upstream", "the waitlist didn't take that just now. your answers are still here, so try again.", {
    status: 502,
  }),
  RateLimited: closed("rate_limited", "a lot of sign-ups came from this network just now. wait a minute, then try again.", {
    status: 429,
  }),
});
export type WaitlistFailure = (typeof WaitlistFailure)[keyof typeof WaitlistFailure];

export const ALL_WAITLIST_FAILURES = Object.freeze([
  WaitlistFailure.Validation,
  WaitlistFailure.Upstream,
  WaitlistFailure.RateLimited,
] as const);

const FAILURE_BY_WIRE = byWire(ALL_WAITLIST_FAILURES);

/** what the page says when the route's answer cannot be read at all */
export const NO_ANSWER_MESSAGE = "we couldn't reach the waitlist. check your connection, then try again.";

/** The route's verdict: recorded (`failure` null), or the reason it was not and the questions at fault. */
export type WaitlistOutcome = {
  readonly failure: WaitlistFailure | null;
  readonly fields: readonly WaitlistField[];
};

export const RECORDED: WaitlistOutcome = Object.freeze({ failure: null, fields: Object.freeze([]) });

export function failedWith(failure: WaitlistFailure, fields: readonly WaitlistField[] = []): WaitlistOutcome {
  return { failure, fields };
}

/** The outcome on the wire: `{ ok: true }`, or `{ reason, fields }` naming the failure. */
export function outcomeWire(outcome: WaitlistOutcome) {
  return outcome.failure
    ? { reason: outcome.failure.wire, fields: outcome.fields.map((field) => field.wire) }
    : { ok: true as const };
}

/** Reads the route's answer; null when it is not one the route gives, so the page can say so. */
export function parseWaitlistAnswer(raw: unknown): WaitlistOutcome | null {
  const answer = record(raw);
  if (typeof answer.reason === "string") {
    const failure = FAILURE_BY_WIRE.get(answer.reason);
    if (!failure) return null;
    const wires = Array.isArray(answer.fields) ? answer.fields : [];
    const fields = new Set(wires.flatMap((wire) => (typeof wire === "string" ? [FIELD_BY_WIRE.get(wire)] : [])));
    return failedWith(
      failure,
      ALL_WAITLIST_FIELDS.filter((field) => fields.has(field)),
    );
  }
  return answer.ok === true ? RECORDED : null;
}

/* every member is in its ordered set */
type Missing<T, A extends readonly unknown[]> = Exclude<T, A[number]>;
const _allEmployment: Missing<Employment, typeof ALL_EMPLOYMENT> extends never ? true : never = true;
const _allUseCases: Missing<UseCase, typeof ALL_USE_CASES> extends never ? true : never = true;
const _allCareAbout: Missing<CareAbout, typeof ALL_CARE_ABOUT> extends never ? true : never = true;
const _allFields: Missing<WaitlistField, typeof ALL_WAITLIST_FIELDS> extends never ? true : never = true;
const _allFailures: Missing<WaitlistFailure, typeof ALL_WAITLIST_FAILURES> extends never ? true : never = true;
void [_allEmployment, _allUseCases, _allCareAbout, _allFields, _allFailures];
