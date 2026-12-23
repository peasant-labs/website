import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { parse } from "yaml";

export type Link = { label: string; href: string };

export type LandingFixture = {
  version: 1;
  header: { nav: Link[]; login: Link; menu: Link[] };
  footer: {
    cta: { line: string; landingLine: string; primary: Link & { landingHref: string }; secondary: Link };
    nav: Link[];
  };
  hero: {
    title: string;
    lede: string;
    pillars: string[];
    tagRows: Array<{ width: number; rows: number[] }>;
    film: {
      label: string[];
      budgets: Array<{ file: string; max: number }>;
      layouts: Array<{ name: string; width: number; colorScheme: "light" | "dark"; file: string; beside: boolean; missionBeside: boolean; missionArtMax: number }>;
    };
    titleLines: string[];
    primary: { label: string; target: string };
    secondary: { label: string; target: string };
  };
  agents: { label: string; names: string[] };
  sections: Array<{ id: string; heading: string }>;
  removed: string[];
  useCases: {
    shape: Array<{ width: number; card: [number, number]; headline: number }>;
    detailLines: number;
    more: { tag: string; text: string; detail: string; picture: string; cta: Link };
    slides: Array<{
      id: string;
      label: string;
      capabilities: string[];
      details: string[];
      pictures: string[];
    }>;
  };
  how: {
    steps: Array<{ title: string; body: string }>;
    publishLabel: string;
    readable: { wide: number; phone: number };
    finals: Array<{ scene: string; texts: string[] }>;
  };
  install: {
    platforms: Array<{ label: string; command: string; note: string }>;
    prompt: string;
    actions: string[];
    agents: string[];
    guide: Link;
    phoneWidths: number[];
    copyTarget: number;
  };
  session: {
    windows: {
      order: string[];
      widths: number[];
      layeredWidths: number[];
      stackedWidths: number[];
      frontMinRatio: number;
      frontMaxRatio: number;
      minLayeredWidth: number;
      controls: { bodyFont: string; cases: Array<{ name: string; width: number; filtersAvailable: boolean; filtersMode: "drawer" | "rail" }>; minProseWidth: number };
      overlap: { minRatio: number; maxRatio: number };
      depth: { minTopGap: number; minHeightGap: number; minRaise: number; maxRaise: number; settle: number; maxReducedDuration: number };
      activationModes: Array<"hover" | "click" | "focus">;
      motion: Array<"no-preference" | "reduce">;
      themes: Array<"light" | "dark">;
      terminalButton: string;
      terminalKeys: string[];
      switches: Array<{ id: string; selector: string; exposed: [number, number]; focus: string; overlaps: string }>;
    };
    terminalBodyMin: number;
    terminalTextMin: number;
    sharedBodyMin: number;
    label: string;
    title: string;
    sessionId: string;
    author: string;
    endedAgo: string;
    terminal: string;
    firstAsk: string;
    figures: { model: string; inputSubmissionCount: number; totalTokens: number };
    phone: {
      widths: number[];
      headingLevel: number;
      prompt: string;
      tool: string;
      key: string;
      marker: string;
      commit: string;
      stat: string;
    };
    tabs: string[];
    markers: string[];
  };
  card: { figures: { prompts: number; tokens: number } };
  graphs: Array<{ name: string; path: string; selector: string; width: number; theme: "light" | "dark" }>;
  thread: {
    label: string;
    posts: Array<{ name: string; handle: string; time: string; text: string }>;
    actions: string[];
    face: string;
    chart: Array<{ label: string; value: number }>;
    from: string;
    phone: { postText: number; cardPrompt: number; promptWord: string };
  };
  vision: { line: string; story: string[]; cta: Link; artMax: number };
  docsNav: Link[];
  posts: Array<{ slug: string; title: string; author: string; origin?: string }>;
};

/** testdata/landing/landing.yaml, the landing's independent oracle */
export function loadLandingFixture(): LandingFixture {
  const root = parse(readFileSync(resolve("testdata/landing/landing.yaml"), "utf8")) as LandingFixture;
  if (root?.version !== 1) {
    throw new Error("testdata/landing/landing.yaml: expected version 1; update the loader with the fixture.");
  }
  const requiredGraphs = ["landing-light", "landing-dark", "projects-light", "projects-dark"];
  if (JSON.stringify(root.graphs?.map((graph) => graph.name)) !== JSON.stringify(requiredGraphs)) {
    throw new Error("The graph fixture must retain both real viewer hosts in both themes.");
  }
  const requiredHeroLayouts = ["phone-light", "phone-dark", "tablet-light", "tablet-dark", "laptop-dark", "desktop-light", "desktop-dark"];
  if (JSON.stringify(root.hero.film.layouts.map((layout) => layout.name)) !== JSON.stringify(requiredHeroLayouts)) {
    throw new Error("The hero fixture must retain both themes on phone, tablet and desktop, and the narrowest screen with the film beside the words.");
  }
  if (JSON.stringify(root.hero.film.budgets.map((row) => row.file).sort()) !== JSON.stringify(["hero-film-small.mp4", "hero-film-still.webp", "hero-film.mp4"])) {
    throw new Error("The hero fixture must hold a budget for the still and for both films.");
  }
  const requiredDemoWindows = ["term", "front", "x"];
  if (JSON.stringify(root.session.windows.order) !== JSON.stringify(requiredDemoWindows)
    || JSON.stringify(root.session.windows.switches.map((window) => window.id).sort()) !== JSON.stringify([...requiredDemoWindows].sort())) {
    throw new Error("The demo fixture must retain the terminal, transcript and shared thread, including switching to each.");
  }
  if (JSON.stringify([...root.session.windows.activationModes].sort()) !== JSON.stringify(["click", "focus", "hover"])
    || JSON.stringify([...root.session.windows.motion].sort()) !== JSON.stringify(["no-preference", "reduce"])
    || JSON.stringify([...root.session.windows.themes].sort()) !== JSON.stringify(["dark", "light"])) {
    throw new Error("The demo fixture must retain pointer/focus activation, both motion preferences and both themes.");
  }
  const requiredReaderControls = ["layered reader", "stacked desktop", "compact laptop", "stacked tablet"];
  if (JSON.stringify(root.session.windows.controls.cases.map((row) => row.name)) !== JSON.stringify(requiredReaderControls)) {
    throw new Error("The reader fixture must retain layered, stacked desktop, compact laptop and tablet controls.");
  }
  const pictures = new Set<string>();
  for (const slide of root.useCases.slides) {
    if (slide.capabilities.length < 1) {
      throw new Error(`useCases.slides.${slide.id}: an audience carries at least one capability.`);
    }
    if (slide.details?.length !== slide.capabilities.length) {
      throw new Error(`useCases.slides.${slide.id}: each capability carries its own words.`);
    }
    if (slide.pictures?.length !== slide.capabilities.length) {
      throw new Error(`useCases.slides.${slide.id}: each capability names its own picture.`);
    }
    for (const picture of slide.pictures) {
      if (pictures.has(picture)) throw new Error(`useCases.slides.${slide.id}: ${picture} is used twice.`);
      pictures.add(picture);
    }
  }
  return root;
}



/** a phone, touch and all */
export const PHONE = { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true } as const;
