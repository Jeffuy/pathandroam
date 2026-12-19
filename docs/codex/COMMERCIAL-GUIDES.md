# Commercial guides

Declare `commercialIntent` on articles. Use `commercial` when comparing or booking is central, `mixed` for an independent planning guide with a material paid alternative, and `informational` when existing ancillary offers belong only in relevant sections.

## Page and cards

Answer the question briefly, show concrete relevant options with visible contextual CTAs, then use a comparison table where it adds value. Keep the explanations, alternatives (including independent or free choices), practical details and related guides. Adapt the order to the reader's task. Keep large images, long tables and contents lists clear of the early decision where reasonable.

Use `primaryAffiliateKeys` for up to two early approved placements. A short `bookingIntro` can explain the decision. For specific early recommendations, key `bookingOptions` by those primary keys and include a product `title`, its `description` and optional secondary `details` or an authorized local `image` in the editorial registry. Use the true provider product or route name and explain specific limitations. The first explanation and CTA stay visible and secondary text uses a native, keyboard-operable **See more** disclosure. Everything renders in server HTML. Keep booking messages specific to the service, such as “Check tour availability”, “View ticket options”, “Compare transfer prices” or “Check hotel availability”. Avoid repeated buttons, fabricated prices, guaranteed availability or urgency.

## Meaningful comparisons

Use the full day, direction or visit as the unit of comparison. Explain why time on site, a change of vehicle, an entry restriction or an extra stop matters. A bunk near a station and a room near the last evening bus answer different needs. Two listings for the same coach or standard museum ticket on different platforms usually answer the same one: never invent differences between equivalent resellers, and say plainly when two platforms sell the same admission. Handle duplicates and unsupported candidates privately in the catalog. Keep approved URLs, shortcodes and configuration intact during copy edits.

Back every economic comparison (city passes, combo tickets, transport options, day trips, stays or eSIMs) with equivalent, reproducible math checked against current official rates. Include currency, verification date, mandatory booking fees, supplements, transit costs and exclusions. Never compare a base fare against an all-in price, mix rates from different effective periods without stating both, or claim a saving that the numbers do not prove. If buying individual official tickets is cheaper, state that clearly.

Attribute a useful qualification to the source with the evidence. “The operator includes both admissions” is useful; “I kept this listing because admission was included” sends attention back to the selection process. A tour that includes the drive from Rome and both Tivoli entrances saves a connection. With five hours overall it also leaves less time in the ruins. Show that independent alternative beside the tour.

Keep labels focused on the next action. Give booking advice at the point where it affects the trip. For example, “Choose CIA as pickup so the driver goes to the airport” matters to an embarkation, and “Pick up your bags before the desk closes” matters to the last train. General reminders about checking the listing can be grouped. Never swap a fact about a listing for an invented personal booking account.

## Placement

At 390 × 844, measure the first relevant sponsored anchor's top from the beginning of the document (`getBoundingClientRect().top + scrollY`) with disclosures closed. Aim for 1,200 px or less on commercial pages. Review any distance over 1,688 px and record a route-specific `commercialCtaException` with the reason. Keep decision-critical content. When only a widget is approved, report the widget's top separately. If no approved link matches the exact offer, report the missing product to the owner.

Enable `stickyAffiliate: true` only for commercial intent with a directly relevant primary link. The primary CTA drives visibility after it scrolls past the top. The bar ends before the related content. Check mobile safe area, no layout shift, reachable and unobscured controls, desktop absence and a single tracked option.

## Affiliate integrity

Use `affiliateLinks` and `affiliateWidgets` frontmatter and the existing registry for approved programs. A record's key, provider, label, context, full article route and placement identify the product, commercial category and geography. Use a distinct key for each offer. Keep the complete approved URL or widget script source, parameters, shortcode, placement attributes and disclosure intact. When a widget and link describe the same offer, use matching route and service context and document the association in the publication record. A link from one departure city cannot substitute for a product from another.

Use the shared link and widget components. Sponsored anchors use `rel="sponsored nofollow noopener"`, tracking data attributes and a disclosure before the first placement. Keep Travelpayouts Drive (`emrld.ltd`) removed and do not introduce automatic link-rewriting or recommendation scripts without prior performance, privacy, SEO and UX evaluation. Keep programs unconfigured until approved, and keep missing links out of the page. Never open, resolve, navigate to or request supplied affiliate destinations, including in browser tests. Compare local HTML, config and Git snapshots to verify integrity.

## Rendered review

Check the ordered content, disclosure, first CTA positions, imagery, safe-area behavior and comparison-table overflow at 390 × 844 and 1440 px. Exercise See more both ways using the keyboard. Block external browser requests, including widget and Drive scripts. Record a widget container position separately from an iframe or an outbound CTA. Run the local audits in PROJECT. Keep unresolved placement, privacy and provider verification work visible in the release report.
