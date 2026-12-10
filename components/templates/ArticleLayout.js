import Image from "next/image";
import { getEditorialImage } from "../../data/editorial-images";
import AuthorBox from "../AuthorBox";
import AuthorInline from "../AuthorInline";
import Breadcrumbs from "../Breadcrumbs";
import ImageCaption from "../ImageCaption";
import CommercialGuideLinks from "../CommercialGuideLinks";
import PracticalInfoBlock from "../PracticalInfoBlock";
import RelatedArticles from "../RelatedArticles";
import SourcesList from "../SourcesList";
import TableOfContents from "../TableOfContents";
import AffiliateCard from "../affiliate/AffiliateCard";
import ArticleBookingSummary from "../affiliate/ArticleBookingSummary";
import MobileAffiliateBar from "../affiliate/MobileAffiliateBar";
import { affiliateContextLabel, affiliateProviderName, getPrimaryArticleAffiliates } from "../../data/affiliates";

export default function ArticleLayout({ article, children }) {
  const selectedAffiliates = getPrimaryArticleAffiliates(
    article.affiliateLinks,
    article.primaryAffiliateKeys,
    2,
  );
  const primaryAffiliate = selectedAffiliates[0];
  const heroDetails = getEditorialImage(article.heroImage);

  return (
    <main id="main-content" className="article-template" tabIndex={-1}>
      <article>
        <header className="article-header page-width">
          <Breadcrumbs items={article.breadcrumbs} />
          <p className="eyebrow">{article.category} · {article.destination}</p>
          <h1>{article.title}</h1>
          <p className="article-header__subtitle">{article.subtitle}</p>
          <AuthorInline author={article.author} publishedAt={article.publishedAt} updatedAt={article.updatedAt} />
        </header>

        {article.lead && <div className="page-width article-lead">{article.lead}</div>}

        {selectedAffiliates.length > 0 && (
          <div className="page-width article-booking-summary-wrap">
            <ArticleBookingSummary
              affiliates={selectedAffiliates}
              intro={article.bookingIntro}
              options={article.bookingOptions}
            />
          </div>
        )}

        {(article.routeStops?.length > 1 || article.practicalSummary?.length > 0) && (
          <div className="page-width article-planning">
            <PracticalInfoBlock
              title={article.routeStops?.length > 1 ? "Route at a glance" : "Planning snapshot"}
              titleId="quick-planning-summary-title"
              items={article.practicalSummary}
              stops={article.routeStops}
            />
          </div>
        )}

        <figure className="article-hero page-width">
          <div className="article-hero__media">
            <Image
              src={article.heroImage}
              alt={article.heroAlt}
              fill
              loading={selectedAffiliates.length ? "lazy" : "eager"}
              fetchPriority={selectedAffiliates.length ? undefined : "high"}
              sizes="(min-width: 1240px) 1120px, calc(100vw - 2rem)"
            />
          </div>
          <ImageCaption as="figcaption" details={heroDetails} illustrative={article.heroIllustrative} />
        </figure>

        <div className="article-shell page-width">
          <aside className="article-rail">
            <TableOfContents items={article.tableOfContents} />
            {primaryAffiliate && (
              <AffiliateCard
                articleAffiliate={primaryAffiliate}
                eyebrow="Booking option"
                description={`${affiliateProviderName(primaryAffiliate)} · ${affiliateContextLabel(primaryAffiliate.context)}`}
                placement="article_rail"
                position={1}
                showDisclosure={false}
                compact
              />
            )}
          </aside>
          <div className="article-main">
            <div className="article-body">{article.html || children}</div>
            {article.monetizationSlots?.map((slot) => (
              <aside className="monetization-slot" key={slot.title}>
                <h2>{slot.title}</h2>
                <p>{slot.description}</p>
              </aside>
            ))}
            {article.practicalInfo?.length > 0 && (
              <PracticalInfoBlock
                items={article.practicalInfo}
                titleId="practical-information-title"
              />
            )}
            {article.stickyAffiliate && primaryAffiliate && (
              <div className="mobile-affiliate-end-sentinel" aria-hidden="true" />
            )}
            <CommercialGuideLinks
              articles={article.commercialRelatedArticles}
              title="Related trips and booking guides"
              id="bookable-next-steps"
              placement="article_commercial_related"
            />
            <SourcesList sources={article.sources} />
          </div>
        </div>
        <div className="page-width article-afterword">
          <RelatedArticles articles={article.relatedArticles} />
          <AuthorBox author={article.author} />
        </div>
      </article>
      {article.stickyAffiliate && primaryAffiliate && <MobileAffiliateBar affiliate={primaryAffiliate} />}
    </main>
  );
}
