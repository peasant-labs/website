import { SiteShell } from "@/components/site-shell";
import { metadataForRoute } from "@/lib/projects";
import { CONTACT_EMAIL } from "@/lib/site";
import "./contact.css";

export const metadata = metadataForRoute({
  title: "contact | peasant",
  description: `write to us at ${CONTACT_EMAIL}.`,
  canonical: "/contact",
});

export default function ContactPage() {
  return (
    <SiteShell>
      <main id="content" className="pj-main" tabIndex={-1}>
        <header className="pj-catalog-hero">
          <div className="pj-hero-copy">
            <h1 id="project-heading" tabIndex={-1}>
              contact
            </h1>
            <p className="pj-lede" data-reading-text>
              Questions, ideas, or a collective for your team? Write to us.
            </p>
            <a className="site-link ct-email" href={`mailto:${CONTACT_EMAIL}`}>
              {CONTACT_EMAIL}
            </a>
          </div>
        </header>
      </main>
    </SiteShell>
  );
}
