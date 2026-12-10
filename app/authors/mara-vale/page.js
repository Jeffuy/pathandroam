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
      "I write about getting from the airport to your base, walking through a city and finding day trips that work without a car. I distinguish research from confirmed firsthand observations.",
    ],
    focus: [
      "Walking routes and car-free itineraries",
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
