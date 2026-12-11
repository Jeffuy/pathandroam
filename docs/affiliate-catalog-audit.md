# Travelpayouts catalog audit

Research and project API checks on 11 December 2026. The catalog contains 611 records across products, destination collections, route searches and direct-operator references, plus two preserved widgets. It includes 599 newly researched records and 12 distinct existing products represented by 17 current article placements and 13 distinct approved URL strings. One existing Klook product has two approved URL variants. Travelpayouts returned 450 new partner URLs. There are 127 records awaiting project access, four awaiting program or generation evidence and 18 outside the Links API. The latter consist of 15 direct-operator references and three Priority Pass lounge records. [Catalog index and distributions](../data/affiliate-catalog/index.json)

## Account evidence

Ten providers accepted Links API requests for the Path & Roam project. This is evidence of project access for the listed offers. Provider reporting, booking behavior and destination redirects require separate evidence. [Links API documentation](https://support.travelpayouts.com/hc/en-us/articles/25289759198226-API-for-Travelpayouts-partner-links)

| API-confirmed provider | New URLs |
| --- | ---: |
| Tiqets | 395 |
| Klook | 30 |
| Kiwitaxi | 10 |
| EconomyBookings | 4 |
| KKday | 4 |
| Radical Storage | 3 |
| Airalo | 1 |
| GetTransfer | 1 |
| Welcome Pickups | 1 |
| Yesim | 1 |
| **Total** | **450** |

| API reported project not subscribed | Eligible catalog candidates awaiting project access | Value if approved |
| --- | ---: | --- |
| Booking.com | 56 | Central hotel, hostel and apartment coverage for Limerick and Galway |
| Viator | 37 | Broader tour and private transfer comparisons in Ireland and Rome |
| GetYourGuide | 20 | A second source for key tours and transfers |
| Busbud | 4 | Exact airport and intercity coach searches |
| Omio | 4 | Bus and rail search options |
| Hostelworld | 4 | Budget stays with city-centre access |
| Discover Cars | 1 | Shannon Airport car-hire search |
| Expedia | 1 | Limerick City Centre hotel search |

The Links API identifies a missing subscription. The project dashboard provides the review, eligibility and rejection detail. Four products from Bounce and Saily remain pending Travelpayouts program evidence. Official Travelpayouts material lists Agoda, Trip.com, 12Go, Rentalcars.com, Go City and AirHelp. No Links API result for those brands was needed for this inventory. Hotels.com, Trainline, Compensair, Auto Europe and SafetyWing remain candidates with account access unverified. Priority Pass, Kiwi.com, Ticketmaster and inDrive are listed as Links API exclusions. Manual availability and deep-link restrictions depend on the brand and project tool. The register records public and account evidence by provider. [Program register](../data/affiliate-catalog/programs.json), [My Programs and eligibility](https://support.travelpayouts.com/hc/en-us/articles/360021216060-How-to-start-working-with-affiliate-programs)

The owner authorized individual requests for Booking.com, Viator, GetYourGuide, Busbud and Omio. Travelpayouts documents that **Unlock more programs** and the general **Request review** can connect and submit multiple programs. An individual request requires a clearly scoped brand control in the Path & Roam dashboard. [Official project connection process](https://support.travelpayouts.com/hc/en-us/articles/360021216060-How-to-start-working-with-affiliate-programs)

## Distribution and guide coverage

| Country or market | Catalog records | New links |
| --- | ---: | ---: |
| Ireland | 178 | 50 |
| Italy | 189 | 162 |
| Vatican City | 7 | 7 |
| Austria | 22 | 22 |
| Czechia | 15 | 15 |
| France | 35 | 35 |
| Hungary | 2 | 1 |
| Netherlands | 31 | 31 |
| Portugal | 47 | 46 |
| Spain | 56 | 56 |
| United Kingdom | 27 | 24 |
| Global | 2 | 1 |

The city and category counts, complete provider totals and file paths are in the catalog index. The guide matrix reflects exact offer or route coverage, open alternatives and counts of links awaiting generation or project access. Limerick–Galway and Limerick–Killarney can be drafted as transport guides with direct-operator evidence while exact-route affiliate links remain pending. The Limerick and Galway accommodation guides each have one approved property link. [Full distributions](../data/affiliate-catalog/index.json), [Twenty-guide matrix](affiliate-catalog-coverage.md)

## Sources and limits

Research used public product fiches and bounded official city and property catalogs. Tiqets and Booking.com catalog cards supplied names and provider identifiers or slugs. The inventory excludes repeated IDs, unclear card names, closely overlapping alternatives and selected seasonal events. Local extraction of GetYourGuide and Klook collection pages returned HTTP 403. Research for those brands used publicly indexed individual offers. A listing records evidence that an offer exists. Its operating date, room rate, availability and vehicle capacity still need verification for publication.

Travelpayouts lists a Tiqets city and product feed, Tiqets Content and Availability APIs on request, a Viator deals feed and a GetTransfer API requiring approval. These are potential sources for later research. This inventory uses public material. [Travelpayouts feed and API guide](https://support.travelpayouts.com/hc/en-us/articles/20384016664594-Brands-that-provide-access-to-APIs-and-data-feeds-for-Travelpayouts-partners)

The API preserves product SubIDs in the request workflow. SubID reporting and booking attribution remain unverified for each provider, and older approved URLs retain their original attribution. During the first bulk run a transient Windows file-replacement error interrupted one checkpoint. A repeat run recovered the remaining catalog queue. The generator now retries transient file locks and writes a batch recovery file before updating the catalog partitions. No affiliate destination was opened. [Catalog workflow and attribution](codex/AFFILIATE-CATALOG.md)

## Verification

`npm run check` passed lint, the 10-file SEO audit and all 26 tests. The SEO audit retained the existing widget-only placement note for Shannon Airport to Limerick. The catalog check verified provider domains, unique keys, SubIDs and product identities, and exact original placements. The editorial integrity check matched 10 routes, 54 image references, 17 affiliate placements, both widgets and the exact Drive loader against `origin/main`. There were no remaining candidates eligible for immediate API generation. The local credential scan found zero matches.

Edge opened the standalone HTML from disk at 1440 × 900 and 390 × 844. It rendered 613 rows, exercised search and all six filters, checked the copy action and selection fallback, downloaded CSV, JSON and text, and verified that every outbound anchor used a public original. The panel issued zero external requests. No public page, sitemap or client bundle change was needed.
