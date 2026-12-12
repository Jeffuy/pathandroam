import { notFound } from "next/navigation";
import MarkdownContent from "../../../components/MarkdownContent";
import SourcesList from "../../../components/SourcesList";
import CityHubLayout from "../../../components/templates/CityHubLayout";
import StructuredData from "../../../components/StructuredData";
import { breadcrumbStructuredData } from "../../../lib/structured-data.js";
import {
  commercialGuideLabel,
  getCity,
  getAllContent,
  getCityParams,
  getContentMetadata,
  getContentRoute,
  getRelatedContent,
  isPublishedMonetizedContent,
  sortCommercialContent,
  sortNewestContent,
} from "../../../lib/content";

export const dynamicParams = false;

export async function generateStaticParams() {
  return getCityParams();
}

export async function generateMetadata({ params }) {
  const { country, city } = await params;
  return getContentMetadata(await getCity(country, city));
}

export default async function CityPage({ params }) {
  const { country, city } = await params;
  const entry = await getCity(country, city);
  if (!entry || entry.draft) notFound();

  const [related, entries] = await Promise.all([getRelatedContent(entry), getAllContent()]);
  const articles = entries.filter((item) => item.contentType === "article" &&
    item.countrySlug === country && item.citySlug === city && !item.draft && !item.noindex);
  const guides = [...new Set([...related, ...sortNewestContent(articles)])];
  const commercialEntries = sortCommercialContent(articles.filter(isPublishedMonetizedContent)).slice(0, 4);
  const cityContent = {
    name: entry.city,
    introduction: entry.description,
    heroImage: entry.heroImage,
    heroAlt: entry.heroAlt,
    heroIllustrative: entry.heroIllustrative,
    breadcrumbs: [
      { label: "Home", href: "/" },
      { label: entry.country, href: `/${country}` },
      { label: entry.city },
    ],
    practicalInfo: entry.planningFacts,
    sections: entry.tableOfContents.filter((item) => item.depth === 2),
    commercialArticles: commercialEntries.map((item) => ({
      label: commercialGuideLabel(item),
      title: item.title,
      description: item.description,
      href: getContentRoute(item),
    })),
    relatedArticles: guides.filter((item) => !commercialEntries.includes(item)).map((item) => ({
      label: item.contentType === "article" ? item.city : item.contentType === "country" ? "Country guide" : "City guide",
      title: item.title,
      href: getContentRoute(item),
    })),
  };

  return (
    <>
      <StructuredData
        data={breadcrumbStructuredData([
          { name: "Home", pathname: "/" },
          { name: entry.country, pathname: `/${country}` },
          { name: entry.city, pathname: getContentRoute(entry) },
        ])}
      />
      <CityHubLayout city={cityContent}>
        <div className="template-copy content-copy">
          <MarkdownContent affiliateLinks={entry.affiliateLinks} affiliateWidgets={entry.affiliateWidgets} html={entry.html} showAffiliateDisclosure={entry.affiliateDisclosure} />
          <SourcesList sources={entry.sources} />
        </div>
      </CityHubLayout>
    </>
  );
}
