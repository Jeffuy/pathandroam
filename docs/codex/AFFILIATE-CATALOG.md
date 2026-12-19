# Affiliate catalog

The internal inventory lives in `data/affiliate-catalog/`. The index locates country and city files by guide and provider. The products, exported panel and CSV are internal editorial material. The website continues to use approved article frontmatter and its affiliate components. Import only the exact offers selected for a publication into its frontmatter. Preserve the existing URL, placement and disclosure requirements. [Commercial guides](COMMERCIAL-GUIDES.md), [Measurement](MEASUREMENT.md)

Catalog notes, commercial variants and decisions about duplicates are internal. Public guides, cards, summaries and metadata explain what changes for the traveller. Attribute operator facts and keep the required disclosure.

## Before drafting

1. Look up the working guide ID in [publications.json](../../data/affiliate-catalog/publications.json). Query its offers and use a location, provider or service filter when expanding the shortlist.
2. Check the original public source, departure, destination, commercial variant and the date of the evidence. Use the exact existing affiliate URL when the offer matches. Distinct resellers may have separate records for the same property. Reuse the same provider product across articles through `relevantPublications`.
3. Research genuine gaps from public provider or operator material or an authorized feed. Add researched originals, review the dry run and generate through Travelpayouts for the Path & Roam project. Keep the complete URL it returns. Use a pending record when generation, approval or product evidence is missing.
4. Link new catalog keys to future guides and keep the original editorial keys and full route placements for existing links. Review commercial readiness against the guide and update the [coverage matrix](../affiliate-catalog-coverage.md) after material catalog changes.

```powershell
node scripts/affiliates/generate.mjs list --publication galway-cliffs-tours
node scripts/affiliates/generate.mjs list --country Ireland --city Limerick --category hotel --json
node scripts/affiliates/generate.mjs list --provider Tiqets --query "Ostia Antica"
node scripts/affiliates/generate.mjs stats --country Italy
node scripts/affiliates/generate.mjs verify
```

## Input and states

Create a JSON array with `provider`, `productName`, `country`, `city`, `origin`, `destination`, `category`, `productType`, `originalUrl`, `source`, `researchedAt`, `relevantPublications` and `priority`. Use the real listing ID or provider slug in `productId` when available. Use `null` for unknown data. Record duration, experience type, distinctions, subcategory and concise notes when supported. Use type `product`, `destination`, `search` or `category`. Use `primary`, `secondary` or `future` for priority. Official operator alternatives remain useful without a partner program. For additional domains, add an evidence-backed entry to `programs.json`.

```powershell
node scripts/affiliates/generate.mjs duplicates --file .tmp-affiliate-catalog/new-products.json
node scripts/affiliates/generate.mjs import --file .tmp-affiliate-catalog/new-products.json --dry-run
node scripts/affiliates/generate.mjs import --file .tmp-affiliate-catalog/new-products.json
node scripts/affiliates/generate.mjs sync-existing
```

| State | Evidence |
| --- | --- |
| EXISTING | Approved site frontmatter or registry. Older links can carry alternate approved strings. Widgets preserve raw script configuration and are excluded from link counts. |
| GENERATED | Exact URL returned with individual API success or recorded from the official generator. |
| PENDING_APPROVAL | API reported that this project was not subscribed. Check the program dashboard for the approval stage. |
| PENDING_GENERATION | Original researched. Account eligibility, tools or individual conversion still need a check. |
| UNSUPPORTED | Direct operator reference or documented Links API exclusion. An excluded Travelpayouts brand may have a manual tool. |
| FAILED | Individual API conversion failed or returned incomplete link evidence. |
| UNAVAILABLE | Product withdrawal or service unavailability confirmed by the operator. |
| DUPLICATE | Retired duplicate pointing to the retained key. Routine imports merge publication references and keep the original product and URL. |

## API and credentials

