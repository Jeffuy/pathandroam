# Editorial contract

Use the [writing guide](../editorial-style.md) for voice and examples. Mara Vale is an editorial byline. First person is for reasoned choices or owner-confirmed observations. A memory describes the circumstances supplied. Never add a real-world biography, an invented visit, a stay, a test, a quotation, a photo or an evaluation. Distinguish listings and reviews from personal experience, and preserve confirmed accounts and limits when editing existing pages.

## Structure and facts

- Answer the main question early. Describe the actual route, service or experience and the trade-offs that affect the reader. Include useful timings, accessibility caveats, alternatives and links where they help a decision.
- Vary openings and sentence structure. Avoid em dashes, institutional wording, promotional phrasing and repeated setups such as “I would”, “Whether you’re”, “If you’re looking for” and “Perfect for”. Remove filler and repetitive conclusions. Keep keyword research, catalog selection, deduplication, production and SEO workflows out of public prose, metadata, components and summaries. Legitimate editorial methodology, operator and venue attribution, and required disclosures belong where they help the reader.
- Use official operator, venue and provider material for factual details. Distinguish currently active rules from announced future changes (with effective dates), seasonal conditions (such as winter conservation covers or summer schedules) and variable availability. Date source checks separately from `updatedAt`. Whenever a shared fare, timetable or rule changes, search and update every related guide, table, hub and `planningFacts` block so no contradiction remains.
- Avoid unsupported categorical absolutes (“always”, “never”, “every visitor”, “sells out within minutes”, “zero queues”). Keep a categorical statement only when its exact scope is backed by evidence.
- Build on the distinct intent and useful structure of an existing page. Keep headlines, metadata and links truthful and useful. Word counts and fixed link quotas are not editorial targets.

## Images

Use local optimized assets with `next/image`, natural alt text and a justified destination or experience match. Never use an unrelated place or product as a stand-in. Record authorized footage or photography, its source, attribution, license and modifications where applicable. Use `data/editorial-images.js` for inline and card assets and licensed hero credits. Set `heroIllustrative: true` or the catalog's illustrative flag for illustrative heroes and label AI-generated imagery where it appears. Keep illustration separate from evidence. Preserve existing source assets and attribution. Avoid using the same decorative image throughout a guide or putting an oversized image ahead of an essential answer.

## Required editorial review

Apply this sequence to new pages, updates and shared public copy, including work from a short brief.

1. Research the facts and original public offers. Keep evidence, keyword notes and product selection decisions outside the publication.
2. Write from the traveller’s point of view. Use a confirmed personal observation or a reasoned preference only where it adds something. Place approved offers beside the decision they help with.
3. Read the entire draft in order. Run `npm run voice` and review each warning in context. Explicit internal notes and unfinished placeholders block publication. Automated style warnings prompt a reading and carry no quality score.
4. Read the neighbouring guides side by side. Keep shared facts when both journeys need them, with openings, examples and conclusions grounded in each page’s question. Remove comparisons that concern only how the catalog is maintained and repeated FAQs that add no new answer.
5. After changes, read the complete rendered page from the beginning at 390 × 844 and 1440 × 900. Expand secondary copy. Verify navigation, practical details, commercial text, photos, credits and accessibility. Confirm that the metadata also represents the reader’s question. Revisit affected shared surfaces if a template changed.
6. Resolve factual, disclosure and layout issues and run the [release checks](PROJECT.md). Record the reason for exceptions and checks that are still pending before deciding whether to publish.

“I found another luggage listing” says how the draft was made. “Pick the Via Giolitti exit for the staffed desk. Check the pickup time if you’re coming back after dinner” helps someone plan their return. Consult the [writing guide](../editorial-style.md) for examples across public transport, tours, stays and admission.
