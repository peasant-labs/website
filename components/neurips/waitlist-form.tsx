"use client";

import { TriangleAlert } from "@peasant-labs/fairtrade/icons";
import { Button, Checkbox, Input, Radio } from "@peasant-labs/fairtrade/ui";
import { PRIVACY_URL } from "@/lib/site";
import {
  ALL_CARE_ABOUT,
  ALL_EMPLOYMENT,
  ALL_USE_CASES,
  checkWaitlist,
  HONEYPOT_FIELD,
  NO_ANSWER_MESSAGE,
  parseWaitlistAnswer,
  WaitlistFailure,
  WaitlistField,
  type CareAbout,
  type Employment,
  type FormOption,
  type UseCase,
  type WaitlistOutcome,
  type WaitlistRequest,
} from "@/lib/neurips-waitlist";
import {
  useEffect,
  useRef,
  useState,
  type ButtonHTMLAttributes,
  type ComponentType,
  type FormEvent,
  type InputHTMLAttributes,
  type ReactNode,
} from "react";

/*
 * fairtrade's controls spread every unrecognised prop onto the element they render, but their
 * generated types stop at the props they name. These casts restore the native attributes the form
 * needs, the same way the contact form does.
 */
type SubmitButtonProps = Parameters<typeof Button>[0] & ButtonHTMLAttributes<HTMLButtonElement>;
type TextInputProps = Parameters<typeof Input>[0] & Omit<InputHTMLAttributes<HTMLInputElement>, "value" | "onChange">;
/* fairtrade's Checkbox calls onChange(checked, event); its generated type intersects that with the native handler, which no function satisfies */
type ChoiceBoxProps = Omit<InputHTMLAttributes<HTMLInputElement>, "onChange"> & {
  checked: boolean;
  onChange: (checked: boolean) => void;
  children: ReactNode;
};
const SubmitButton = Button as ComponentType<SubmitButtonProps>;
const TextInput = Input as ComponentType<TextInputProps>;
const ChoiceBox = Checkbox as unknown as ComponentType<ChoiceBoxProps>;

/** the id of the control a question's error is tied to, and that takes focus when it is wrong */
const controlId = (field: WaitlistField) => `nw-${field.wire}`;
const errorId = (field: WaitlistField) => `${controlId(field)}-err`;

const SUCCESS_MESSAGE = "we'll email you when early access opens.";

function toggled<V>(set: ReadonlySet<V>, value: V, on: boolean): ReadonlySet<V> {
  const next = new Set(set);
  if (on) next.add(value);
  else next.delete(value);
  return next;
}

function FieldError({ field, shown }: { field: WaitlistField; shown: boolean }) {
  if (!shown) return null;
  return (
    <span className="is-error" id={errorId(field)}>
      <TriangleAlert className="lucide" aria-hidden="true" /> {field.message}
    </span>
  );
}

function Legend({ field, note }: { field: WaitlistField; note?: string }) {
  return (
    <legend className="label nw-legend">
      {field.label}
      {note ? <span className="pj-optional"> ({note})</span> : null}
    </legend>
  );
}

/**
 * The waitlist form. It checks the answers before sending them, then posts them to
 * /api/waitlist, which checks them again and forwards them to the team's Google Form. It says the
 * person is on the list only when the route reports that Google recorded the response.
 */
