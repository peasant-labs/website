import { Art } from "@/components/art";
import { PostRow } from "@/components/blog/post-row";
import { DocJump } from "@/components/docs/doc-parts";
import { OnThisPage } from "@/components/docs/on-this-page";
import { SiteShell } from "@/components/site-shell";
import { POST_BODIES, readingMinutes } from "@/content/blog";
import { formatPostDate, POST_ACTION, postAfter, postBySlug, POSTS, PUBLISHER } from "@/lib/blog";
import { metadataForRoute } from "@/lib/projects";
import { ArrowLeft } from "@peasant-labs/fairtrade/icons";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

/* what an essay calls the list of its parts */
const CONTENTS = "contents";
/* fewer parts than this need no list: the reader sees them all by scrolling */
const CONTENTS_FROM = 3;

export const dynamicParams = false;

export function generateStaticParams() {
  return POSTS.map((post) => ({ slug: post.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const post = postBySlug(slug);
  if (!post) return {};
  const metadata = metadataForRoute({
    title: `${post.title} | peasant`,
    description: post.description,
    canonical: `/blog/${post.slug}`,
  });
  // a guest post's canonical address is where it first appeared, so search engines credit the original
  const alternates = post.origin ? { ...metadata.alternates, canonical: post.origin.href } : metadata.alternates;
  return {
    ...metadata,
    alternates,
    authors: [{ name: post.author }],
    openGraph: { ...metadata.openGraph, type: "article", authors: [post.author], publishedTime: post.published },
  };
}

export default async function BlogPost({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const post = postBySlug(slug);
  const body = post ? POST_BODIES[post.slug] : undefined;
  if (!post || !body) notFound();
  const { Body, toc } = body;
  const next = postAfter(post.slug);
  const contents = toc.length >= CONTENTS_FROM;

  return (
    <SiteShell cta={false}>
      <main id="content" className="dx-page bx-page" tabIndex={-1}>
        <div className="bx-columns">
          <div className="bx-col">
            <header className="bx-head">
              <Link className="bx-back" href="/blog">
                <ArrowLeft aria-hidden="true" focusable="false" />
                blog
              </Link>
              <p className="dx-meta">
                {post.kind} · <time dateTime={post.published}>{formatPostDate(post.published)}</time> ·{" "}
                {readingMinutes(post.slug)} min read
              </p>
              <h1 id="page-heading" className="bx-title dx-authored" tabIndex={-1}>
                {post.title}
              </h1>
              <p className="bx-byline">
                by <span className="bx-author">{post.author}</span>
              </p>
            </header>
            {contents ? <DocJump items={toc} label={CONTENTS} /> : null}
            <Art art={post.art} className="bx-lead" important />
            <article className="dx-prose bx-prose" aria-labelledby="page-heading">
              {post.origin ? (
                <p className="bx-origin">
                  first published on{" "}
                  <a className="dx-link" href={post.origin.href} target="_blank" rel="noopener noreferrer">
                    {post.origin.name}
                  </a>
                  , republished here as a guest post
                </p>
              ) : null}
              <Body />
            </article>
            <footer className="bx-end">
              <p className="bx-credit">
                Written by {post.author} for {post.origin?.name ?? PUBLISHER}.
              </p>
              <div className="bx-action">
                <p>{POST_ACTION.line}</p>
                <Link className="btn btn-primary site-btn" href={POST_ACTION.href}>
                  {POST_ACTION.label}
                </Link>
              </div>
              {next ? <PostRow post={next} next /> : null}
              <Link className="bx-back bx-all" href="/blog">
                <ArrowLeft aria-hidden="true" focusable="false" />
                all posts
              </Link>
            </footer>
          </div>
          {contents ? (
            <aside className="bx-contents">
              <OnThisPage items={toc} label={CONTENTS} />
            </aside>
          ) : null}
        </div>
      </main>
    </SiteShell>
  );
}
