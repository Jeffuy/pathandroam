import AuthorPageLayout from "../../../components/templates/AuthorPageLayout";
import StructuredData from "../../../components/StructuredData";
import { getAuthor } from "../../../data/authors";
import { createPageMetadata } from "../../../lib/seo.js";
import { breadcrumbStructuredData, personStructuredData } from "../../../lib/structured-data.js";
import { getAllContent, getContentRoute } from "../../../lib/content.js";

const author = getAuthor("mara-vale");

export const metadata = createPageMetadata({
  title: "Mara Vale, the Writer Behind Path & Roam",
  description: author.bio,
  pathname: "/authors/mara-vale",
});

export default async function MaraValePage() {
  const pageAuthor = {
    ...author,
    breadcrumbs: [
      { label: "Home", href: "/" },
      { label: "Mara Vale" },
    ],
    about: [
      author.bio,
      "My current guides focus on Limerick: walking around the city, arriving from Shannon Airport and working out which day trips make sense without a car. I explain what comes from research and what comes from confirmed firsthand observations, without turning the pen name into an invented travel biography.",
    ],
    focus: [
      "Walking routes and itineraries in Limerick",
      "Buses, airport connections and return journeys",
      "Day-trip and tour comparisons",
      "Clear sources and useful booking trade-offs",
    ],
    relatedArticles: (await getAllContent())
      .filter((entry) => entry.contentType === "article" && entry.author === "mara-vale" && !entry.draft && !entry.noindex)
      .map((entry) => ({ label: entry.city, title: entry.title, href: getContentRoute(entry) })),
  };

  return (
    <>
      <StructuredData
        data={[personStructuredData({
          name: author.name,
          pathname: author.href,
          jobTitle: author.role,
          description: author.bio,
        }), breadcrumbStructuredData([
          { name: "Home", pathname: "/" },
          { name: author.name, pathname: author.href },
        ])]}
      />
      <AuthorPageLayout author={pageAuthor} />
    </>
  );
}
