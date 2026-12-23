import { Art } from "@/components/art";
import { formatPostDate, type Post } from "@/lib/blog";
import Link from "next/link";

/** one post as a row: its picture on a panel, then a line about it, its title and, in the list, its summary */
export function PostRow({ post, next = false }: { post: Post; /** at the end of another post */ next?: boolean }) {
  return (
    <Link className="bx-post" href={`/blog/${post.slug}`}>
      <Art art={post.art} className="bx-post-art" />
      <span className="bx-post-text">
        <span className="dx-meta">
          {next ? "next · " : null}
          {post.kind} · <time dateTime={post.published}>{formatPostDate(post.published)}</time>
          {next ? null : (
            <>
              {" "}
              · <span className="bx-author">{post.author}</span>
            </>
          )}
        </span>
        <h2 className="bx-post-title dx-authored">{post.title}</h2>
        {next ? null : <span className="bx-post-summary">{post.summary}</span>}
      </span>
    </Link>
  );
}
