import { WheatField } from "@/components/landing/wheat-field";
import { Mark } from "@/components/mark";
import { CLOSE } from "@/lib/landing";
import { FOOTER_CTA, FOOTER_NAV } from "@/lib/site";
import Link from "next/link";

/**
 * The footer: first the call to action every page ends with, then the mark and
 * every destination that is not in the header.
 *
 * The landing closes on one large invitation and its two actions, over the
 * field its hero opened with.
 * Other pages keep the compact footer row, and a page that ends on its own
 * call to action keeps only the links.
 */
export function SiteFooter({ landing = false, cta = true }: { landing?: boolean; cta?: boolean }) {
  const size = landing ? "site-btn-xl" : "site-btn-lg";
  const words = (
    <>
      {landing ? (
        <h2 className="site-foot-line">
          <span>{CLOSE.lines[0]}</span> <span>{CLOSE.lines[1]}</span>
        </h2>
      ) : <p className="site-foot-line">{FOOTER_CTA.line}</p>}
      <div className="site-foot-actions">
        <a
          className={`btn btn-primary site-btn ${size}`}
          href={landing ? FOOTER_CTA.primary.landingHref : FOOTER_CTA.primary.href}
        >
          {FOOTER_CTA.primary.label}
        </a>
        <Link className={`btn btn-secondary site-btn ${size}`} href={FOOTER_CTA.secondary.href}>
          {FOOTER_CTA.secondary.label}
        </Link>
      </div>
    </>
  );
  return (
    <footer className={cta ? "site-foot" : "site-foot site-foot-quiet"}>
      {cta ? (
        <div className={`site-foot-cta-row${landing ? " site-foot-close" : ""}`} data-footer-cta>
          <div className="site-wrap site-foot-cta">
            {words}
          </div>
          {landing ? <WheatField className="site-foot-field" ripe={[0.12]} /> : null}
        </div>
      ) : null}
      <div className="site-wrap site-foot-inner">
        <Link className="site-brand site-foot-brand" href="/">
          <Mark className="site-brand-mark" />
          peasant
        </Link>
        <nav className="site-foot-nav" aria-label="footer">
          {FOOTER_NAV.map((item) =>
            item.href.startsWith("/") ? (
              <Link key={item.id} href={item.href}>
                {item.label}
              </Link>
            ) : (
              <a key={item.id} href={item.href}>
                {item.label}
              </a>
            ),
          )}
        </nav>
      </div>
    </footer>
  );
}