Find the API token under **Profile → API token**, the partner ID in the account menu and the Project ID under **My Projects**. Match the project to the Path & Roam website and confirm each provider's eligibility. The CLI also compares the Project ID against the configured Path & Roam project ID (`559869`). Export `TRAVELPAYOUTS_API_TOKEN`, `TRAVELPAYOUTS_MARKER` and `TRAVELPAYOUTS_PROJECT_ID` in the current process or use hidden token entry. [Travelpayouts identifiers](https://support.travelpayouts.com/hc/en-us/articles/41496272198162-Partner-links-in-the-Travelpayouts-API-token-marker-trs-SubID-and-the-Links-API)

```powershell
node scripts/affiliates/generate.mjs generate --publication limerick-day-trips --dry-run
$env:TRAVELPAYOUTS_MARKER = Read-Host "Partner ID"
$env:TRAVELPAYOUTS_PROJECT_ID = Read-Host "Path & Roam Project ID"
node scripts/affiliates/generate.mjs generate --confirm-project --token-stdin
```

The generator sends up to ten originals per request to the official Links API. Requests are serial with at least 1.5 seconds between batches, bounded exponential backoff and Retry-After handling for temporary failures. Start with `--provider`, `--limit` or `--publication` when verifying new access. Successful records act as the local cache. Interrupt once to stop after the current checkpoint, then run the same command to continue. A saved recovery checkpoint is replayed before further network requests. The API has no documented idempotency key, so an interruption between its response and the durable checkpoint can require one batch to be requested again. After an abrupt termination, check the PID in the catalog lock before removing a stale lock and resuming. Use `--retry-errors` for failed items and `--retry-approval` after confirming new access. [Links API and limits](https://support.travelpayouts.com/hc/en-us/articles/25289759198226-API-for-Travelpayouts-partner-links)

The documented Links API exclusions are Kiwi.com, Ticketmaster, Priority Pass and inDrive. Check **My Programs → Path & Roam → Available** and the brand's **Tools → Links** for manual generation and allowed destinations. Paste only the original URL and the catalog SubID into the official tool. Save its result in a local JSON array with `affiliateKey`, `originalUrl`, `subId` and `partnerUrl`, then use `record-manual --file <file> --confirm-project`. API success covers only the individual returned URL. Requests to affiliate destinations, clicks and reservations are outside verification. [Official link generator](https://support.travelpayouts.com/hc/en-us/articles/360027634052-How-to-create-and-use-affiliate-links)

## Attribution

New SubIDs use `pnr-` followed by a readable provider and city prefix plus a SHA-256-derived suffix for the provider product identity and commercial variant. A provider product ID, or a normalized original URL when an ID is absent, supplies the identity. Uniqueness is verified locally. Omit personal data from SubIDs and notes. Keep the originally generated SubID when reusing an offer. Check the brand's reporting fields before interpreting bookings. [SubID reporting](https://support.travelpayouts.com/hc/en-us/articles/115001389052-How-to-track-the-performance-of-your-affiliate-links-and-QR-codes)

A reused SubID identifies the product across articles. Site events can report the affiliate key and article route per impression and click. A single shared SubID cannot identify the booking article. Use a separate verified reporting signal where available. Existing links and widgets keep their original attribution and approved URL variants. [Growth monitoring](../growth-monitoring.md)

## Local panel and backup

```powershell
node scripts/affiliates/generate.mjs panel
node scripts/affiliates/generate.mjs backup
node scripts/affiliates/generate.mjs export --format csv
node scripts/affiliates/generate.mjs export --format text --publication galway-aran-islands
node scripts/affiliates/generate.mjs coverage --output docs/affiliate-catalog-coverage.md
```

Open the generated `.tmp-affiliate-catalog/affiliate-catalog.html` in a browser. The panel filters local data and exports the selected rows. It copies affiliate URLs and opens only the original product URLs. The ignored output folder stores the standalone HTML and recovery and backup files. The JSON backup includes the products and metadata. Recreate it after material changes and keep exports out of `public/` and the public content tree.
