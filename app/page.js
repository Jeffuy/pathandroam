import Image from "next/image";
import Link from "next/link";
import CommercialGuideLinks from "../components/CommercialGuideLinks";
import CompactArticleCard from "../components/CompactArticleCard";
import DestinationCard from "../components/DestinationCard";
import FeaturedArticleCard from "../components/FeaturedArticleCard";
import Hero from "../components/Hero";
import { guideTopics } from "../data/navigation.js";
import {
  commercialGuideLabel,
  getAllContent,
  getContentRoute,
  getPublicDestinations,
  isPublishedMonetizedContent,
  sortCommercialContent,
  sortNewestContent,
} from "../lib/content.js";
import { createPageMetadata } from "../lib/seo.js";
import { siteConfig } from "../lib/site-config.js";

export const metadata = createPageMetadata({
  title: "Independent Travel Planning",
  description: siteConfig.description,
  pathname: "/",
  image: "/images/destinations/ireland-coast-placeholder.webp",
  imageAlt: "Illustrative green coastal landscape with a winding road",
});

function guideCard(entry, label = entry.city) {
  return {
    label,
    title: entry.title,
    description: entry.description,
    href: getContentRoute(entry),
  };
}

export default async function Home() {
  const [allContent, { countries }] = await Promise.all([getAllContent(), getPublicDestinations()]);
  const articles = sortNewestContent(allContent.filter((entry) =>
    entry.contentType === "article" && !entry.draft && !entry.noindex,
  ));
  const featured = articles.find((entry) => entry.featured);
  const monetizedGuides = sortCommercialContent(articles.filter(isPublishedMonetizedContent))
    .slice(0, 4)
    .map((entry) => guideCard(entry, commercialGuideLabel(entry)));
  const latest = articles.slice(0, 4).map((entry) => guideCard(entry));
  const topics = Object.entries(guideTopics).map(([key, title]) => ({
    key,
    title,
    articles: articles.filter((entry) => entry.topics.includes(key)).slice(0, 2),
  })).filter((topic) => topic.articles.length);
  const carFree = articles.find((entry) => entry.featured && entry.topics.includes("travel-without-a-car")) ||
    articles.find((entry) => entry.topics.includes("travel-without-a-car"));

  return (
    <main id="main-content" className="home-page" tabIndex={-1}>
      <Hero hasDestinations={countries.length > 0} exploreHref={monetizedGuides.length ? "#bookable-guides" : undefined} />
      {(countries.length > 0 || monetizedGuides.length > 0) && (
        <div className="section page-width home-directory">
          {countries.length > 0 && (
            <section id="destinations" aria-labelledby="destinations-title">
              <div className="section-heading section-heading--single">
                <h2 id="destinations-title">Destinations</h2>
              </div>
              <div className="destination-grid">
                {[...countries].sort((a, b) => a.country.localeCompare(b.country)).map((country) => (
                  <DestinationCard key={country.slug} destination={country} />
                ))}
              </div>
            </section>
          )}
          <CommercialGuideLinks articles={monetizedGuides} eyebrow="Plan & book" title="Trips and transfers"
            id="bookable-guides" placement="home_bookable_guides" />
        </div>
      )}
      {topics.length > 0 && (
        <section className="planning-section" id="planning" aria-labelledby="planning-title">
          <div className="page-width planning-section__layout">
            <div className="planning-section__intro"><h2 id="planning-title">What are you planning?</h2></div>
            <ul className="planning-list">
              {topics.map((topic) => (
                <li key={topic.key}>
                  <div>
                    <h3>{topic.title}</h3>
                    {topic.articles.map((entry) => (
                      <p key={getContentRoute(entry)}>
                        <Link className="topic-link" href={getContentRoute(entry)} prefetch={false}>{entry.title}</Link>
                      </p>
                    ))}
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}
      {latest.length > 0 && (
        <section className="section page-width" aria-labelledby="latest-title">
          <div className="section-heading section-heading--single">
            <h2 id="latest-title">Latest guides</h2>
          </div>
          <div className="compact-list">
            {latest.map((article, index) => <CompactArticleCard article={article} number={index + 1} key={article.href} />)}
          </div>
        </section>
      )}
      {featured && (
        <section className="section page-width" id="guides" aria-labelledby="guides-title">
          <div className="section-heading section-heading--single">
            <h2 id="guides-title">Featured guide</h2>
          </div>
          <FeaturedArticleCard article={{
            ...guideCard(featured), image: featured.heroImage, imageAlt: featured.heroAlt,
            imageIllustrative: featured.heroIllustrative,
          }} />
        </section>
      )}
      {carFree && (
        <section className="car-free page-width" aria-labelledby="car-free-title">
          <div className="car-free__image">
            <Image src="/images/articles/rail-journey-placeholder.webp" alt="Illustrative train journey with a map and cup beside the window" fill sizes="(min-width: 768px) 55vw, 100vw" />
            <span className="image-note">Illustrative image</span>
          </div>
          <div className="car-free__body">
            <h2 id="car-free-title">Travel without a car</h2>
            <p>Work out what to see on foot and which trips need a bus or train connection.</p>
            <Link className="text-link" href={getContentRoute(carFree)} data-analytics-cta="read_guide" data-analytics-location="car_free">
              {carFree.title} <span aria-hidden="true">→</span>
            </Link>
          </div>
        </section>
      )}
      <section className="about-section page-width" id="about" aria-labelledby="about-title">
        <div>
          <h2 id="about-title">About Path &amp; Roam</h2>
          <p>I write under the pen name Mara Vale. Here I bring together route research, practical comparisons and clearly identified firsthand notes. <Link href="/about">Read how I put these guides together</Link>.</p>
        </div>
      </section>
    </main>
  );
}
