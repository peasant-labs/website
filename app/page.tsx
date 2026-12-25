import { Art } from "@/components/art";
import { AgentMarquee } from "@/components/landing/agent-marquee";
import { GetStarted } from "@/components/landing/get-started";
import { HeroFilm } from "@/components/landing/hero-film";
import { HowItWorks } from "@/components/landing/how-it-works";
import { SessionMessages } from "@/components/landing/session-messages";
import { WheatField } from "@/components/landing/wheat-field";
import { SessionPhone } from "@/components/landing/session-phone";
import { SessionViewer } from "@/components/landing/session-viewer";
import { UseCases } from "@/components/landing/use-cases";
import { SafariWindow } from "@/components/mac";
import { SiteShell } from "@/components/site-shell";
import { HERO, HOW, INSTALL, SESSION, VISION } from "@/lib/landing";
import { SAMPLE_SESSION } from "@/lib/sample-session";
import { site } from "@/lib/site";
import "./landing.css";
import type { Metadata } from "next";
import Link from "next/link";
import type { CSSProperties } from "react";

/* the place of a revealed element among its siblings: each starts a beat after the last */
function fade(order: number) {
  return { "--fade-i": order } as CSSProperties;
}

export const metadata: Metadata = {
  title: { absolute: site.title },
  description: site.description,
  alternates: { canonical: "/" },
};

/**
 * The landing page, in reading order: what this is, who it is for, how it
 * works, how to start, what a published session looks like, and why.
 */
export default function Home() {
  return (
    <SiteShell landing>
      <main id="content" className="lp" tabIndex={-1}>
        <section className="lp-sec lp-hero" aria-labelledby="hero-title">
          <div className="site-wrap">
            <div className="lp-hero-words">
              <h1 id="hero-title" data-fade>
                {HERO.titlePhrases.map((phrase, index) => (
                  <span key={phrase} className="lp-hero-phrase">
                    {index > 0 ? " " : ""}{phrase}
                  </span>
                ))}
              </h1>
              <p className="lp-lede" data-fade style={fade(1)}>
                {HERO.lede}
              </p>
              <div className="lp-ctas" data-fade style={fade(2)}>
                <a className="btn btn-primary site-btn site-btn-xl" href={HERO.primary.href}>
                  {HERO.primary.label}
                </a>
                <a className="lp-hero-more" href={HERO.secondary.href}>
                  {HERO.secondary.label}
                </a>
              </div>
            </div>
          </div>
          {/* the film stands before the field: the wheat is the ground far behind it, from edge to edge */}
          <div className="lp-hero-stage">
            <WheatField className="lp-field" ripe={[0.9]} />
            <div className="site-wrap">
              <HeroFilm />
            </div>
          </div>
        </section>

        <AgentMarquee />

        <section id="install" className="lp-sec" aria-labelledby="install-title">
          <div className="site-wrap">
            <div className="lp-head">
              <h2 id="install-title" className="lp-title" data-fade>
                {INSTALL.title}
              </h2>
            </div>
            <GetStarted />
          </div>
        </section>

        <section id="uses" className="lp-sec" aria-labelledby="uses-title">
          <UseCases />
        </section>

        <section id="how" className="lp-sec lp-how" aria-labelledby="how-title">
          <HowItWorks title={HOW.title} />
        </section>

        <section id="session" className="lp-sec" aria-labelledby="session-title">
          <div className="site-wrap lp-session">
            <div className="lp-head">
              <h2 id="session-title" className="lp-title" data-fade>
                {SESSION.title}
              </h2>
            </div>
            {/* one demo and what people write about it: from a tablet's width the transcript browser in its window, on
                a phone a short slice of the same session */}
            <div className="lp-session-body">
              <div className="lp-session-stage">
                <div className="lp-session-wide">
                  <SafariWindow secure className="lp-session-win">
                    <SessionViewer
                      label={SESSION.label}
                      session={SAMPLE_SESSION}
                      title={SESSION.sessionTitle}
                    />
                  </SafariWindow>
                </div>
                <SessionPhone
                  label={SESSION.label}
                  session={SAMPLE_SESSION}
                  prompt={SESSION.phone.prompt}
                  turn={SESSION.phone.turn}
                  tool={SESSION.phone.tool}
                />
                <SessionMessages />
              </div>
            </div>
          </div>
        </section>

        <section className="lp-sec lp-vision" aria-labelledby="vision-line">
          <div className="site-wrap">
            <div className="lp-vision-inner">
              <p id="vision-line" className="lp-vision-line" data-fade>
                {VISION.line}
              </p>
              <Art art={VISION.art} className="lp-vision-art" />
            </div>
            {/* then and now: the shared land behind its fence, and the same land open */}
            <div className="lp-vision-story-row">
              {VISION.story.map((paragraph, index) => (
                <div key={paragraph} className="lp-vision-part">
                  <WheatField className="lp-vision-field" ripe={index === 0 ? [] : [0.3, 0.72]} fenced={index === 0} />
                  <p className="lp-vision-story">{paragraph}</p>
                </div>
              ))}
            </div>
            <Link className="btn btn-secondary site-btn site-btn-lg lp-vision-cta" href={VISION.cta.href} data-fade style={fade(1)}>
              {VISION.cta.label}
            </Link>
          </div>
        </section>
      </main>
    </SiteShell>
  );
}
