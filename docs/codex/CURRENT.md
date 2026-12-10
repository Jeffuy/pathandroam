# Current priorities

The first published cluster is Limerick and nearby journeys, under Ireland. Build outward along connected routes, starting with places where a guide resolves a clear trip-planning decision. Prioritize a specific departure point, destination or travel problem and a useful commercial choice where appropriate. Validate search intent and exact local offers before drafting. Keep earlier working pages visible and link back when a new page solves the next part of the trip.

## Baseline supplied by the owner

28-day Search Console snapshot as of 9 December 2026. A dash means the supplied summary omitted the value. Limerick Travel Guide is the city hub. The eight articles also include the one-day itinerary, for which the summary supplied no metrics.

| Page | Impressions | Clicks | Average position |
| --- | ---: | ---: | ---: |
| Bunratty Castle by Bus | 183 | — | 8.38 |
| Limerick Without a Car | 95 | 2 | 11.04 |
| Limerick Travel Guide | 89 | — | 35.02 |
| Cliffs of Moher by Bus | 70 | 2 | 6.63 |
| Adare by Bus | 69 | 1 | 20.65 |
| Cliffs of Moher Tours | 69 | — | 46.88 |
| Ring of Kerry Tour | 28 | — | 15.68 |
| Shannon Airport to Limerick | 9 | — | 22 |
| One Day in Limerick | — | — | — |

Protect the bus and car-free intents that already show visibility, especially Bunratty and the Cliffs by bus. Keep the two Cliffs guides distinctly useful. Obtain an owner-approved direct door-to-door Shannon Airport to Limerick affiliate URL for the private transfer compared in the guide. The approved Kiwitaxi widget remains in use. Review privacy and live data collection separately under [MEASUREMENT](MEASUREMENT.md).

## Publication roadmap

These are working titles. Validate the title, geographic scope, search intent, available exact affiliate URLs and overlap before publishing. Upcoming hubs are Galway, Killarney, Dublin, Italy and Rome. Only publish useful hubs with qualifying live guides.

### Batch 1

1. Best Cliffs of Moher Tours from Galway
2. Shannon Airport to Galway: Bus, Taxi and Private Transfers
3. Best Day Trips from Limerick Without a Car
4. Where to Stay in Limerick Without a Car
5. Limerick to Galway: Bus or Train?

### Batch 2

6. Aran Islands Day Trip from Galway: Ferry or Guided Tour?
7. Best Connemara and Kylemore Abbey Tours from Galway
8. Best Day Trips from Galway Without a Car
9. Where to Stay in Galway Without a Car
10. Best Ring of Kerry Tours from Killarney

### Batch 3

11. Best Dingle Peninsula Tours from Killarney
12. Limerick to Killarney Without a Car
13. Dublin Airport to Galway: Direct Bus and Transfer Options
14. Dublin Airport to Limerick: Bus, Train and Private Transfers
15. Rome Fiumicino Airport to the City Centre at Night

### Batch 4

16. Ciampino Airport to Rome: Bus, Train or Private Transfer?
17. Luggage Storage Near Rome Termini: Best Options Compared
18. Tivoli Day Trip from Rome: Villa d'Este and Hadrian's Villa
19. Ostia Antica Day Trip from Rome Without a Car
20. Rome Airport to Civitavecchia Cruise Port: Train or Private Transfer?

## Foundation verification, 10 December 2026

Compared with `31e8a5a`. The homepage title and introduction now describe international independent travel. The existing country, city and article URLs, article titles, descriptions, facts, source references and firsthand accounts retain their scope and dates. The homepage, country hub and city hub use published content to surface destinations and useful booking guides. The release preserves 10 editorial URLs, including all eight articles. The local HTTP audit covered 18 existing pages.

| Article | First affiliate anchor at 390 × 844 | First affiliate anchor at 1440 × 900 | Review outcome |
| --- | ---: | ---: | --- |
| Bunratty Castle by Bus | 1,007 → 1,062 px | 1,018 → 1,199 px | Ticket includes the castle and Folk Park in the recorded listing. Early copy pairs the offer with the date, opening-hours and cancellation decision. The direct bus leads the guide. |
| Limerick Without a Car | 6,515 → 6,515 px | 4,946 → 4,946 px | Retained contextual hotel and connectivity links, and linked the transport trade-off to the direct bus to Adare. The Shannon widget stays at 4,975 px mobile and 3,721 px desktop. |
| One Day in Limerick | 4,508 → 4,508 px | 3,266 → 3,266 px | Kept the timed walking route and its weather and Sunday alternatives. Clarified when to use the broader car-free guide. |
| Cliffs of Moher by Bus | 984 → 1,020 px | 924 → 1,104 px | Routes 51 and 350 lead the fallback booking panel. Preserved the firsthand journey and made the coach and private transfer comparison easier to identify. |
| Adare by Bus | 942 → 1,007 px | 924 → 1,136 px | Lead with the half-day direct bus. The private trip notes that Adare must be agreed with the provider. The Kerry offer remains in the separate full-day alternatives section. |
| Cliffs of Moher Tours | 1,007 → 1,020 px | 1,018 → 1,199 px | Coach and transfer cards state the time at the Cliffs and what a private quote needs to cover. Both connect to the independent Ennis route. |
| Ring of Kerry Tour | 1,038 → 1,046 px | 1,018 → 1,199 px | The first offer includes the roughly 11-hour duration, long coach sections and short stops. Research, historical quotes and sources remain as published. |
| Shannon Airport to Limerick | Widget 5,281 → 3,430 px | Widget 3,857 → 2,407 px | Moved the existing Kiwitaxi widget before the comparison table while preserving the original Route 343 arrival account. Direct CTA pending the approved link for Shannon Airport (SNN) to a Limerick address. |

Measurements use the real document top and closed disclosures. The baseline uses the original revision on local Next.js development and the final check uses `npm start` with the production build. The first sponsored links on the five articles with early booking panels appear within 1,200 px on mobile. Limerick Without a Car and One Day in Limerick retain contextual offers under their informational intent. The Shannon measurement describes the widget container while traffic to the vendor is blocked.

The browser audit passed all 22 final views across the homepage, two hubs and eight articles. It checked the mobile menu by keyboard, disclosure order, lazy images, focusable table regions, overflow, the two tour guides' sticky CTA appearance and dismissal, and closed and expanded booking-card details. Third-party requests were intercepted. The full rendered articles were read, with geographic and editorial scope retained.

Local Git and HTTP checks confirmed 17 existing affiliate URL definitions, two widget configurations, the ordered shortcodes, the exact Travelpayouts Drive loader and 54 existing editorial image references. Sponsored attributes and provider, service, placement and ordinal attributes survive rendering. The Analytics event names and consent setup were preserved. The existing `position` attribute now also supplies event payloads for affiliate clicks and impressions.

`npm run check` passed lint, the 10-file SEO audit and 13 tests. Production build and HTTP audit passed. Staging and preview noindex rules passed the environment regression tests. Live GA4 ingestion, vendor iframe behavior, provider attribution and privacy review remain external follow-ups. No new page, deployment or external account change was made.
