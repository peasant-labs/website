import { InstallCommand } from "@/components/install-command";
import { SiteShell } from "@/components/site-shell";
import { metadataForRoute } from "@/lib/projects";
import { GITHUB_URL } from "@/lib/site";
import { Archive, GitCommitHorizontal, Layers, ShieldCheck } from "@peasant-labs/fairtrade/icons";
import Link from "next/link";
import "./neurips.css";

export const metadata = metadataForRoute({
  title: "neurips 2026 | peasant",
  description:
    "Naming the model isn't enough: share the AI transcripts behind your research. Peasant makes that practical.",
  canonical: "/neurips",
});

/* what Peasant does, in the poster's words: each point and the icon that marks it */
const POINTS = [
  { icon: Layers, text: "Collects the sessions from your coding agents into one format." },
  { icon: ShieldCheck, text: "Removes secrets and personal data before anything leaves your computer." },
  { icon: GitCommitHorizontal, text: "Links each session to the commit it produced." },
] as const;

/**
 * The page the NeurIPS poster's QR code opens: the paper's claim, what Peasant does about it, and
 * the install command. On a phone the command comes straight after the claim; on a wide screen it
 * sits beside the explanation. The page ends on its own call to action, so the footer adds none.
 */
export default function NeuripsPage() {
  return (
    <SiteShell cta={false}>
      <main id="content" className="pj-main nw-main" tabIndex={-1}>
        <header className="nw-head">
          <h1 id="neurips-heading" tabIndex={-1}>
            Naming the model isn&apos;t enough.
          </h1>
          <p className="pj-lede" data-reading-text>
            Our NeurIPS 2026 paper argues that researchers should share the actual AI transcripts behind their work.
            Peasant makes that practical.
          </p>
        </header>

        <section className="nw-install" aria-labelledby="install-heading">
          <h2 id="install-heading">install it</h2>
          <InstallCommand />
          <p className="nw-links">
            <Link className="site-link" href="/docs">
              read the docs
            </Link>
          </p>
        </section>

        <section className="nw-what" aria-labelledby="what-heading">
          <h2 id="what-heading">what peasant does</h2>
          <p className="nw-what-lede">Peasant runs on your own machine. It:</p>
          <ul className="nw-points">
            {POINTS.map(({ icon: Icon, text }) => (
              <li key={text}>
                <Icon className="nw-point-ic" aria-hidden="true" focusable="false" />
                <span>{text}</span>
              </li>
            ))}
          </ul>
          <p className="nw-village">
            <Archive className="nw-point-ic" aria-hidden="true" focusable="false" />
            <span>
              Peasant online is where you publish those sessions as transcripts, under a license you pick.
            </span>
          </p>
          <p className="nw-links">
            <Link className="site-link" href="/">
              peasantlabs.org
            </Link>
            <a className="site-link" href={GITHUB_URL}>
              github.com/peasant-labs
            </a>
          </p>
        </section>
      </main>
    </SiteShell>
  );
}
