# Path & Roam

Independent travel guides at https://www.pathandroam.com, built with Next.js App Router and local Markdown.

Copy `.env.example` to `.env.local` for local configuration.

```bash
npm ci
npm run dev
npm run check
npm run build
npm start
```

Published production pages are indexable by default. Canonical, social, structured-data and
sitemap URLs use `https://www.pathandroam.com`, centralized in `lib/site-config.js`.
Publishing requires `draft: false`; `noindex: true` excludes a published page from
indexing and the sitemap. Drafts and unknown editorial routes return 404.
Markdown changes go live with a deployment; there is no scheduled revalidation.

Keep Vercel Deployment Protection set to **All Deployments except Custom Domains**
(the existing project setting). This protects temporary deployment domains while
allowing the public production domain to be indexed. Protect any additional
staging custom domain separately. Vercel previews/development and local development
also receive noindex metadata, an empty sitemap, disallowing robots and an
`X-Robots-Tag` header. For staging outside those environments, set
`SITE_NOINDEX=true` **at build time**. Leave it unset in production.

Use `docs/editorial-style.md` for the site's personal writing voice, source dates
and safeguards for confirmed firsthand notes. The SEO review and verification
results are recorded in `docs/seo-review-2026-10-28.md`.

Travelpayouts Drive loads once from the root layout with `next/script`
`beforeInteractive`, after Google's consent defaults. Its account URL and
attributes are retained. The old cookie banner and preference storage are removed;
Analytics cookies are enabled by default on production at the owner's request,
while Google's advertising consent remains denied. Configured booking widgets
load without the removed preference controls. See `docs/analytics.md` for details.
The analytics catalog contains only six attribution fields per published route;
article bodies, SEO metadata and affiliate URLs stay on the server.

Footer, recent-guide and related-guide links skip speculative prefetching; primary
navigation, featured and booking-guide links retain it. Image optimization stays
disabled. Source images use a one-day cache without immutable caching.

After `npm run check` and `npm run build`, run the production HTTP regression
checks against `npm start` with `node scripts/production-audit.mjs`.
Real commission attribution and GA4 ingestion require provider-side verification;
local tests do not prove sales or quantify Vercel savings.
