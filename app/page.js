import Image from "next/image";
import Link from "next/link";
import CommercialGuideLinks from "../components/CommercialGuideLinks";
import CompactArticleCard from "../components/CompactArticleCard";
import DestinationCard from "../components/DestinationCard";
import FeaturedArticleCard from "../components/FeaturedArticleCard";
import Hero from "../components/Hero";
import { createPageMetadata } from "../lib/seo.js";
import { getAllContent, getContentRoute, isPublishedMonetizedContent, sortCommercialContent } from "../lib/content.js";

export const metadata = createPageMetadata({
  title: "Limerick & Ireland Travel Planning",
  description: "I bring together Limerick walking routes, Shannon Airport transport and day-trip comparisons to help you plan Ireland without a car.",
  pathname: "/",
  image: "/images/destinations/ireland-coast-placeholder.webp",
  imageAlt: "Illustrative green coastal landscape with a winding road",
});

const destinations = [{ name: "Ireland", image: "/images/destinations/ireland-coast-placeholder.webp", active: true, href: "/ireland" }];

function opportunityLabel(entry) {
  const context = entry.affiliateLinks?.[0]?.context || entry.affiliateWidgets?.[0]?.context || "";
  if (context.includes("tour") || context === "private-day-trip") return "Tour";
  if (context.includes("ticket")) return "Tickets";
  if (context.includes("transfer") || context === "transport") return "Transfer";
  if (context === "accommodation") return "Accommodation";
  return "Booking guide";
}

export default async function Home() {
  const allContent = await getAllContent();
  const featured = allContent.find((entry) => entry.slug === "limerick-without-a-car" && !entry.draft && !entry.noindex);
  const monetizedGuides = sortCommercialContent(allContent
    .filter((entry) => entry.contentType === "article" && entry.citySlug === "limerick" && isPublishedMonetizedContent(entry)))
    .slice(0, 4)
    .map((entry) => ({ label: opportunityLabel(entry), title: entry.title, description: entry.description, href: getContentRoute(entry) }));
  const latest = allContent
    .filter((entry) => entry.contentType === "article" && !entry.draft && !entry.noindex)
    .sort((a, b) => String(b.publishedAt).localeCompare(String(a.publishedAt)) || a.title.localeCompare(b.title))
    .slice(0, 4)
    .map((entry) => ({ label: entry.city || "Travel guide", title: entry.title, description: entry.description, href: getContentRoute(entry) }));

  return (
    <>
    <main id="main-content" tabIndex={-1}>
      <Hero />
      <div className="section page-width home-bookable-guides">
        <CommercialGuideLinks articles={monetizedGuides} eyebrow="Plan & book" title="Trips you can plan from Limerick" id="bookable-guides" placement="home_bookable_guides" />
      </div>
      <section className="section page-width" id="destinations" aria-labelledby="destinations-title">
        <div className="section-heading"><div><p className="eyebrow">Start here</p><h2 id="destinations-title">Ireland, starting with Limerick</h2></div><p>My Ireland guides focus on Limerick and the trips you can plan from there.</p></div>
        <div className="destination-grid">{destinations.map((destination) => <DestinationCard destination={destination} key={destination.name} />)}</div>
      </section>
      {featured && <section className="section page-width" id="guides" aria-labelledby="guides-title">
        <div className="section-heading section-heading--single"><div><p className="eyebrow">Getting around</p><h2 id="guides-title">Start with the car-free guide</h2></div></div>
        <FeaturedArticleCard article={{ label: "Limerick", title: featured.title, description: featured.description, image: featured.heroImage, imageAlt: featured.heroAlt, href: getContentRoute(featured) }} />
      </section>}
      <section className="planning-section" id="planning" aria-labelledby="planning-title">
        <div className="page-width planning-section__layout"><div className="planning-section__intro"><p className="eyebrow eyebrow--light">How I plan</p><h2 id="planning-title">Work out the route first.</h2></div><ol className="planning-list"><li><span>01</span><div><h3>Start with arrival</h3><p>Check how to get from Shannon Airport to your base in Limerick.</p></div></li><li><span>02</span><div><h3>Check the way back</h3><p>I would check the return connection before committing to a day trip.</p></div></li><li><span>03</span><div><h3>Compare the options</h3><p>Weigh the bus against a tour or transfer, including time and flexibility.</p></div></li></ol></div>
      </section>
      <section className="section page-width" aria-labelledby="latest-title">
        <div className="section-heading section-heading--single"><div><p className="eyebrow">Recently published</p><h2 id="latest-title">Latest guides</h2></div></div>
        <div className="compact-list">{latest.map((article, index) => <CompactArticleCard article={article} number={index + 1} key={article.title} />)}</div>
      </section>
      <section className="car-free page-width" aria-labelledby="car-free-title">
        <div className="car-free__image"><Image src="/images/articles/rail-journey-placeholder.webp" alt="Illustrative train journey with a map and cup beside the window" fill sizes="(min-width: 768px) 55vw, 100vw" /><span className="image-note">Illustrative image</span></div>
        <div className="car-free__body"><p className="eyebrow">Travel without a car</p><h2 id="car-free-title">Walk the city. Plan the longer trips.</h2><p>The centre and a day trip need different plans. I separate the walks you can fit around your day from journeys where a bus connection decides the schedule.</p><Link className="text-link" href="/ireland/limerick/limerick-without-a-car" data-analytics-cta="read_guide" data-analytics-location="car_free">Read the Limerick guide <span aria-hidden="true">→</span></Link></div>
      </section>
      <section className="about-section page-width" id="about" aria-labelledby="about-title"><p className="about-section__mark" aria-hidden="true">P&amp;R</p><div><p className="eyebrow">About Path &amp; Roam</p><h2 id="about-title">The details I would want before leaving.</h2><p>I write under the pen name Mara Vale. Here I bring together route research, practical comparisons and clearly identified firsthand notes. <Link href="/about">Read how I put these guides together</Link>.</p></div></section>
    </main>
    </>
  );
}
