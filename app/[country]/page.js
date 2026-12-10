import { notFound } from "next/navigation";
import MarkdownContent from "../../components/MarkdownContent";
import CountryHubLayout from "../../components/templates/CountryHubLayout";
import StructuredData from "../../components/StructuredData";
import { breadcrumbStructuredData } from "../../lib/structured-data.js";
import {
  commercialGuideLabel,
  getContentMetadata,
  getAllContent,
  getContentRoute,
  getCountry,
  getCountryParams,
  getPublicDestinations,
  getRelatedContent,
  isPublishedMonetizedContent,
  sortCommercialContent,
  sortNewestContent,
} from "../../lib/content";

export const dynamicParams = false;

export async function generateStaticParams() {
  return getCountryParams();
}

export async function generateMetadata({ params }) {
  const { country } = await params;
  return getContentMetadata(await getCountry(country));
}

export default async function CountryPage({ params }) {
  const { country: countrySlug } = await params;
  const entry = await getCountry(countrySlug);
  if (!entry || entry.draft) notFound();

  const [{ cities }, related, entries] = await Promise.all([
    getPublicDestinations(), getRelatedContent(entry), getAllContent(),
  ]);
  const cityGuides = cities.filter((city) => city.countrySlug === countrySlug);
  const guides = [...new Set([...sortNewestContent(cityGuides), ...related])];
  const commercialEntries = sortCommercialContent(entries
    .filter((item) => item.contentType === "article" && item.countrySlug === countrySlug && isPublishedMonetizedContent(item)))
    .slice(0, 4);
  const country = {
    name: entry.country,
    introduction: entry.description,
    heroImage: entry.heroImage,
    heroAlt: entry.heroAlt,
    heroIllustrative: entry.heroIllustrative,
    breadcrumbs: [{ label: "Home", href: "/" }, { label: entry.country }],
    destinations: cityGuides,
    sections: entry.tableOfContents.filter((item) => item.depth === 2),
    relatedArticles: guides.filter((item) => !cityGuides.includes(item) && !commercialEntries.includes(item)).map((item) => ({
      label: item.contentType === "city" ? "City guide" : "Article",
      title: item.title,
      href: getContentRoute(item),
    })),
    commercialArticles: commercialEntries.map((item) => ({
      label: commercialGuideLabel(item),
      title: item.title,
      description: item.description,
      href: getContentRoute(item),
    })),
  };

  return (
    <>
      <StructuredData
        data={breadcrumbStructuredData([
          { name: "Home", pathname: "/" },
          { name: entry.country, pathname: getContentRoute(entry) },
        ])}
      />
      <CountryHubLayout country={country}>
        <section className="template-copy content-copy" aria-label={`${entry.country} guide content`}>
          <MarkdownContent affiliateLinks={entry.affiliateLinks} affiliateWidgets={entry.affiliateWidgets} html={entry.html} showAffiliateDisclosure={entry.affiliateDisclosure} />
        </section>
      </CountryHubLayout>
    </>
  );
}