export function WaitlistForm({ after }: { after: ReactNode }) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [employment, setEmployment] = useState<Employment | null>(null);
  const [employmentOther, setEmploymentOther] = useState("");
  const [organization, setOrganization] = useState("");
  const [uses, setUses] = useState<ReadonlySet<UseCase>>(() => new Set());
  const [useOther, setUseOther] = useState("");
  const [cares, setCares] = useState<ReadonlySet<CareAbout>>(() => new Set());
  const [invalid, setInvalid] = useState<ReadonlySet<WaitlistField>>(() => new Set());
  const [sending, setSending] = useState(false);
  const [outcome, setOutcome] = useState<WaitlistOutcome | null>(null);
  const [message, setMessage] = useState("");
  const honeypot = useRef<HTMLInputElement>(null);
  const doneHeading = useRef<HTMLHeadingElement>(null);

  const recorded = outcome !== null && outcome.failure === null;

  useEffect(() => {
    if (recorded) doneHeading.current?.focus();
  }, [recorded]);

  const isInvalid = (field: WaitlistField) => invalid.has(field);
  const settle = (field: WaitlistField) => {
    if (invalid.has(field)) setInvalid(toggled(invalid, field, false));
  };
  const groupInputProps = (field: WaitlistField, index: number) => ({
    id: index === 0 ? controlId(field) : undefined,
    "aria-invalid": isInvalid(field) || undefined,
    "aria-describedby": isInvalid(field) ? errorId(field) : undefined,
  });

  function request(): WaitlistRequest {
    return {
      name,
      email,
      employment: employment?.wire ?? "",
      employmentOther,
      organization,
      use: ALL_USE_CASES.filter((use) => uses.has(use)).map((use) => use.wire),
      useOther,
      care: ALL_CARE_ABOUT.filter((care) => cares.has(care)).map((care) => care.wire),
      [HONEYPOT_FIELD]: honeypot.current?.value ?? "",
    };
  }

  function showInvalid(fields: readonly WaitlistField[]) {
    setInvalid(new Set(fields));
    const first = fields[0];
    if (first) document.getElementById(controlId(first))?.focus();
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    // the controls stay enabled while sending, so focus stays where it was; a second press waits
    if (sending) return;

    const body = request();
    const check = checkWaitlist(body);
    if (!check.submission) {
      setMessage(WaitlistFailure.Validation.label);
      showInvalid(check.invalid);
      return;
    }

    setSending(true);
    setMessage("");
    let answer: WaitlistOutcome | null = null;
    try {
      const response = await fetch("/api/waitlist", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(body),
      });
      answer = parseWaitlistAnswer(await response.json());
    } catch {
      answer = null;
    }
    setSending(false);
    setOutcome(answer);

    if (!answer) {
      setMessage(NO_ANSWER_MESSAGE);
    } else if (!answer.failure) {
      setMessage(SUCCESS_MESSAGE);
    } else {
      setMessage(answer.failure.label);
      if (answer.fields.length > 0) showInvalid(answer.fields);
    }
  }

  const choice = <V extends FormOption>(
    field: WaitlistField,
    options: readonly V[],
    picked: ReadonlySet<V>,
    pick: (option: V, on: boolean) => void,
  ) =>
    options.map((option, index) => (
      <ChoiceBox
        key={option.wire}
        name={field.wire}
        value={option.wire}
        checked={picked.has(option)}
        onChange={(on) => pick(option, on)}
        {...groupInputProps(field, index)}
      >
        {option.label}
      </ChoiceBox>
    ));

  return (
    <div className="nw-waitlist">
      {recorded ? null : (
        <p className="nw-join-lede">Leave your email and we&apos;ll let you know when early access opens.</p>
      )}
      {recorded ? (
        <h3 ref={doneHeading} className="nw-done" tabIndex={-1} data-waitlist-done>
          you&apos;re on the list
        </h3>
      ) : (
        <form className="nw-form" onSubmit={onSubmit} noValidate data-waitlist-form aria-busy={sending || undefined}>
          {/* the honeypot: off-screen for everyone, reachable only by a bot reading the markup */}
          <div aria-hidden="true" className="pj-honeypot">
            <label htmlFor="nw-website">website</label>
            <input ref={honeypot} id="nw-website" name={HONEYPOT_FIELD} type="text" tabIndex={-1} autoComplete="off" />
          </div>

          <TextInput
            id={controlId(WaitlistField.Name)}
            name={WaitlistField.Name.wire}
            label={WaitlistField.Name.label}
            autoComplete="name"
            maxLength={200}
            required
            value={name}
            error={isInvalid(WaitlistField.Name) ? WaitlistField.Name.message : undefined}
            onChange={(event) => {
              setName(event.target.value);
              settle(WaitlistField.Name);
            }}
          />

          <TextInput
            id={controlId(WaitlistField.Email)}
            name={WaitlistField.Email.wire}
            label={WaitlistField.Email.label}
            type="email"
            inputMode="email"
            autoComplete="email"
            autoCapitalize="none"
            spellCheck={false}
            maxLength={254}
            required
            value={email}
            error={isInvalid(WaitlistField.Email) ? WaitlistField.Email.message : undefined}
            onChange={(event) => {
              setEmail(event.target.value);
              settle(WaitlistField.Email);
            }}
          />

          <fieldset className="nw-group" data-question={WaitlistField.Employment.wire}>
            <Legend field={WaitlistField.Employment} />
            <div className="nw-options">
              {ALL_EMPLOYMENT.map((option, index) => (
                <Radio
                  key={option.wire}
                  name={WaitlistField.Employment.wire}
                  value={option.wire}
                  checked={employment === option}
                  required
                  onChange={() => {
                    setEmployment(option);
                    settle(WaitlistField.Employment);
                  }}
                  {...groupInputProps(WaitlistField.Employment, index)}
                >
                  {option.label}
                </Radio>
              ))}
            </div>
            {employment?.takesText ? (
              <TextInput
                id={controlId(WaitlistField.EmploymentOther)}
                name={WaitlistField.EmploymentOther.wire}
                label={WaitlistField.EmploymentOther.label}
                maxLength={200}
                value={employmentOther}
                error={isInvalid(WaitlistField.EmploymentOther) ? WaitlistField.EmploymentOther.message : undefined}
                onChange={(event) => {
                  setEmploymentOther(event.target.value);
                  settle(WaitlistField.EmploymentOther);
                }}
              />
            ) : null}
            <FieldError field={WaitlistField.Employment} shown={isInvalid(WaitlistField.Employment)} />
          </fieldset>

          <TextInput
            id={controlId(WaitlistField.Organization)}
            name={WaitlistField.Organization.wire}
            label={
              <>
                {WaitlistField.Organization.label} <span className="pj-optional">(optional)</span>
              </>
            }
            autoComplete="organization"
            maxLength={200}
            value={organization}
            error={isInvalid(WaitlistField.Organization) ? WaitlistField.Organization.message : undefined}
            onChange={(event) => {
              setOrganization(event.target.value);
              settle(WaitlistField.Organization);
            }}
          />

          <fieldset className="nw-group" data-question={WaitlistField.Use.wire}>
            <Legend field={WaitlistField.Use} note="pick any" />
            <div className="nw-options">
              {choice(WaitlistField.Use, ALL_USE_CASES, uses, (option, on) => {
                setUses(toggled(uses, option, on));
                settle(WaitlistField.Use);
                if (option.takesText) settle(WaitlistField.UseOther);
              })}
            </div>
            {ALL_USE_CASES.some((use) => use.takesText && uses.has(use)) ? (
              <TextInput
                id={controlId(WaitlistField.UseOther)}
                name={WaitlistField.UseOther.wire}
                label={WaitlistField.UseOther.label}
                maxLength={200}
                value={useOther}
                error={isInvalid(WaitlistField.UseOther) ? WaitlistField.UseOther.message : undefined}
                onChange={(event) => {
                  setUseOther(event.target.value);
                  settle(WaitlistField.UseOther);
                }}
              />
            ) : null}
            <FieldError field={WaitlistField.Use} shown={isInvalid(WaitlistField.Use)} />
          </fieldset>

          <fieldset className="nw-group" data-question={WaitlistField.Care.wire}>
            <Legend field={WaitlistField.Care} note="pick any, optional" />
            <div className="nw-options">
              {choice(WaitlistField.Care, ALL_CARE_ABOUT, cares, (option, on) => {
                setCares(toggled(cares, option, on));
                settle(WaitlistField.Care);
              })}
            </div>
            <FieldError field={WaitlistField.Care} shown={isInvalid(WaitlistField.Care)} />
          </fieldset>

          <p className="nw-privacy">
            Your answers are stored in a Google Form we use for this waitlist. See our{" "}
            <a className="site-link" href={PRIVACY_URL}>
              privacy notice
            </a>
            .
          </p>
          <SubmitButton type="submit" variant="primary" loading={sending} aria-disabled={sending || undefined}>
            {sending ? "sending..." : "join the waitlist"}
          </SubmitButton>
        </form>
      )}
      {/* one live region for the whole exchange, kept mounted so the outcome is always announced */}
      <p className="nw-status" role="status" aria-live="polite" data-waitlist-status={recorded ? "done" : "problem"}>
        {message}
      </p>
      {recorded ? after : null}
    </div>
  );
}
