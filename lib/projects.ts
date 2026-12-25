import type { RedactionCategory } from "@peasant-labs/fairtrade/ui";
import type { Metadata } from "next";

export const SITE_URL = "https://peasantlabs.org" as const;
export const SITE_NAME = "peasant" as const;

export type ProjectSlug = "peasant" | "village";
export type Three<T> = readonly [T, T, T];
export type Four<T> = readonly [T, T, T, T];
export type Five<T> = readonly [T, T, T, T, T];
export type Six<T> = readonly [T, T, T, T, T, T];

export type AdvertisedState =
  | "public-release"
  | "private-preview"
  | "current-source"
  | "private-contributor-development"
  | "not-publicly-available";

export type ComparisonStatus = "yes" | "partial" | "not-documented";

export type SourceScope =
  | AdvertisedState
  | "vendor-documented"
  | "bundle-definition";

export const EVIDENCE_IDS = [
  "peasant-public-release",
  "peasant-current-corpus-2026-12-25",
  "peasant-readme",
  "peasant-adapters",
  "peasant-selection-redaction",
  "peasant-network",
  "peasant-search",
  "peasant-pull",
  "peasant-license",
  "peasant-schema-pin",
  "village-readme",
  "village-collectives",
  "village-governance",
  "village-schema-pin",
  "schema-public-release",
  "schema-current",
  "fairtrade-package",
  "bundle-definition",
  "entire-home",
  "entire-projects",
  "entire-docs-index",
  "entire-cli-repo",
  "entire-cli-release",
  "entire-quickstart",
  "entire-agents",
  "entire-security",
  "entire-checkpoint-storage",
  "entire-keep-local",
  "entire-separate-repo",
  "entire-import-history",
  "entire-platform",
  "entire-session-sharing",
  "entire-stream",
  "entire-members",
  "entire-teams",
  "entire-search",
  "entire-dispatches",
  "entire-repositories",
  "entire-repository-limitations",
  "entire-privacy",
  "entire-terms",
  "entire-declared-corpus-2026-12-25",
] as const;

export type EvidenceId = (typeof EVIDENCE_IDS)[number];
export type DateString = `${number}-${number}-${number}`;
export type HttpsUrl = `https://${string}`;
export type InternalHref = `/${string}`;
export type PublicHref = InternalHref | HttpsUrl;

export type EvidenceRecord = Readonly<{
  id: EvidenceId;
  label: string;
  claim: string;
  sourceScope: SourceScope;
  advertisedState?: AdvertisedState;
  revisionOrVersion: string;
  verifiedOn: DateString;
  reverifyBy: DateString;
  reviewOwner: string;
  internalProvenance: string;
  sourceIds: readonly EvidenceId[];
  publicHref?: HttpsUrl;
  publishedOn?: string;
}>;

const REVIEW = {
  verifiedOn: "2026-12-25",
  reverifyBy: "2027-01-25",
  reviewOwner: "peasant labs website maintainers",
} as const;

