export const siteConfig = Object.freeze({
  name: "Path & Roam",
  tagline: "See more. Plan smarter.",
  description: "Independent travel guides for airport transfers, public transport, day trips and places to stay, with a focus on travelling without a car.",
  siteUrl: "https://www.pathandroam.com",
  gaId: process.env.NEXT_PUBLIC_GA_ID || "G-1R8H9BMBVT",
  googleSiteVerification:
    process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION || "",
  contactEmail: process.env.NEXT_PUBLIC_CONTACT_EMAIL || "",
});
