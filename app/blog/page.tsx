import { PostRow } from "@/components/blog/post-row";
import { EmptyState } from "@/components/fairtrade-client";
import { SiteShell } from "@/components/site-shell";
import { POSTS } from "@/lib/blog";
import { metadataForRoute } from "@/lib/projects";
import { FileText } from "@peasant-labs/fairtrade/icons";
import Link from "next/link";

export const metadata = metadataForRoute({
  title: "blog | peasant",
  description: "Essays about data labour.",
  canonical: "/blog",
});

export default function BlogIndex() {
  return (
    <SiteShell>
      <main id="content" className="dx-page bx-page" tabIndex={-1}>
        <div className="bx-col bx-index">
          <h1 id="page-heading" className="bx-title" tabIndex={-1}>
            blog
          </h1>
          {POSTS.length === 0 ? (
            <EmptyState
              as="h2"
              icon={FileText}
              title="nothing published yet"
              message="Posts will appear here as they are written."
              action={
                <Link className="site-link" href="/docs">
                  read the docs
                </Link>
              }
            />
          ) : (
            <ul className="bx-posts">
              {POSTS.map((post) => (
                <li key={post.slug}>
                  <PostRow post={post} />
                </li>
              ))}
            </ul>
          )}
        </div>
      </main>
    </SiteShell>
  );
}