export const EVIDENCE = {
  "peasant-public-release": {
    id: "peasant-public-release",
    label: "peasant public release",
    claim: "The cited official Peasant release is public.",
    sourceScope: "public-release",
    advertisedState: "public-release",
    revisionOrVersion:
      "v0.40.0 at b79eaffdc4d8c6b2a617538789b4c5ef0e69bbc4",
    internalProvenance: "peasant public release tag and commit",
    sourceIds: [],
    publicHref: "https://github.com/peasant-labs/peasant/releases/tag/v0.40.0",
    publishedOn: "2026-12-25T03:27:46Z",
    ...REVIEW,
  },
  "peasant-current-corpus-2026-12-25": {
    id: "peasant-current-corpus-2026-12-25",
    label: "peasant current-source corpus",
    claim:
      "The reviewed peasant corpus covers its README, adapter registry, search, Kickstart, pull, network, and license state.",
    sourceScope: "current-source",
    advertisedState: "current-source",
    revisionOrVersion: "762ad0b66f12f12ca6f2338e29701158ec70fcfe",
    internalProvenance: "peasant current source reviewed at the pinned revision",
    sourceIds: [],
    ...REVIEW,
  },
  "peasant-readme": {
    id: "peasant-readme",
    label: "peasant current README",
    claim:
      "peasant documents local SQLite storage, normalized transcript detail, explicit village push and pull, analytics, and Git associations where observed.",
    sourceScope: "current-source",
    advertisedState: "current-source",
    revisionOrVersion: "762ad0b66f12f12ca6f2338e29701158ec70fcfe",
    internalProvenance: "peasant/develop/README.md",
    sourceIds: ["peasant-current-corpus-2026-12-25"],
    ...REVIEW,
  },
  "peasant-adapters": {
    id: "peasant-adapters",
    label: "peasant adapter registry",
    claim:
      "Current source registers adapters for Claude Code, OpenCode, Codex, Cursor, Strike, Pi, and Antigravity CLI.",
    sourceScope: "current-source",
    advertisedState: "current-source",
    revisionOrVersion: "762ad0b66f12f12ca6f2338e29701158ec70fcfe",
    internalProvenance: "peasant/internal/ingest/adapter.go:488-509",
    sourceIds: ["peasant-current-corpus-2026-12-25"],
    ...REVIEW,
  },
  "peasant-selection-redaction": {
    id: "peasant-selection-redaction",
    label: "peasant selection and redaction guide",
    claim:
      "Kickstart persists selected projects, branches, and sessions and documents Standard redaction for later explicit sharing.",
    sourceScope: "current-source",
    advertisedState: "current-source",
    revisionOrVersion: "762ad0b66f12f12ca6f2338e29701158ec70fcfe",
    internalProvenance: "peasant/docs/KICKSTART.md",
    sourceIds: ["peasant-current-corpus-2026-12-25"],
    ...REVIEW,
  },
  "peasant-network": {
    id: "peasant-network",
    label: "peasant network guide",
    claim:
      "peasant documents every action that sends data off the machine; automatic publishing is off until a hook is installed for one repository.",
    sourceScope: "current-source",
    advertisedState: "current-source",
    revisionOrVersion: "762ad0b66f12f12ca6f2338e29701158ec70fcfe",
    internalProvenance: "peasant/docs/NETWORK.md",
    sourceIds: ["peasant-current-corpus-2026-12-25"],
    ...REVIEW,
  },
  "peasant-search": {
    id: "peasant-search",
    label: "peasant local full-text search",
    claim:
      "Current source provides local FTS5 full-text search over recorded message entries.",
    sourceScope: "current-source",
    advertisedState: "current-source",
    revisionOrVersion: "762ad0b66f12f12ca6f2338e29701158ec70fcfe",
    internalProvenance:
      "peasant/develop/internal/store/baseline_schema.sql and internal/api/provider.go",
    sourceIds: ["peasant-current-corpus-2026-12-25"],
    ...REVIEW,
  },
  "peasant-pull": {
    id: "peasant-pull",
    label: "peasant village pull guide",
    claim:
      "Pulled foreign transcripts use a separate one-way namespace and do not become owned analytics or re-push candidates.",
    sourceScope: "current-source",
    advertisedState: "current-source",
    revisionOrVersion: "762ad0b66f12f12ca6f2338e29701158ec70fcfe",
    internalProvenance: "peasant/develop/docs/pull.md",
    sourceIds: ["peasant-current-corpus-2026-12-25"],
    ...REVIEW,
  },
  "peasant-license": {
    id: "peasant-license",
    label: "peasant Apache-2.0 license",
    claim:
      "peasant is licensed under Apache-2.0; content licenses attached to published data are separate.",
    sourceScope: "current-source",
    advertisedState: "current-source",
    revisionOrVersion: "762ad0b66f12f12ca6f2338e29701158ec70fcfe",
    internalProvenance: "peasant/LICENSE and README.md",
    sourceIds: ["peasant-current-corpus-2026-12-25"],
    publicHref: "https://github.com/peasant-labs/peasant/blob/develop/LICENSE",
    ...REVIEW,
  },
  "peasant-schema-pin": {
    id: "peasant-schema-pin",
    label: "peasant schema consumer pin",
    claim: "peasant consumes the canonical schema module pinned in its inspected go.mod.",
    sourceScope: "current-source",
    advertisedState: "current-source",
    revisionOrVersion:
      "peasant 762ad0b66f12f12ca6f2338e29701158ec70fcfe, schema v0.74.0",
    internalProvenance: "peasant/go.mod:23",
    sourceIds: ["peasant-current-corpus-2026-12-25"],
    ...REVIEW,
  },
  "village-readme": {
    id: "village-readme",
    label: "village current README",
    claim:
      "village stores selected published copies and documents a contributor Docker Compose stack and peasant-driven publishing.",
    sourceScope: "current-source",
    advertisedState: "current-source",
    revisionOrVersion: "1aba57b0105385e26c6c9727feb341190f828e6f",
    internalProvenance: "village/develop/README.md",
    sourceIds: [],
    ...REVIEW,
  },
  "village-collectives": {
    id: "village-collectives",
    label: "village collective controls",
    claim:
      "Current source describes collectives as groups governing shared data with open, verified-only, and curated contribution modes.",
    sourceScope: "current-source",
    advertisedState: "current-source",
    revisionOrVersion: "1aba57b0105385e26c6c9727feb341190f828e6f",
    internalProvenance:
      "village/develop/frontend/src/app/groups and collective settings routes",
    sourceIds: ["village-readme"],
    ...REVIEW,
  },
  "village-governance": {
    id: "village-governance",
    label: "village governance invariants",
    claim:
      "village documents optional CC licensing, public/private/shared visibility, trigger-written append-only governance events, and SQL-enforced pull authorization.",
    sourceScope: "current-source",
    advertisedState: "current-source",
    revisionOrVersion: "1aba57b0105385e26c6c9727feb341190f828e6f",
    internalProvenance: "village/develop/docs/database-invariants.md",
    sourceIds: ["village-readme"],
    ...REVIEW,
  },
  "village-schema-pin": {
    id: "village-schema-pin",
    label: "village schema consumer pin",
    claim: "village consumes the canonical schema module pinned in its inspected go.mod.",
    sourceScope: "current-source",
    advertisedState: "current-source",
    revisionOrVersion:
      "village 1aba57b0105385e26c6c9727feb341190f828e6f, schema v0.74.0",
    internalProvenance: "village/develop/backend/go.mod:18",
    sourceIds: ["village-readme"],
    ...REVIEW,
  },
  "schema-public-release": {
    id: "schema-public-release",
    label: "Public schema v0.74.0 release",
    claim:
      "The public Apache-2.0 schema release provides canonical Go, TypeScript, Zod, and OpenAPI contracts.",
    sourceScope: "public-release",
    advertisedState: "public-release",
    revisionOrVersion:
      "v0.74.0 at 8a73483e850627cab5e6688d72069b3617f56398",
    internalProvenance: "schema release and commit-pinned README",
    sourceIds: [],
    publicHref:
      "https://github.com/peasant-labs/schema/releases/tag/v0.74.0",
    publishedOn: "2026-12-24T21:19:32Z",
    ...REVIEW,
  },
  "schema-current": {
    id: "schema-current",
    label: "schema current source",
    claim:
      "Current schema source declares the Village API, Peasant Local API, and Types spec versions in versions.go.",
    sourceScope: "current-source",
    advertisedState: "current-source",
    revisionOrVersion: "8a73483e850627cab5e6688d72069b3617f56398",
    internalProvenance: "schema/develop/README.md and versions.go",
    sourceIds: ["schema-public-release"],
    publicHref: "https://github.com/peasant-labs/schema",
    ...REVIEW,
  },
  "fairtrade-package": {
    id: "fairtrade-package",
    label: "fairtrade package used by this site",
    claim:
      "The published package provides the canonical tokens, base styles, component CSS, icons, and React UI exports used by these pages.",
    sourceScope: "public-release",
    advertisedState: "public-release",
    revisionOrVersion:
      "0.14.0 at a41de131911d558770dd8214e3019a05a491653a",
    internalProvenance:
      "npm tarball sha512-j4hNRxQz/lXvbXGK19TFCQnLBJ8DJVzyK7QeCYf3nuQ5aGlYaeoVPb0Mv3oO/EK/geWDcMFAkGGyZ9YNmdO72w==",
    sourceIds: [],
    publicHref:
      "https://registry.npmjs.org/@peasant-labs/fairtrade/-/fairtrade-0.14.0.tgz",
    publishedOn: "2026-12-25T09:16:16.379Z",
    ...REVIEW,
  },
  "bundle-definition": {
    id: "bundle-definition",
    label: "Comparison bundle definition",
    claim:
      "peasant labs means peasant plus village plus schema; Entire means Entire CLI plus entire.com and its documented repository service.",
    sourceScope: "bundle-definition",
    revisionOrVersion: "comparison scope verified 2026-12-25",
    internalProvenance:
      "project comparison research, balanced comparison scope",
    sourceIds: [
      "peasant-current-corpus-2026-12-25",
      "village-readme",
      "schema-public-release",
      "entire-declared-corpus-2026-12-25",
    ],
    ...REVIEW,
  },
  "entire-home": {
    id: "entire-home",
    label: "Entire homepage",
    claim: "Entire describes itself as a Git forge for people and agents, with hosting, review, search, CI, and session capture.",
    sourceScope: "vendor-documented",
    revisionOrVersion: "vendor page reviewed 2026-12-25",
    internalProvenance: "Official Entire homepage",
    sourceIds: [],
    publicHref: "https://entire.com/",
    ...REVIEW,
  },
  "entire-projects": {
    id: "entire-projects",
    label: "Entire projects access page",
    claim: "The Entire projects URL is sign-in gated for signed-out review.",
    sourceScope: "vendor-documented",
    revisionOrVersion: "vendor page reviewed 2026-12-25",
    internalProvenance: "Official Entire projects page",
    sourceIds: [],
    publicHref: "https://entire.com/projects",
    ...REVIEW,
  },
  "entire-docs-index": {
    id: "entire-docs-index",
    label: "Entire documentation index",
    claim: "The official documentation index defines the reviewed documentation corpus.",
    sourceScope: "vendor-documented",
    revisionOrVersion: "vendor docs index reviewed 2026-12-25",
    internalProvenance: "Official Entire llms.txt index",
    sourceIds: [],
    publicHref: "https://docs.entire.com/llms.txt",
    ...REVIEW,
  },
  "entire-cli-repo": {
    id: "entire-cli-repo",
    label: "Entire CLI repository",
    claim: "Entire publishes its CLI repository and MIT license context.",
    sourceScope: "public-release",
    advertisedState: "public-release",
    revisionOrVersion: "public repository reviewed 2026-12-25",
    internalProvenance: "Official Entire CLI repository",
    sourceIds: [],
    publicHref: "https://github.com/entireio/cli",
    ...REVIEW,
  },
  "entire-cli-release": {
    id: "entire-cli-release",
    label: "Entire CLI v0.14.1",
    claim: "The cited official Entire CLI release is public and is not marked prerelease.",
    sourceScope: "public-release",
    advertisedState: "public-release",
    revisionOrVersion:
      "v0.14.1 at ce26f17de08a6bebbc4769af2e270e0e168817f0",
    internalProvenance: "Official Entire CLI release",
    sourceIds: ["entire-cli-repo"],
    publicHref: "https://github.com/entireio/cli/releases/tag/v0.14.1",
    publishedOn: "2026-12-15T09:44:13Z",
    ...REVIEW,
  },
  "entire-quickstart": {
    id: "entire-quickstart",
    label: "Entire quickstart",
    claim: "Entire documents checkpoint setup and a Git-linked workflow.",
    sourceScope: "vendor-documented",
    revisionOrVersion: "vendor page reviewed 2026-12-25",
    internalProvenance: "Official Entire quickstart",
    sourceIds: [],
    publicHref: "https://docs.entire.com/quickstart",
    ...REVIEW,
  },
  "entire-agents": {
    id: "entire-agents",
    label: "Entire agent integrations",
    claim:
      "Entire documents built-in agent integrations, executable agent plugins, captured context, and agent-specific resume and import limits.",
    sourceScope: "vendor-documented",
    revisionOrVersion: "vendor page reviewed 2026-12-25",
    internalProvenance: "Official Entire agents overview",
    sourceIds: [],
    publicHref: "https://docs.entire.com/agents/overview",
    ...REVIEW,
  },
  "entire-security": {
    id: "entire-security",
    label: "Entire security documentation",
    claim:
      "Entire documents built-in secret detection, custom patterns, optional PII layers, and best-effort redaction limits.",
    sourceScope: "vendor-documented",
    revisionOrVersion: "vendor page reviewed 2026-12-25",
    internalProvenance: "Official Entire security page",
    sourceIds: [],
    publicHref: "https://docs.entire.com/security",
    ...REVIEW,
  },
  "entire-checkpoint-storage": {
    id: "entire-checkpoint-storage",
    label: "Entire checkpoint storage",
    claim:
      "Entire documents checkpoint storage with code, local operation, and separate-repository options.",
    sourceScope: "vendor-documented",
    revisionOrVersion: "vendor page reviewed 2026-12-25",
    internalProvenance: "Official Entire checkpoint storage guide",
    sourceIds: [],
    publicHref:
      "https://docs.entire.com/guides/checkpoints/checkpoint-storage",
    ...REVIEW,
  },
  "entire-keep-local": {
    id: "entire-keep-local",
    label: "Entire local checkpoint mode",
    claim: "Entire documents keeping checkpoints local with push disabled.",
    sourceScope: "vendor-documented",
    revisionOrVersion: "vendor page reviewed 2026-12-25",
    internalProvenance: "Official Entire local checkpoint guide",
    sourceIds: [],
    publicHref:
      "https://docs.entire.com/guides/checkpoints/keep-checkpoints-local",
    ...REVIEW,
  },
  "entire-separate-repo": {
    id: "entire-separate-repo",
    label: "Entire separate repository storage",
    claim:
      "Entire documents a separate checkpoint repository on GitHub or GitLab, same-owner defaults, and an explicit local override.",
    sourceScope: "vendor-documented",
    revisionOrVersion: "vendor page reviewed 2026-12-25",
    internalProvenance: "Official Entire separate repository guide",
    sourceIds: [],
    publicHref:
      "https://docs.entire.com/guides/checkpoints/store-checkpoints-in-another-repo",
    ...REVIEW,
  },
  "entire-import-history": {
    id: "entire-import-history",
    label: "Entire historical import",
    claim:
      "Entire documents an experimental, read-only import of the past month of sessions from six agents; imports are searchable but not Git-linked or rewindable.",
    sourceScope: "vendor-documented",
    revisionOrVersion: "vendor page reviewed 2026-12-25",
    internalProvenance: "Official Entire historical import guide",
    sourceIds: [],
    publicHref:
      "https://docs.entire.com/guides/sessions/overview#import-past-sessions",
    ...REVIEW,
  },
  "entire-platform": {
    id: "entire-platform",
    label: "Entire web platform",
    claim:
      "Entire documents repository, checkpoint, session, activity, search, dispatch, and shared-summary browsing.",
    sourceScope: "vendor-documented",
    revisionOrVersion: "vendor page reviewed 2026-12-25",
    internalProvenance: "Official Entire web platform guide",
    sourceIds: [],
    publicHref: "https://docs.entire.com/platforms/cli-and-entire-com",
    ...REVIEW,
  },
  "entire-session-sharing": {
    id: "entire-session-sharing",
    label: "Entire public session sharing",
    claim:
      "Entire's published API description lets a person make one session public by link, take it back, and requires a repository setting for private repositories.",
    sourceScope: "vendor-documented",
    revisionOrVersion: "vendor page reviewed 2026-12-25",
    internalProvenance: "Official Entire sessions API description",
    sourceIds: [],
    publicHref:
      "https://docs.entire.com/openapi/generated/sessions.json",
    ...REVIEW,
  },
  "entire-stream": {
    id: "entire-stream",
    label: "Entire session streaming",
    claim:
      "Entire documents streaming only the sessions started with its stream command.",
    sourceScope: "vendor-documented",
    revisionOrVersion: "vendor page reviewed 2026-12-25",
    internalProvenance: "Official Entire session streaming guide",
    sourceIds: [],
    publicHref:
      "https://docs.entire.com/guides/sessions/stream-sessions",
    ...REVIEW,
  },
  "entire-members": {
    id: "entire-members",
    label: "Entire organization members",
    claim:
      "Entire documents organizations whose members join by invitation or company sign-in.",
    sourceScope: "vendor-documented",
    revisionOrVersion: "vendor page reviewed 2026-12-25",
    internalProvenance: "Official Entire members and roles guide",
    sourceIds: [],
    publicHref:
      "https://docs.entire.com/guides/configuration/members-and-roles",
    ...REVIEW,
  },
  "entire-teams": {
    id: "entire-teams",
    label: "Entire teams",
    claim:
      "Entire documents teams that give a group of organization members shared access to projects and repositories.",
    sourceScope: "vendor-documented",
    revisionOrVersion: "vendor page reviewed 2026-12-25",
    internalProvenance: "Official Entire teams guide",
    sourceIds: [],
    publicHref:
      "https://docs.entire.com/guides/configuration/teams",
    ...REVIEW,
  },
  "entire-search": {
    id: "entire-search",
    label: "Entire semantic search",
    claim:
      "Entire documents semantic and keyword search across commits and sessions, plus literal code search.",
    sourceScope: "vendor-documented",
    revisionOrVersion: "vendor page reviewed 2026-12-25",
    internalProvenance: "Official Entire semantic search guide",
    sourceIds: [],
    publicHref:
      "https://docs.entire.com/guides/search/overview",
    ...REVIEW,
  },
  "entire-dispatches": {
    id: "entire-dispatches",
    label: "Entire dispatches",
    claim:
      "Entire documents shareable Markdown summaries across repositories, branches, and time windows.",
    sourceScope: "vendor-documented",
    revisionOrVersion: "vendor page reviewed 2026-12-25",
    internalProvenance: "Official Entire dispatches guide",
    sourceIds: [],
    publicHref: "https://docs.entire.com/guides/dispatches/overview",
    ...REVIEW,
  },
  "entire-repositories": {
    id: "entire-repositories",
    label: "Entire repository service",
    claim:
      "Entire documents regional native Git hosting and GitHub-backed mirrors; GitHub remains upstream for mirrors.",
    sourceScope: "vendor-documented",
    revisionOrVersion: "vendor page reviewed 2026-12-25",
    internalProvenance: "Official Entire repositories overview",
    sourceIds: [],
    publicHref: "https://docs.entire.com/guides/repositories/overview",
    ...REVIEW,
  },
  "entire-repository-limitations": {
    id: "entire-repository-limitations",
    label: "Entire repository limitations",
    claim:
      "Entire documents a current Git LFS limitation and a GitHub LFS workaround.",
    sourceScope: "vendor-documented",
    revisionOrVersion: "vendor page reviewed 2026-12-25",
    internalProvenance: "Official Entire mirrors guide",
    sourceIds: [],
    publicHref: "https://docs.entire.com/guides/repositories/mirrors",
    ...REVIEW,
  },
  "entire-privacy": {
    id: "entire-privacy",
    label: "Entire privacy policy",
    claim: "The Entire privacy policy is part of the declared review corpus.",
    sourceScope: "vendor-documented",
    revisionOrVersion: "vendor page reviewed 2026-12-25",
    internalProvenance: "Official Entire privacy policy",
    sourceIds: [],
    publicHref: "https://entire.com/privacy",
    ...REVIEW,
  },
  "entire-terms": {
    id: "entire-terms",
    label: "Entire terms",
    claim: "The Entire terms place contributions to a licensed repository under that repository's license.",
    sourceScope: "vendor-documented",
    revisionOrVersion: "vendor page reviewed 2026-12-25",
    internalProvenance: "Official Entire terms",
    sourceIds: [],
    publicHref: "https://entire.com/terms",
    ...REVIEW,
  },
  "entire-declared-corpus-2026-12-25": {
    id: "entire-declared-corpus-2026-12-25",
    label: "Entire declared corpus",
    claim:
      "The reviewed official corpus documents repository-level licensing and invited organizations and teams; we found no license choice for a single session and no group that people join on their own.",
    sourceScope: "vendor-documented",
    revisionOrVersion: "declared official corpus reviewed 2026-12-25",
    internalProvenance:
      "Entire homepage, projects, legal pages, public CLI, release notes, indexed product documentation, and published API description",
    sourceIds: [
      "entire-home",
      "entire-projects",
      "entire-docs-index",
      "entire-cli-repo",
      "entire-cli-release",
      "entire-quickstart",
      "entire-agents",
      "entire-security",
      "entire-checkpoint-storage",
      "entire-keep-local",
      "entire-separate-repo",
      "entire-import-history",
      "entire-platform",
      "entire-session-sharing",
      "entire-stream",
      "entire-members",
      "entire-teams",
  "entire-session-sharing",
  "entire-stream",
  "entire-members",
  "entire-teams",
      "entire-search",
      "entire-dispatches",
      "entire-repositories",
      "entire-repository-limitations",
      "entire-privacy",
      "entire-terms",
    ],
    publicHref: "https://docs.entire.com/llms.txt",
    ...REVIEW,
  },
} as const satisfies Record<EvidenceId, EvidenceRecord>;

