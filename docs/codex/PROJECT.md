# Project architecture and release checks

Path & Roam is an international planning site for independent travellers. Coverage starts with airport transfers, public transport, day trips, tours, attraction tickets, where to stay, car-free itineraries, destination and route comparisons, and useful travel services. Include car hire when it answers the reader's question.

## Routes and data

| Route | Local record |
| --- | --- |
| `/[country]` | `content/countries/[country].md` |
| `/[country]/[city]` | `content/cities/[country]/[city].md` |
| `/[country]/[city]/[article]` | `content/articles/[country]/[city]/[article].md` |

`lib/content.js` normalizes frontmatter and keeps content server-side. The country and city slugs come from the file hierarchy. Match the filename slug, type, country and city names to the hubs. Use lowercase hyphenated segments. Slugs can repeat across places. Use full paths in `relatedRoutes`; legacy `relatedSlugs` resolves within the closest geographic scope. Write new cross-destination references using full paths.

Country hubs discover qualifying cities, and city hubs list all their indexable articles even when a new page has not been added to the hub's curated references. Curate useful links in the prose and related lists. Country cards and the header destination link derive from the published inventory. Topic keys in `data/navigation.js` let the home page surface relevant guides. Add an indexable topic URL only when it has its own intent and enough useful editorial content.

Use `draft: false` to publish. Mark a public but nonindexable route with `noindex: true`. Put future ideas in CURRENT and leave draft/empty hubs out of directories and navigation. The site uses build-time publication without periodic revalidation.

## Verification

1. Run the focused Node test, `npm run seo` or `npm run voice` while editing. Resolve blocking audit errors and review each warning in context. The source voice audit checks public Markdown fields. The production HTTP audit checks rendered content and shared UI for unambiguous internal notes and placeholders.
2. Run `npm run check` (lint, SEO audit, editorial voice audit and Node tests) and `npm run build` for a publication or shared rendering, indexability or routing change.
3. Start the production build on loopback with `npm start -- --hostname 127.0.0.1 --port 3100`. Run `node scripts/production-audit.mjs http://127.0.0.1:3100`. Use matching build-time flags for a staging audit.
4. For a preservation pass, run `node scripts/editorial-integrity.mjs <base-revision>`. It compares existing Markdown routes, protected metadata, image references, affiliate definitions, shortcodes and integration code with Git. Investigate any difference and record its authorization when deliberately changing a protected field.
5. Run `node scripts/browser-audit.mjs http://127.0.0.1:3100` with Chromium or Edge. On Windows the script defaults to Edge and on other platforms it uses `chromium`. Override the executable with `BROWSER_EXECUTABLE`. The output directory defaults to `.tmp-visual/current`. Pass a different directory as the second argument and optional full routes after it for a focused pass.
6. Perform the rendered editorial and browser checks in CONTENT and COMMERCIAL-GUIDES. Review the final diff and run `git diff --check`. Record missing evidence before calling a release complete.

Publication blockers include broken or ambiguous routes/links, drafts in public indexes, missing disclosures or configured offers, uncredited deliverable images, invalid metadata, layout defects that prevent use, and missing required review. Copy and CTA-distance warnings call for contextual review and a documented decision.
