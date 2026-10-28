import { siteConfig } from "./site-config.js";

export function absoluteUrl(pathname = "/") {
  return new URL(pathname, `${siteConfig.siteUrl}/`).toString();
}

export function isSiteIndexable(environment = process.env) {
  return environment.SITE_NOINDEX !== "true" &&
    environment.NODE_ENV !== "development" &&
    (!environment.VERCEL_ENV || environment.VERCEL_ENV === "production");
}

export function isIndexable({ draft = false, noindex = false } = {}) {
  return isSiteIndexable() && !draft && !noindex;
}

export function getCanonicalUrl(pathname, options = {}) {
  return isIndexable(options) ? absoluteUrl(pathname) : undefined;
}

export function getRobotsMetadata(options = {}) {
  const indexable = isIndexable(options);
  return {
    index: indexable,
    follow: !options.draft,
    googleBot: {
      index: indexable,
      follow: !options.draft,
    },
  };
}

export function createPageMetadata({
  title,
  description,
  pathname = "/",
  image,
  imageAlt,
  type = "website",
  draft = false,
  noindex = false,
}) {
  const options = { draft, noindex };
  const canonical = getCanonicalUrl(pathname, options);
  const pageUrl = absoluteUrl(pathname);
  const imageUrl = image ? absoluteUrl(image) : undefined;
  const brandedTitle = title === siteConfig.name ? title : `${title} | ${siteConfig.name}`;

  return {
    title: pathname === "/" ? { absolute: brandedTitle } : title,
    description,
    alternates: canonical ? { canonical } : undefined,
    robots: getRobotsMetadata(options),
    openGraph: {
      type,
      siteName: siteConfig.name,
      title: brandedTitle,
      description,
      url: pageUrl,
      locale: "en_US",
      images: imageUrl
        ? [{ url: imageUrl, alt: imageAlt || title }]
        : undefined,
    },
    twitter: {
      card: imageUrl ? "summary_large_image" : "summary",
      title: brandedTitle,
      description,
      images: imageUrl ? [imageUrl] : undefined,
    },
  };
}