type EvidenceBacked = Readonly<{
  evidence: readonly [EvidenceId, ...EvidenceId[]];
}>;

export type RouteMetadata = Readonly<{
  title: string;
  description: string;
  canonical: InternalHref;
}>;

export type ProjectFeature = EvidenceBacked &
  Readonly<{
    id: string;
    title: string;
    body: string;
    qualification: string;
    state: AdvertisedState;
  }>;

export type ProjectInstruction = EvidenceBacked &
  Readonly<{
    id: string;
    title: string;
    body: string;
    qualification: string;
    state: AdvertisedState;
    command?: string;
    action?: Readonly<{
      label: string;
      accessibleName: string;
      href: HttpsUrl;
    }>;
  }>;

export type ProjectStory = EvidenceBacked &
  Readonly<{
    id: string;
    actor: string;
    need: string;
    action: string;
    outcome: string;
  }>;

export type RepresentativeOutput = EvidenceBacked &
  Readonly<{
    id: string;
    label: string;
    qualification: string;
    state: AdvertisedState;
    lines: readonly [string, ...string[]];
  }>;

export type ProjectLink = Readonly<{
  id: string;
  label: string;
  href: PublicHref;
  kind: "internal" | "public-source";
}>;

export type HeroFigureContent = Readonly<{
  accessibleName: string;
  stateText: string;
  caption: string;
}>;

