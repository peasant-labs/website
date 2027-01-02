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
    leading: { min: number; max: number };
    ledeWidths: number[];
    layouts: Array<{ name: string; width: number; colorScheme: "light" | "dark"; file: string; titleLines: string[]; missionBeside: boolean; missionArtMax: number }>;
    film: { label: string[]; pause: string; play: string; seconds: number; maxWidth: number; firstScreen: number; around: number; budgets: Array<{ file: string; max: number }>; plain: string[]; themeDrift: number };
    settledBy: number;
    restFrames: number;
    cursor: { x: number; y: number };
    primary: { label: string; target: string };
    secondary: { label: string; target: string };
  };
  agents: { label: string; names: string[]; widths: number[] };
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
    frames: Array<{ width: number; height: number }>;
    /** a side or the bottom of the window is out of a finished frame, or at least this far inside it, in px */
    edgeRoom: { wide: number; phone: number };
    finals: Array<{ scene: string; texts: string[] }>;
  };
  install: {
    tabs: string;
    steps: string[];
    agent: {
      label: string;
      install: { message: string; copy: string };
      open: { message: string; copy: string; note: string };
    };
    platforms: Array<{ label: string; command: string; shell: boolean }>;
    terminal: { command: string; note: string };
    guide: Link;
    phoneWidths: number[];
    oneLine: { pages: string[]; widths: number[] };
    copyTarget: number;
    offCentre: number;
  };
  session: {
    stage: {
      themes: Array<"light" | "dark">;
      layouts: Array<{ name: string; width: number; inRow: number }>;
      controls: { bodyFont: string; minProseWidth: number; cases: Array<{ name: string; width: number }> };
      messagesClear: number;
    };
    label: string;
    title: string;
    sessionId: string;
    author: string;
    endedAgo: string;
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
  graphs: Array<{ name: string; path: string; selector: string; width: number; theme: "light" | "dark" }>;
  messages: {
    label: string;
    items: Array<{ kind: "post" | "chat"; name: string; handle: string; text: string; link: string }>;
    face: string;
    minText: number;
  };
  vision: { line: string; story: string[]; cta: Link; minLead: number; storyMax: number };
  docsNav: Link[];
  posts: Array<{ slug: string; title: string; author: string; origin?: string }>;
};

/** testdata/landing/landing.yaml, the landing's independent oracle */
export function loadLandingFixture(): LandingFixture {
  const root = parse(readFileSync(resolve("testdata/landing/landing.yaml"), "utf8")) as LandingFixture;
  if (root?.version !== 1) {
    throw new Error("testdata/landing/landing.yaml: expected version 1; update the loader with the fixture.");
  }
  const requiredGraphs = ["landing-light", "landing-dark"];
  if (JSON.stringify(root.graphs?.map((graph) => graph.name)) !== JSON.stringify(requiredGraphs)) {
    throw new Error("The graph fixture must retain the real viewer in both themes.");
  }
  const requiredHeroLayouts = ["phone-light", "phone-dark", "tablet-light", "tablet-dark", "laptop-dark", "desktop-light", "desktop-dark"];
  if (JSON.stringify(root.hero.layouts.map((layout) => layout.name)) !== JSON.stringify(requiredHeroLayouts)) {
    throw new Error("The hero fixture must retain both themes on phone, tablet and desktop, and a laptop between them.");
  }
  if (JSON.stringify(root.hero.film.budgets.map((row) => row.file).sort()) !== JSON.stringify(["dark", "light"].flatMap((tone) => ["-small.mp4", "-still.webp", ".mp4"].map((end) => `hero-film-${tone}${end}`)))) {
    throw new Error("The hero fixture must hold a budget for the still and for both films, in both themes.");
  }
  const requiredStages = ["wide", "desktop", "laptop", "compact laptop", "tablet", "phone", "small phone"];
  if (JSON.stringify(root.session.stage.layouts.map((layout) => layout.name)) !== JSON.stringify(requiredStages)
    || JSON.stringify([...root.session.stage.themes].sort()) !== JSON.stringify(["dark", "light"])) {
    throw new Error("The demo fixture must retain every screen from a wide desktop to a small phone, and both themes.");
  }
  const requiredReaders = ["wide reader", "laptop reader", "compact laptop", "tablet"];
  if (JSON.stringify(root.session.stage.controls.cases.map((row) => row.name)) !== JSON.stringify(requiredReaders)) {
    throw new Error("The reader fixture must retain the wide, laptop, compact laptop and tablet controls.");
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
