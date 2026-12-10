import "./globals.css";
import Script from "next/script";
import { googleConsentBootstrap } from "../lib/google-consent.js";
import { siteConfig } from "../lib/site-config";
import Header from "../components/Header";
import Footer from "../components/Footer";
import StructuredData from "../components/StructuredData";
import GoogleAnalytics from "../components/analytics/GoogleAnalytics";
import { createPageMetadata } from "../lib/seo.js";
import { getAllContent, getContentRoute, getPublicDestinations, isPublishedMonetizedContent } from "../lib/content.js";
import { getPrimaryNavigation } from "../data/navigation.js";
import {
  organizationStructuredData,
  websiteStructuredData,
} from "../lib/structured-data.js";

export const metadata = {
  metadataBase: new URL(siteConfig.siteUrl),
  ...createPageMetadata({
    title: siteConfig.name,
    description: siteConfig.description,
    pathname: "/",
  }),
  alternates: undefined,
  title: {
    default: siteConfig.name,
    template: `%s | ${siteConfig.name}`,
  },
  verification: siteConfig.googleSiteVerification
    ? { google: siteConfig.googleSiteVerification }
    : undefined,
};

export default async function RootLayout({ children }) {
  const [entries, { countries }] = await Promise.all([getAllContent(), getPublicDestinations()]);
  const navigation = getPrimaryNavigation({
    hasDestinations: countries.length > 0,
    hasBookingGuides: entries.some((entry) => entry.contentType === "article" && isPublishedMonetizedContent(entry)),
  });
  const catalog = Object.fromEntries(entries
    .filter((entry) => !entry.draft && !entry.noindex)
    .map((entry) => [getContentRoute(entry), {
      content_type: entry.contentType === "article" ? "article" : "destination",
      content_id: entry.slug,
      content_title: entry.title,
      destination: entry.citySlug || entry.countrySlug || entry.slug,
      country: entry.country,
    }]));
  catalog["/"] = { content_type: "homepage", content_id: "home", content_title: siteConfig.name };
  return (
    <html lang="en">
      <head>
        <Script id="google-consent-defaults" strategy="beforeInteractive">
          {googleConsentBootstrap}
        </Script>
        <Script
          id="travelpayouts-drive"
          src="https://emrld.ltd/NTU5ODY5.js?t=559869"
          strategy="beforeInteractive"
          nowprocket=""
          data-noptimize="1"
          data-cfasync="false"
          data-wpfc-render="false"
          seraph-accel-crit="1"
          data-no-defer="1"
          data-cmp-ab="2"
        />
      </head>
      <body>
        <StructuredData
          data={[websiteStructuredData(), organizationStructuredData()]}
        />
        <a className="skip-link" href="#main-content">Skip to content</a>
        <Header navigation={navigation} />
        {children}
        <Footer navigation={navigation} />
        <GoogleAnalytics
          catalog={catalog}
          deployment={process.env.NODE_ENV === "production" ? process.env.VERCEL_ENV || "unknown" : "development"}
        />
      </body>
    </html>
  );
}