export type ProjectCard = Readonly<{
  /** the one word the card is filed under in the two-tools section. */
  kind: string;
  outcome: string;
  proof: readonly [string, string, string];
  action: string;
  availability: string;
}>;

/** one situation peasant helps with, stated in a reader's own terms. */
export type PeasantUse = Readonly<{
  id: string;
  title: string;
  body: string;
}>;

/**
 * The peasant detail page explains one product to a first-time reader, so it
 * carries plain copy and the sequence that gets them running. Source-scoped
 * evidence, availability qualifiers, and the comparison stay on /projects,
 * where a reader has already asked for them.
 */
export type PeasantPageContent = Readonly<{
  slug: "peasant";
  name: "peasant";
  route: "/projects/peasant";
  metadata: RouteMetadata;
  card: ProjectCard;
  hero: Readonly<{ title: string; body: string }>;
  start: StartSection;
  usesTitle: string;
  usesIntro: string;
  uses: Three<PeasantUse>;
  related: readonly [ProjectLink, ...ProjectLink[]];
}>;

export type VillageExampleCollective = Readonly<{
/** one collective card shown as an example of a community to join. */
  head: string;
  title: string;
  desc: string;
  bullets: readonly [string, string];
  members: string;
  transcripts: string;
  linked: string;
}>;

