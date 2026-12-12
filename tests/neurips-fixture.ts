import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { parse } from "yaml";

type Named = { name: string };

export type NeuripsFixture = {
  version: 1;
  google: {
    action: string;
    options: { employment: string[]; use: string[]; care: string[] };
  };
  recorded: Array<Named & { request: Record<string, unknown>; google: Array<[string, string]> }>;
  invalid: {
    base: Record<string, unknown>;
    cases: Array<Named & { replace?: unknown; change?: Record<string, unknown>; fields: string[] }>;
  };
  upstream: Array<Named & { status?: number; page?: string; throws?: boolean; recorded: boolean }>;
  answers: Array<Named & { raw: unknown; recorded?: boolean; reason?: string | null; fields?: string[] }>;
  page: {
    heading: string;
    join: string;
    submit: string;
    done: string;
    what: string;
    privacy: { label: string; href: string };
  };
  required: string[];
};

/** an invalid case's request: its replacement, or its change laid over the base */
export function invalidRequest(fixture: NeuripsFixture, entry: NeuripsFixture["invalid"]["cases"][number]): unknown {
  return entry.replace !== undefined ? entry.replace : { ...fixture.invalid.base, ...entry.change };
}

/** testdata/neurips/waitlist.yaml, the waitlist's independent oracle */
export function loadNeuripsFixture(): NeuripsFixture {
  const path = "testdata/neurips/waitlist.yaml";
  const root = parse(readFileSync(resolve(path), "utf8")) as NeuripsFixture;
  if (root?.version !== 1) throw new Error(`${path}: expected version 1; update the loader with the fixture.`);
  const names = new Set(
    [...root.recorded, ...root.invalid.cases, ...root.upstream, ...root.answers].map((entry) => entry.name),
  );
  for (const name of root.required) {
    if (!names.has(name)) throw new Error(`${path}: the required case "${name}" is missing.`);
  }
  return root;
}
