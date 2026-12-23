import { DocsSearchProvider } from "@/components/docs/docs-search";
import "../docs.css";
import "./blog.css";

/** The blog reads like the docs and wears the site's own header and footer; ⌘K, Ctrl+K and "/" still open search. */
export default function BlogLayout({ children }: { children: React.ReactNode }) {
  return <DocsSearchProvider>{children}</DocsSearchProvider>;
}