/**
 * The village detail page is a short product explainer: title, the same
 * get-started wizard pattern as peasant, and a join-community example.
 */
export type VillagePageContent = Readonly<{
  slug: "village";
  /** shown as the project's name; the slug and route keep the repository's. */
  name: "online";
  route: "/projects/village";
  metadata: RouteMetadata;
  card: ProjectCard;
  hero: Readonly<{ title: string; body: string }>;
  start: StartSection;
  community: Readonly<{
    title: string;
    body: string;
    joinLabel: string;
  }>;
  example: VillageExampleCollective;
  governance: Readonly<{
    title: string;
    body: string;
  }>;
  related: readonly [ProjectLink, ...ProjectLink[]];
}>;

export type ProjectPageContent = Readonly<{
  slug: ProjectSlug;
  name: "peasant" | "online";
  route: `/projects/${ProjectSlug}`;
  metadata: RouteMetadata;
  card: ProjectCard;
  hero: EvidenceBacked &
    Readonly<{
      title: string;
      body: string;
      state: AdvertisedState;
    }>;
  availability: EvidenceBacked &
    Readonly<{
      title: string;
      body: string;
      qualification: string;
      state: AdvertisedState;
    }>;
  features: Five<ProjectFeature>;
  flow: EvidenceBacked &
    Readonly<{
      title: string;
      intro: string;
      steps: readonly [string, string, string, string, string];
    }>;
  proof: EvidenceBacked &
    Readonly<{
      title: string;
      body: string;
      points: readonly [string, string, string];
    }>;
  access: readonly [ProjectInstruction, ...ProjectInstruction[]];
  run: readonly [ProjectInstruction, ...ProjectInstruction[]];
  stories: readonly [ProjectStory, ...ProjectStory[]];
  outputs: readonly [RepresentativeOutput, ...RepresentativeOutput[]];
  related: readonly [ProjectLink, ...ProjectLink[]];
  requiredEvidence: readonly [EvidenceId, ...EvidenceId[]];
}>;

export const PROJECT_ORDER = ["peasant", "village"] as const satisfies readonly [
  ProjectSlug,
  ProjectSlug,
];

/**
 * One line of the install terminal: a shell comment saying what the step is
 * for, and the command that does it. A step without a command is a
 * prerequisite the reader satisfies away from the terminal.
 */
export type StartStep = Readonly<{
  id: string;
  title: string;
  comment: string;
  command?: string;
}>;

/**
 * One step of the /projects walkthrough, shaped for fairtrade's CliSteps: a
 * numbered marker, a title, the prose that says why, and the command that does
 * it. Unlike a terminal line the body is prose rather than a shell comment,
 * because the component sets it in the body face beside the command block.
 */
export type StoryStep = Readonly<{
  id: string;
  title: string;
  body: string;
  command: string;
}>;

/** the first-run wizard: a rail of named steps, one command in view at a time. */
export type StartSection = Readonly<{
  title: string;
  intro: string;
  stepsLabel: string;
  continueLabel: string;
  doneLabel: string;
  backLabel: string;
  copyAllLabel: string;
  steps: Five<StartStep>;
}>;

/** one question a first-time reader actually asks, answered without hedging. */
export type SuiteQuestion = Readonly<{
  id: string;
  question: string;
  answer: string;
}>;

