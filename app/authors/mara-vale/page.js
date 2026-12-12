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
      "I pay attention to the parts of a trip that shape the rest of the day. I want to know when the last bus leaves, how far it is from the station and how much time that leaves by the sea or in the old part of town.",
    ],
    focus: [
      "Walking routes and car-free itineraries",
      "Buses, airport connections and return journeys",
      "Day-trip and tour comparisons",
      "Time for the places you came to see",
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
