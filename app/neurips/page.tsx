import { WaitlistForm } from "@/components/neurips/waitlist-form";
import { SiteShell } from "@/components/site-shell";
import { metadataForRoute } from "@/lib/projects";
import { GITHUB_URL } from "@/lib/site";
import { Archive, GitCommitHorizontal, Layers, ShieldCheck } from "@peasant-labs/fairtrade/icons";
import Link from "next/link";
import "./neurips.css";

export const metadata = metadataForRoute({
  title: "neurips 2026 | peasant",
  description:
    "Naming the model isn't enough: share the AI transcripts behind your research. Join the Peasant waitlist and see it live at NeurIPS 2026.",
  canonical: "/neurips",
});

/* what Peasant does, in the poster's words: each point and the icon that marks it */
const POINTS = [
  { icon: Layers, text: "Collects the sessions from your coding agents into one format." },
  { icon: ShieldCheck, text: "Removes secrets and personal data before anything leaves your computer." },
  { icon: GitCommitHorizontal, text: "Links each session to the commit it produced." },
] as const;

/* where the success state sends someone who wants more while they wait */
function MeanwhileLinks() {
  return (
    <p className="nw-meanwhile">
      Meanwhile,{" "}
      <Link className="site-link" href="/docs">
        read the docs
      </Link>{" "}
      or{" "}
      <a className="site-link" href={GITHUB_URL}>
        follow us on github
      </a>
      .
    </p>
  );
}

/**
 * The page the NeurIPS poster's QR code opens: the paper's claim, what Peasant does about it, and
 * the waitlist form. On a phone the form comes straight after the claim; on a wide screen it sits
 * beside the explanation.
 */
export default function NeuripsPage() {
  return (
    <SiteShell>
      <main id="content" className="pj-main nw-main" tabIndex={-1}>
        <header className="nw-head">
          <h1 id="neurips-heading" tabIndex={-1}>
            Naming the model isn&apos;t enough.
          </h1>
          <p className="pj-lede" data-reading-text>
            Our NeurIPS 2026 paper argues that researchers should share the actual AI transcripts behind their work.
            Peasant makes that practical, and you can see it live at NeurIPS 2026.
          </p>
        </header>

        <section className="nw-join" aria-labelledby="waitlist-heading">
          <h2 id="waitlist-heading">join the waitlist</h2>
          <WaitlistForm after={<MeanwhileLinks />} />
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
              Village is the encrypted archive where you publish those sessions as transcripts, under a license.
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
