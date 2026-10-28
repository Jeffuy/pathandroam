# Optimization verification — 2026-10-16

Historical verification: the cookie controls described below were removed on 2026-10-28. See [current Analytics behavior](analytics.md) and the [removal report](cookie-removal-report.md).

- Public published pages default to index/follow. The production origin is fixed
  in `lib/site-config.js`; indexing and canonical URLs need no environment setup.
  Explicit noindex pages remain excluded from the sitemap. Publishing still
  requires `draft: false`.
- All ten editorial routes are generated at build time. Unlisted dynamic params
  return 404. No periodic ISR is configured. Declarative redirects replace the
  request proxy and normalize apex/trailing-slash URLs in one hop.
- React request caching shares content reads and catalog traversal during a
  render. Markdown is rendered only for the requested guide; catalog consumers
  no longer render every article body. The existing client analytics catalog
  already carries only attribution fields, so it is retained.
- Footer, recent-guide, related-guide and consent-policy links skip speculative
  prefetching. Primary navigation and prominent guide links retain prefetching.
- Fifteen source images were compressed, including two PNG-to-WebP conversions:
  **5,934,519 bytes saved**. Three verified unreferenced PNGs were removed:
  **8,125,217 bytes saved**. Total deployed source reduction: **14,059,736 bytes**.
  Aspect ratios, alt text, credits and illustration disclosures are preserved.
  Images remain unoptimized by Vercel and use a one-day, non-immutable cache.
- Homepage canonical and Open Graph URLs use the Metadata API. Article author
  IDs match the author page. Ireland now links contextually to airport transport
  and the two distinct Cliffs of Moher planning guides.

`npm run check` passed: lint, the ten-file SEO audit and twelve regression tests.
The Next.js 16.3 production build generated static pages only. The HTTP audit
passed for eighteen pages, metadata/schema, affiliate destinations, images,
robots/sitemap, 404s and redirects.

Browser checks confirmed one root Drive loader through client navigation and
refreshes, intact booking destinations, responsive page geometry, and widget
acceptance/withdrawal. All seventeen affiliate URL definitions and both widget
configurations match the original values. Drive keeps the account URL
`https://emrld.ltd/NTU5ODY5.js?t=559869` and remains independent of widget consent.
The vendor's additional chunk is distinct from its single global loader.
Drive reports `config is not valid` on localhost; this does not verify commission
attribution. Local GA exclusion and mocked consent/event deduplication passed;
live GA ingestion and provider commission attribution need provider-side checks.

The existing Vercel project protects all deployments except custom domains.
Retain that setting and protect any additional staging custom domain separately.
Vercel usage/billing were not audited; CPU, transfer and billing savings are
unmeasured. Historical Git storage is unaffected by removing deployed assets.
