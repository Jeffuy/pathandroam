import { siteConfig } from "./lib/site-config.js";
import { isSiteIndexable } from "./lib/seo.js";

const nextConfig = {
  trailingSlash: false,
  skipTrailingSlashRedirect: true,
  images: {
    unoptimized: true,
  },
  async redirects() {
    const apexHost = new URL(siteConfig.siteUrl).hostname.replace(/^www\./, "");
    return [
      {
        source: "/:path+/",
        has: [{ type: "host", value: apexHost }],
        destination: `${siteConfig.siteUrl}/:path+`,
        permanent: true,
      },
      {
        source: "/:path*",
        has: [{ type: "host", value: apexHost }],
        destination: `${siteConfig.siteUrl}/:path*`,
        permanent: true,
      },
      { source: "/:path+/", destination: "/:path+", permanent: true },
    ];
  },
  async headers() {
    return [
      ...(!isSiteIndexable() ? [{
        source: "/:path*",
        headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }],
      }] : []),
      {
        source: "/images/:path*",
        headers: [{ key: "Cache-Control", value: "public, max-age=86400, s-maxage=86400" }],
      },
    ];
  },
};

export default nextConfig;
