import type { Metadata } from "next";

export const SITE_URL = "https://peasantlabs.org" as const;
export const SITE_NAME = "peasant" as const;

export type InternalHref = `/${string}`;

export type RouteMetadata = Readonly<{
  title: string;
  description: string;
  canonical: InternalHref;
}>;

/** the product's own pages, which lead the sitemap */
export const SITEMAP_URLS = [SITE_URL] as const;

export function metadataForRoute(route: RouteMetadata): Metadata {
  const absoluteUrl = new URL(route.canonical, SITE_URL).toString();

  return {
    title: route.title,
    description: route.description,
    alternates: { canonical: route.canonical },
    openGraph: {
      title: route.title,
      description: route.description,
      type: "website",
      url: absoluteUrl,
      siteName: SITE_NAME,
      locale: "en_US",
    },
    twitter: {
      card: "summary_large_image",
      title: route.title,
      description: route.description,
    },
  };
}