export const SUITE = {
  metadata: {
    title: "projects | peasant",
    description:
      "Peasant keeps the sessions your coding agents leave behind on your own machine. Peasant online is where you publish the ones worth sharing.",
    canonical: "/projects",
  },
  title: "a commons for AI coding transcripts",
  intro:
    "Peasant keeps the sessions your coding agents leave behind on your own machine. Peasant online is where you publish the ones worth sharing.",
  /*
   * The heading is the question a colleague actually asks, and the paragraph
   * under it is the situation that question arrives in. The transcript browser
   * below is the answer, so the demo does not need to be announced as one — only
   * declared as sample data, which the note under the heading does.
   */
  viewerTitle: "\"hey, can you help me review this?\"",
  viewerIntro:
    "You spent Friday afternoon working through a nasty bug with an agent. On Monday someone asks how you fixed it. You want to show them that one session, not hand over everything else you have ever done.",
  /* Under the panel rather than above it: the run of steps connects straight
   * into the viewer, and a line of small print in that gap breaks the join. */
  viewerNote: "Sample data, not a real record.",
  viewerLabel: "sample session in the transcript browser",
  install: {
    command: "curl -fsSL https://peasantlabs.org/install | bash",
  },
  whatTitle: "what is peasant?",
  // The FAQ answers the licensing question in full. This paragraph only defines
  // the two tools and does not carry legal or availability qualifiers.
  whatIntro:
    "Peasant keeps your coding agent sessions private and searchable, and lets you share one with people you trust. It is two tools: peasant on your computer, and peasant online.",
  /* Two lines: the section is what we make, then what that means. The break is
   * authored rather than left to wrapping — `white-space: pre-line` on the
   * heading keeps it wherever the line lands. */
  cardsTitle: "our projects,\nlocal and open-source",
  cardsIntro: "Peasant runs on your machine. Peasant online is where published copies live.",
  story: {
    title: "install, keep, and share your sessions",
    situation:
      "Install peasant, read back what your agents already saved, then publish only the session you choose. Four commands, and everything before the last one stays on your machine.",
    stepsLabel: "getting started, install to published copy",
    steps: [
      {
        id: "install",
        title: "install",
        body: "One line, no account. It installs peasant, and everything it does from here runs on your computer.",
        command: "curl -fsSL https://peasantlabs.org/install | bash",
      },
      {
        id: "ingest",
        title: "bring your sessions in",
        body: "Reads the sessions Claude Code, Codex, Cursor, OpenCode, Strike, Pi, and Antigravity CLI already saved on your computer, and keeps them there.",
        command: "peasant ingest",
      },
      {
        id: "open-the-dashboard",
        title: "open it in your browser",
        body: "Look through what it found, read any session back, and choose what stays private before any of it leaves.",
        command: "peasant web start",
      },
      {
        id: "contribute-to-the-commons",
        title: "share one session",
        body: "Sends the session you approved to peasant online, with your private details hidden. Any subagent sessions it started and the labels you added go with it. The original stays on your computer.",
        command: "peasant village push",
      },
    ] as Four<StoryStep>,
  },
  community: {
    title: "building for community first",
    body:
      "The sessions are yours first: they sit on your machine and nothing leaves until you send it. Peasant online exists for the ones you do send, so the work behind a fix becomes something other people can learn from instead of something that disappears.",
    points: [
      "Publishing is always your choice, never a default",
      "Every shared session can carry a reuse license you pick",
      "Groups set their own rules, open to all or approved by the owner",
    ] as Three<string>,
  },
  faq: {
    title: "questions",
    label: "frequently asked questions",
    questions: [
      {
        id: "open-source",
        question: "is it open source?",
        answer:
          "Yes. Peasant, online (the village repo) and the shared schema are Apache-2.0. Session data you publish can carry its own Creative Commons content license.",
      },
      {
        id: "agents",
        question: "which coding agents does it read?",
        answer:
          "It reads sessions from Claude Code, Codex, Cursor, OpenCode, Strike, Pi, and Antigravity CLI. Sessions your tools have already deleted cannot be recovered.",
      },
      {
        id: "uploads",
        question: "does anything get uploaded on its own?",
        answer:
          "Not unless you turn that on. Peasant stores everything locally and sends a copy when you publish. You can also have it publish one repository's sessions each time you commit or push. That is off until you set it up, and private details are hidden there too.",
      },
      {
        id: "search",
        question: "how good is the search?",
        answer:
          "It is keyword search across the text of your saved sessions. It does not search by meaning, so exact words work better than descriptions.",
      },
      {
        id: "others-work",
        question: "what about sessions other people publish?",
        answer:
          "You can pull the ones you are allowed to read into a separate local space. They stay theirs, and you cannot republish them.",
      },
      {
        id: "village",
        question: "do i have to use peasant online?",
        answer:
          "No. Peasant works on its own as a local record. Peasant online only ever holds copies you send it.",
      },
    ] as readonly [SuiteQuestion, ...SuiteQuestion[]],
  },
} as const;

