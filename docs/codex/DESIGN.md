# Path & Roam design

## Direction

Path & Roam pairs an independent travel magazine with the wayfinding of an atlas and the practicality of a field guide. A small route mark accompanies the wordmark. Editorial headlines, restrained rules and station markers carry that identity from the homepage to an individual journey. Keep “See more. Plan smarter.” as the homepage masthead and give each subsequent page a clear next step.

## Colour, type and spacing

| Colour | Value | Use |
| --- | --- | --- |
| Paper | `#F7F3EB` | Page background |
| Ivory | `#FFFDF8` | Reading surfaces and text on dark buttons |
| Cream | `#EEE8DC` | Planning panels and directory entries |
| Forest | `#22372D` | Headlines, identity and alternate dark surfaces |
| Terracotta | `#9F4F35` | Booking actions, links and the arrival station |
| Ink | `#1D2822` | Reading text |
| Muted | `#545E56` | Captions, metadata and supporting copy |
| Border | `#CDC6B9` | Editorial rules and row separators |
| Accent on dark | `#E9BAA6` | Links and accent text on dark surfaces |

Use the system serif stack for editorial headings and long-form guide text. Use the system sans-serif stack for navigation, utility copy, labels and controls. Keep the system font fallbacks so the layout has no font download dependency. Use the spacing tokens in `app/globals.css`. The fluid side gutter runs from 0.9 to 2rem and section spacing from 2.2 to 4.5rem. The main canvas caps at 82rem, and the guide opening caps at 56rem. Keep long passages in the narrower article column. Use rules, typography and spacing to group content. Reserve the small corner radius for functional surfaces.

## Page patterns

- **Homepage.** Use the split `Hero` with the editorial masthead, two crawlable entry points and one lead image. Pair the destinations and booking guides in the directory, then offer planning themes and a compact list of recent guides. Finish with one illustrated featured story and a way to explore without a car.
- **Country and city hubs.** Reuse `DestinationMasthead` and `DestinationCard`. Show the geographic hierarchy and provide a short introduction. City hubs can place links to existing guide sections under “Plan your visit.” Use descriptive links and keep the layout adaptive when there is only one entry.
- **Guides.** Keep breadcrumbs, title, standfirst and byline compact. Show the first authored paragraph before booking and imagery. Add an at-a-glance panel only when it helps the reader choose or follow a route. Place the photo and credit before the section index. Use native “On this page” disclosures on longer indexes, preserve section IDs and nest subsections where relevant. On wide screens, use the index in the reading rail with its own height limit. Keep the guidance itself in the reading column.
- **About, author, legal and 404.** Use the shared typography, spacing and navigation. Keep these pages legible and give the 404 a useful link to published content.

## Photography

Reuse editorial photographs with their existing captions, sources and licences. Keep illustration labels visible wherever imagery could be mistaken for a photograph of the place. Use `next/image` with intrinsic sizing, a matching `sizes` value and an image credit outside the crop. Reserve the image space before loading. Use wider crops on small screens where this keeps the first useful content nearby. Check the subject and framing at both ends of the viewport range. Prioritize a lead image when it is expected in the first view and lazy-load images further down.

## Route planning and booking

Reuse `PracticalInfoBlock` for concise, confirmed planning facts. An article may add `routeStops` with an ordered origin and destination (and any confirmed intermediate stops), and `planningFacts` for verified choices such as route numbers and onward travel. Keep the diagram labelled and meaningful in reading order. Four or more stops stack vertically below 30rem. Keep schedules and detail in the article. Optional fields default to an empty state without showing an empty panel.

Use the same disclosure and existing affiliate placement rules as [Commercial Guides](COMMERCIAL-GUIDES.md). Present a lead booking action when an approved offer applies, and keep the provider disclosure next to it. Keep the mobile sticky CTA contextual, after the lead booking block leaves the viewport, with clearance for the site menu, article end and device safe area. The rail booking card is visible on desktop. Use the existing tracked CTA and widget machinery. Audit a direct CTA separately from an embedded partner widget.

## Responsive layout and accessibility

Design for a single reading column first. The mastheads and directories acquire columns as space becomes available. Full navigation appears at 48rem, and the guide rail appears at 64rem. The mobile menu expands in flow. Comparison tables retain their HTML headings and scroll in a keyboard-focusable region when needed. Use a short visible scrolling hint for wide tables. Keep crawlable anchors, visible focus, native disclosure semantics and reduced-motion support. Major controls use a 2.75rem minimum target. Use [WCAG 2.2](https://www.w3.org/TR/WCAG22/) as the reference for contrast, keyboard access and reflow.

Avoid decorative gradients, pill-heavy interfaces, automatic carousels, excessive shadows, oversized images that push practical information out of view, and repeated offers competing for attention.

## Verification

Run the project checks, build and production HTTP audit. Compare the same pages and viewport sizes before and after, from 320 to 1920 CSS pixels. Review complete pages at 390 × 844 and 1440 × 900. Check wrapping, image framing, visible focus, 200% reflow, disclosure state, table scrolling, anchor jumps, sticky clearance, and the first visible booking CTA. Block tracking and partner traffic during local browser runs. Compare resource timing and layout shifts under the same local setup and treat those measurements as lab observations.
