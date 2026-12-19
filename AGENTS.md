# Path & Roam

Path & Roam helps independent travellers plan routes and make informed decisions, with a special focus on travel without a car. Write public content in natural English under the editorial pen name Mara Vale. Preserve confirmed owner-supplied experiences within their original scope.

## Start here

Read this file once, run `git status --short --branch`, and consult the relevant contracts before editing.

| Task | Required reference |
| --- | --- |
| Routes, content model, public architecture and release checks | [PROJECT](docs/codex/PROJECT.md) |
| Writing, factual review, images and accessibility | [CONTENT](docs/codex/CONTENT.md) |
| Visual identity, editorial layouts and responsive patterns | [DESIGN](docs/codex/DESIGN.md) |
| Search intent, internal links, metadata and indexability | [SEO](docs/codex/SEO.md) |
| Booking guides, affiliates, disclosures and mobile CTAs | [COMMERCIAL-GUIDES](docs/codex/COMMERCIAL-GUIDES.md) |
| Affiliate research, existing links and catalog tools | [AFFILIATE-CATALOG](docs/codex/AFFILIATE-CATALOG.md) |
| Active editorial priorities, baseline and roadmap | [CURRENT](docs/codex/CURRENT.md) |
| Rendering, caching, network and payload costs | [PERFORMANCE](docs/codex/PERFORMANCE.md) |
| Events, commercial reporting and privacy | [MEASUREMENT](docs/codex/MEASUREMENT.md) |

Use CONTENT and SEO for every publication. Use COMMERCIAL-GUIDES and MEASUREMENT whenever it contains an affiliate link, widget or booking recommendation. Verify the current workspace and protect owner edits.

## Required outcomes

- Use JavaScript, the Next.js App Router, local Markdown and Server Components by default. Keep the primary content and links crawlable HTML. Reuse shared components, use `next/image` for editorial imagery, and keep dependencies minimal. Avoid unnecessary animation, client hydration and heavy UI libraries. The launch architecture excludes a database, CMS and authentication.
- Keep the configured canonical origin and published paths. Require explicit publication, exclude drafts from public routes, and keep staging and previews noindex. Publish destination hubs with useful, indexable guides.
- Give each publication a distinct reader question and a place in a geographic or thematic cluster. Write and review each page individually. Never treat research as firsthand experience or invent experiences, people, rates, availability, ratings or evidence.
- Verify official fares, hours, seasonal conditions and announced future changes (with effective dates) before publishing. Back every savings claim with complete, equivalent, reproducible math (including booking fees, transit and exclusions) and keep shared facts consistent across all related guides, tables, hubs and planning facts.
- Write with the curiosity of a traveller, in a personal, grounded voice. Express reasoned preferences naturally without categorical overstatements. Public prose, metadata, cards, hubs and shared components must never expose affiliate selection, catalog management, deduplication, keyword research, content production or SEO workflows. Explain travel differences that matter to the reader, never invent product differences between equivalent resellers, and keep factual provider attribution and required disclosures. Read related guides together and satisfy the editorial review in CONTENT before publishing any change.
- Preserve exact approved affiliate URLs, raw configuration, identifiers and shortcode tracking. Path & Roam uses manually curated affiliate links and explicitly configured booking widgets only; do not reintroduce Travelpayouts Drive (`emrld.ltd`) or add any automatic monetization, link-rewriting, tooltip or pop-under script without a prior documented evaluation of performance, privacy, SEO and traveller experience. Never open, resolve, follow or request affiliate destinations during research or verification. Use local checks and block third-party browser requests.
- Before drafting an article, query the affiliate catalog for the working guide, destination and relevant service. Reuse an existing exact product and route when suitable. Request or generate links for genuine gaps, add them to the catalog, and preserve previous links and placements. Use the catalog index or targeted CLI queries instead of reading all records.
- Read the complete rendered publication, including closed disclosures after expanding them. Check the real mobile and desktop layout, links, images, attribution and disclosures. For commercial pages measure the first relevant CTA from the top of the mobile document and test sticky behavior. Report any pending check with its cause.
- Run the applicable release checks in PROJECT. Automated results supplement the editorial and visual pass. Report the scope, material decisions, results, CTA positions and unresolved issues concisely. Use DONE/BLOCKED when useful and include enough detail for a release decision.

## Efficient workflow

Use targeted `rg` searches and read relevant sections, not whole catalogs or generated output. The bundled Next.js guide required below is the exception to skipping dependency directories. Batch related edits, reuse implementations, fix straightforward failures and run focused checks while editing. Run one final production build for a publication, shared route/SEO/layout change or an explicitly requested checkpoint. Avoid redundant commands, unrequested diffs, full-file dumps and repeated summaries. Browse only when current facts or the task require it.
<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