export const PROJECTS = {
  peasant: {
    slug: "peasant",
    name: "peasant",
    route: "/projects/peasant",
    metadata: {
      title: "peasant: local coding-agent project history",
      description:
        "peasant normalizes supported coding-agent sessions into a local project history for analysis, review, redaction, and explicit sharing.",
      canonical: "/projects/peasant",
    },
    card: {
      kind: "local",
      outcome: "saves the sessions from the coding agents you use to your own machine.",
      proof: [
        "reads Claude Code, Codex, Cursor, OpenCode, Strike, Pi, and Antigravity CLI",
        "search and reread everything locally",
        "nothing is shared unless you say so",
      ],
      action: "explore peasant",
      availability: "public release",
    },
    hero: {
      title: "keep your coding-agent transcripts. share the ones you choose.",
      body:
        "Peasant gathers the sessions Claude Code, Codex, Cursor, OpenCode, Strike, Pi, and Antigravity CLI already save on your computer, in one place you can search and read back. Nothing goes anywhere else unless you send it.",
    },
    start: {
      title: "get started",
      intro:
        "Five commands, start to finish. Everything here runs on your own machine.",
      stepsLabel: "setup steps",
      continueLabel: "continue",
      doneLabel: "done",
      backLabel: "back",
      copyAllLabel: "copy all commands",
      steps: [
        {
          id: "install",
          title: "install",
          comment: "# One line installs peasant",
          command: "curl -fsSL https://peasantlabs.org/install | bash",
        },
        {
          id: "set-up",
          title: "set up",
          comment: "# Choose which projects and sessions to keep",
          command: "peasant kickstart",
        },
        {
          id: "bring-work-in",
          title: "bring your work in",
          comment: "# Reads what your agents already saved",
          command: "peasant ingest",
        },
        {
          id: "open-it",
          title: "open it",
          comment: "# Opens your sessions in the browser",
          command: "peasant web start",
        },
        {
          id: "share-one",
          title: "share one",
          comment: "# Sends one copy to peasant online, only when you ask",
          command: "peasant village push",
        },
      ] as Five<StartStep>,
    },
    usesTitle: "where it helps",
    usesIntro: "Three things that get easier once every session is in one place.",
    uses: [
      {
        id: "remember-why",
        title: "you forgot how something got built",
        body: "Find the session behind a change and read what you and the agent actually did.",
      },
      {
        id: "one-list-for-every-tool",
        title: "you use more than one coding agent",
        body: "Every tool's sessions land in the same list, so you search once instead of four times.",
      },
      {
        id: "share-just-one",
        title: "you want to share one session",
        body: "Check it, hide what should stay private, and publish that copy to peasant online.",
      },
    ],
    related: [
      {
        id: "all-projects",
        label: "all projects",
        href: "/projects",
        kind: "internal",
      },
      {
        id: "village",
        label: "see peasant online",
        href: "/projects/village",
        kind: "internal",
      },
      {
        id: "comparison",
        label: "compare with similar tools",
        href: "/projects#comparison",
        kind: "internal",
      },
    ],
  },
  village: {
    slug: "village",
    name: "online",
    route: "/projects/village",
    metadata: {
      title: "peasant online: a governed commons for agent sessions",
      description:
        "peasant online stores selected published session copies for governed discovery, collective access, licensing, audit history, and one-way pull.",
      canonical: "/projects/village",
    },
    card: {
      kind: "open-source",
      outcome: "holds the copies you publish, with clear rules on who can read and reuse them.",
      proof: [
        "published copies, originals stay local",
        "open or owner-approved groups",
        "pull other people's work in, one way",
      ],
      action: "explore online",
      availability: "source available; run locally",
    },
    hero: {
      title: "a shared home for the agent sessions people publish",
      body:
        "Peasant online holds the sessions people choose to publish. A collective decides who can read them, each one can carry an open license for reuse, and every change to who can see what is kept on record.",
    },
    start: {
      title: "get started",
      intro:
        "Five commands, start to finish. Everything here runs on your own machine.",
      stepsLabel: "setup steps",
      continueLabel: "continue",
      doneLabel: "done",
      backLabel: "back",
      copyAllLabel: "copy all commands",
      // Same install sequence as peasant — village is reached after you share a copy.
      steps: [
        {
          id: "install",
          title: "install",
          comment: "# One line installs peasant",
          command: "curl -fsSL https://peasantlabs.org/install | bash",
        },
        {
          id: "set-up",
          title: "set up",
          comment: "# Choose which projects and sessions to keep",
          command: "peasant kickstart",
        },
        {
          id: "bring-work-in",
          title: "bring your work in",
          comment: "# Reads what your agents already saved",
          command: "peasant ingest",
        },
        {
          id: "open-it",
          title: "open it",
          comment: "# Opens your sessions in the browser",
          command: "peasant web start",
        },
        {
          id: "share-one",
          title: "share one",
          comment: "# Sends one copy to peasant online, only when you ask",
          command: "peasant village push",
        },
      ] as Five<StartStep>,
    },
    community: {
      title: "join your community",
      body:
        "A collective is a shared shelf of sessions for a team or a group. Look at what one already shares, then join it when you want to add your own and learn from theirs.",
      joinLabel: "join collective",
    },
    example: {
      head: "example collective",
      title: "desert archivists",
      desc:
        "A shared shelf for redacted transcripts about data pipelines and ingestion.",
      bullets: ["verified-only acceptance", "redaction review required"],
      members: "24",
      transcripts: "118",
      linked: "linked",
    },
    governance: {
      title: "who sees what, written down first",
      body:
        "When you join, the owners see who you are. Everyone else sees your public profile, or anonymous if you turned it off. If yours is off, you are told what the owners will see before you agree.",
    },
    related: [
      {
        id: "all-projects",
        label: "all projects",
        href: "/projects",
        kind: "internal",
      },
      {
        id: "peasant",
        label: "see peasant",
        href: "/projects/peasant",
        kind: "internal",
      },
      {
        id: "comparison",
        label: "compare with similar tools",
        href: "/projects#comparison",
        kind: "internal",
      },
    ],
  },
} as const satisfies Readonly<{
  peasant: PeasantPageContent;
  village: VillagePageContent;
}>;
export type ComparisonCell = Readonly<{
  status: ComparisonStatus;
  qualification: string;
  evidence: readonly [EvidenceId, ...EvidenceId[]];
}>;

export type ComparisonRow = Readonly<{
  id: string;
  capability: string;
  peasantLabs: ComparisonCell;
  entire: ComparisonCell;
}>;

/** one flagged string in the redaction demo, before and after the rewrite. */
export type RedactionMatch = Readonly<{
  id: string;
  /* one of the engine's closed set; fairtrade renders its label and fails closed on anything else */
  category: RedactionCategory;
  confidence: number;
  secret: string;
  after: string;
  /** true when the reader opted out and the original goes with the copy. */
  kept?: boolean;
}>;

/**
 * The redaction review, shown with demonstration matches. Every value here is
 * invented for the page — no real key, address, or token appears — and the
 * section says so above the panel, the same way the transcript demo does. The
 * kept match is deliberate: the honest version of this screen shows that opting
 * out is possible and says plainly what it costs.
 */
