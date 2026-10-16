export const siteConfig = Object.freeze({
  name: "Path & Roam",
  tagline: "See more. Plan smarter.",
  description: "Independent travel guides, practical itineraries and clear planning advice.",
  siteUrl: "https://www.pathandroam.com",
  gaId: process.env.NEXT_PUBLIC_GA_ID || "G-1R8H9BMBVT",
  googleSiteVerification:
    process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION || "",
  contactEmail: process.env.NEXT_PUBLIC_CONTACT_EMAIL || "",
});
