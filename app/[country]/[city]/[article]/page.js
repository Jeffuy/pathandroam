import { notFound } from "next/navigation";
import MarkdownContent from "../../../../components/MarkdownContent";
import ArticleLayout from "../../../../components/templates/ArticleLayout";
import StructuredData from "../../../../components/StructuredData";
import { getAuthor } from "../../../../data/authors";
import {
  commercialGuideLabel,
  getArticle,
  getArticleParams,
  getContentMetadata,
  getContentRoute,
  getRelatedContent,
  isPublishedMonetizedContent,
  sortCommercialContent,
  splitArticleOpening,
} from "../../../../lib/content";
import {
  articleStructuredData,
  breadcrumbStructuredData,
} from "../../../../lib/structured-data.js";

export const dynamicParams = false;

export async function generateStaticParams() {
  return getArticleParams();
}

export async function generateMetadata({ params }) {
  const { country, city, article } = await params;
  const entry = await getArticle(country, city, article);
  return entry && !entry.draft ? getContentMetadata(entry) : {};
}

function formatDate(value) {
  if (!value) return null;
  return {
    iso: value,
    label: new Intl.DateTimeFormat("en", {
      year: "numeric",
      month: "long",
      day: "numeric",
      timeZone: "UTC",
    }).format(new Date(`${value}T00:00:00Z`)),
  };
}

export default async function ArticlePage({ params }) {
  const { country, city, article } = await params;
  const entry = await getArticle(country, city, article);
  if (!entry || entry.draft) notFound();

  const author = getAuthor(entry.author);
  if (!author) notFound();
  const related = await getRelatedContent(entry);
  const commercialRelated = sortCommercialContent(related.filter(isPublishedMonetizedContent)).slice(0, 3);
  const { lead, body } = splitArticleOpening(entry.html);
  const articleContent = {
    category: entry.contentType === "article" ? "Travel guide" : entry.contentType,
    destination: entry.city,
    title: entry.title,
    subtitle: entry.description,
    author,
    publishedAt: formatDate(entry.publishedAt),
    updatedAt: entry.updatedAt !== entry.publishedAt ? formatDate(entry.updatedAt) : null,
    heroImage: entry.heroImage,
    heroAlt: entry.heroAlt,
    heroIllustrative: entry.heroIllustrative,
    breadcrumbs: [
      { label: "Home", href: "/" },
      { label: entry.country, href: `/${country}` },
      { label: entry.city, href: `/${country}/${city}` },
      { label: entry.breadcrumbLabel || entry.title },
    ],
    affiliateDisclosure: entry.affiliateDisclosure,
    affiliateKeys: entry.affiliateKeys,
    primaryAffiliateKeys: entry.primaryAffiliateKeys,
    bookingIntro: entry.bookingIntro,
    bookingOptions: entry.bookingOptions,
    stickyAffiliate: entry.stickyAffiliate,
    affiliateLinks: entry.affiliateLinks,
    affiliateWidgets: entry.affiliateWidgets,
    practicalSummary: entry.planningFacts,
    routeStops: entry.routeStops,
    tableOfContents: entry.tableOfContents,
    monetizationSlots: [],
    practicalInfo: [],
    sources: entry.sources,
    commercialRelatedArticles: commercialRelated.map((item) => ({
      label: commercialGuideLabel(item),
      title: item.title,
      description: item.description,
      href: getContentRoute(item),
    })),
    relatedArticles: related.filter((item) => !commercialRelated.includes(item)).map((item) => ({
      label: item.contentType === "country" ? "Country guide" : item.contentType === "city" ? "City guide" : "Article",
      title: item.title,
      href: getContentRoute(item),
    })),
    lead: lead && <MarkdownContent html={lead} />,
    html: (
      <MarkdownContent
        affiliateLinks={entry.affiliateLinks}
        affiliateWidgets={entry.affiliateWidgets}
        html={body}
        showAffiliateDisclosure={entry.affiliateDisclosure && !entry.primaryAffiliateKeys.length}
      />
    ),
  };

  const pathname = getContentRoute(entry);

  return (
    <>
      <StructuredData
        data={[
          articleStructuredData({ article: entry, author, pathname }),
          breadcrumbStructuredData([
            { name: "Home", pathname: "/" },
            { name: entry.country, pathname: `/${country}` },
            { name: entry.city, pathname: `/${country}/${city}` },
            { name: entry.breadcrumbLabel || entry.title, pathname },
          ]),
        ]}
      />
      <ArticleLayout article={articleContent} />
    </>
  );
}
