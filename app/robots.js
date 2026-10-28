import { siteConfig } from "../lib/site-config.js";
import { absoluteUrl, isSiteIndexable } from "../lib/seo.js";

export default function robots() {
  if (!isSiteIndexable()) {
    return { rules: [{ userAgent: "*", disallow: "/" }] };
  }
  return {
    rules: [
      { userAgent: "*", allow: "/" },
      { userAgent: "Googlebot", allow: "/" },
    ],
    sitemap: absoluteUrl("/sitemap.xml"),
    host: siteConfig.siteUrl,
  };
}