export const REDACTION = {
  title: "what stays private when you share",
  intro:
    "Before a copy leaves your machine, peasant scans it for secrets, personal details, and internal links, then shows you every match it found. You decide what stays hidden, and what it does not catch stays your call rather than a silent pass.",
  note: "Sample data, not a real scan.",
  label: "redaction review on a sample session",
  /*
   * Standard is the only level the product ships — minimal and maximum are being
   * removed — so the panel states the level in force rather than offering a
   * choice between three. fairtrade's segmented control still renders all three
   * options; `app/globals.css` hides the two that are not selected.
   */
  level: "standard",
  scanned: 12,
  total: 12,
  matches: [
    {
      id: "api-key",
      category: "secrets",
      confidence: 0.98,
      secret: 'const BILLING_KEY = "sk_demo_000000000000000000example"',
      after: 'const BILLING_KEY = "sk_demo_••••••••••••••••••••••"',
    },
    {
      id: "email",
      category: "pii",
      confidence: 0.91,
      secret: "// reported by alex.rivera@example.com on the 0.4 rollout",
      after: "// reported by ‹redacted-email› on the 0.4 rollout",
      kept: true,
    },
    {
      id: "bearer-token",
      category: "secrets",
      confidence: 0.87,
      secret: 'Authorization: "Bearer demo.example.token.value"',
      after: 'Authorization: "Bearer ‹redacted-token›"',
    },
  ] as Three<RedactionMatch>,
} as const;

/**
 * The schema explorer: one invented mock session, shown as the native metadata
 * file each harness writes beside the single unified wire session peasant lowers
 * it into. Every field group is linked to the region of the document it
 * explains, and every sample here is invented.
 */
export const METADATA_EXPLORER = {
  title: "many harnesses, one unified schema",
  intro:
    "Claude Code, Codex, Cursor, Strike, OpenCode, and Pi each record their own kinds in their own file. Pick a harness, then read its native file line by line beside the unified session peasant lowers it into; each field group is linked to the region of the document it explains.",
  note: "Sample data, not a real record.",
  label: "schema explorer on a sample session",
} as const;

export const COMPARISON_MARKS = {
  yes: { glyph: "✓", label: "yes" },
  partial: { glyph: "~", label: "partial" },
  "not-documented": { glyph: "–", label: "not documented" },
} as const satisfies Record<ComparisonStatus, { glyph: string; label: string }>;

export const COMPARISON = {
  title: "how it compares to similar tools",
  intro:
    "Here is what peasant does next to the closest public tools in this space, checked against their public docs and our own source.",
  bundleDefinition:
    "Peasant here means both tools, peasant on your computer and peasant online, and the schema they share. The other column covers similar tools and the documentation they publish.",
  meaningNote:
    "A tilde (~) means partly: the tool does some of this, or does it another way. For the other tools we go by their public docs only, so they may do more than this shows.",
  /*
   * `qualification` and `evidence` below are no longer rendered — the page shows
   * marks only. They stay as the internal record of what each mark was checked
   * against, and the fixture still resolves every evidence id, so a claim cannot
   * drift away from its source unnoticed.
   */
  rows: [
    {
      id: "keep-it-local",
      capability: "keep everything on your own machine",
      peasantLabs: {
        status: "yes",
        qualification:
          "Sessions are stored in a local database, and nothing leaves it unless the developer publishes or turns automatic publishing on.",
        evidence: ["peasant-readme", "peasant-network"],
      },
      entire: {
        status: "yes",
        qualification: "Entire documents local checkpoints with pushing turned off.",
        evidence: ["entire-checkpoint-storage", "entire-keep-local"],
      },
    },
    {
      id: "read-past-sessions",
      capability: "read the sessions your agents already saved",
      peasantLabs: {
        status: "yes",
        qualification:
          "Reads Claude Code, OpenCode, Codex, Cursor, Strike, Pi, and Antigravity CLI sessions into one record.",
        evidence: ["peasant-adapters", "peasant-readme"],
      },
      entire: {
        status: "yes",
        qualification:
          "Entire documents eight built-in integrations and an experimental import of the past month of sessions from six agents.",
        evidence: ["entire-import-history", "entire-agents"],
      },
    },
    {
      id: "search-past-work",
      capability: "search your past work",
      peasantLabs: {
        status: "partial",
        qualification: "Keyword search over saved messages, not meaning-based search.",
        evidence: ["peasant-search"],
      },
      entire: {
        status: "yes",
        qualification: "Entire documents combined meaning-based and keyword search.",
        evidence: ["entire-search"],
      },
    },
    {
      id: "publish-selected",
      capability: "publish only the sessions you pick",
      peasantLabs: {
        status: "yes",
        qualification: "The developer chooses the sessions and collectives to publish; originals stay local.",
        evidence: ["peasant-readme", "village-readme"],
      },
      entire: {
        status: "yes",
        qualification:
          "Entire's published API description lets a person make one session public by link and take it back. In a private repository, public sharing has to be turned on first.",
        evidence: ["entire-session-sharing", "entire-stream"],
      },
    },
    {
      id: "reuse-license",
      capability: "set a reuse license on what you share",
      peasantLabs: {
        status: "yes",
        qualification:
          "An optional Creative Commons choice travels with each published copy.",
        evidence: ["village-governance", "peasant-pull"],
      },
      entire: {
        status: "partial",
        qualification:
          "Entire's terms put what you add to a licensed repository under that repository's license. We found no license choice for a single session.",
        evidence: ["entire-terms", "entire-declared-corpus-2026-12-25"],
      },
    },
    {
      id: "shared-groups",
      capability: "share into a group other people can join",
      peasantLabs: {
        status: "yes",
        qualification:
          "Peasant online collectives can be open, limited to verified people, or curated by their owners.",
        evidence: ["village-collectives"],
      },
      entire: {
        status: "partial",
        qualification:
          "Entire documents organizations and teams that share access to repositories and their sessions. Members are invited or join through company sign-in; we found no group that people join on their own.",
        evidence: ["entire-members", "entire-teams"],
      },
    },
    /*
     * No availability row: the table compares what the products do, and a
     * release-date gap stops being a capability difference the moment peasant
     * ships. The advertised state still lives on each product card.
     */
  ] as Six<ComparisonRow>,
} as const;

export const SITEMAP_URLS = [
  SITE_URL,
  `${SITE_URL}/projects`,
  `${SITE_URL}/projects/peasant`,
  `${SITE_URL}/projects/village`,
] as const;

export function metadataForRoute(route: RouteMetadata): Metadata {
  const absoluteUrl = new URL(route.canonical, SITE_URL).toString();

  return {
    title: route.title,
    description: route.description,
    alternates: { canonical: route.canonical },
    openGraph: {
      title: route.title,
      description: route.description,
      type: "website",
      url: absoluteUrl,
      siteName: SITE_NAME,
      locale: "en_US",
    },
    twitter: {
      card: "summary_large_image",
      title: route.title,
      description: route.description,
    },
  };
}
