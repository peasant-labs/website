import { DocBlocks } from "@/components/docs/doc-blocks";
import { DocHead, DocJump, DocSteps } from "@/components/docs/doc-parts";
import { OnThisPage } from "@/components/docs/on-this-page";
import { DOCS_NAV } from "@/lib/docs";
import { DOCS_GUIDES } from "@/lib/docs-content";
import type { GuideData } from "@/lib/docs-guides";
import { ArrowLeft, ArrowRight } from "@peasant-labs/fairtrade/icons";
import Link from "next/link";

/* the docs' own pages, in the sidebar's order and by its names */
const PAGES = DOCS_NAV.flatMap((group) => group.items).filter((item) => item.href.startsWith("/docs"));

/**
 * A guide: header with its picture, numbered steps, and the pages before and
 * after it in the sidebar. The "on
 * this page" list sits beside the article on a wide screen and folds under the
 * header on a narrow one. The copy is data in lib/docs-guides.ts, which the
 * docs search reads too.
 */
export function Guide({ guide }: { guide: GuideData }) {
  const card = DOCS_GUIDES.find((item) => item.id === guide.id)!;
  const at = PAGES.findIndex((page) => page.id === guide.id);
  const previous = PAGES[at - 1];
  const next = PAGES[at + 1];
  const toc = guide.steps.map((step) => ({ id: step.id, label: step.toc }));
  const steps = guide.steps.map((step) => ({ id: step.id, title: step.title, body: <DocBlocks blocks={step.body} /> }));

  return (
    <main id="content" className="dx-page" tabIndex={-1}>
      <DocHead crumb={{ label: "docs", href: "/docs", here: "guides" }} title={card.title} lede={guide.lede} art={card.art} columns />
      <DocJump items={toc} />
      <div className="dx-columns">
        <article className="dx-article" aria-labelledby="page-heading">
          <DocSteps steps={steps} />
          <nav className="dx-pager" aria-label="more guides">
            {previous ? (
              <Link className="dx-page-link" href={previous.href}>
                <span className="dx-page-way">
                  <ArrowLeft aria-hidden="true" focusable="false" />
                  previous
                </span>
                <span className="dx-page-name">{previous.label}</span>
              </Link>
            ) : null}
            {next ? (
              <Link className="dx-page-link dx-page-next" href={next.href}>
                <span className="dx-page-way">
                  next
                  <ArrowRight aria-hidden="true" focusable="false" />
                </span>
                <span className="dx-page-name">{next.label}</span>
              </Link>
            ) : null}
          </nav>
        </article>
        <aside className="dx-aside">
          <OnThisPage items={toc} />
        </aside>
      </div>
    </main>
  );
}
