import Image from "next/image";

export default function Hero({ exploreHref }) {
  return (
    <section className="hero" aria-labelledby="hero-title">
      <div className="hero__image">
        <Image
          src="/images/destinations/ireland-coast-placeholder.webp"
          alt="Illustrative view of a winding road through a green coastal landscape"
          fill
          loading="eager"
          fetchPriority="high"
          sizes="100vw"
        />
        <span className="image-note">Illustrative image</span>
      </div>
      <div className="hero__content page-width">
        <p className="eyebrow eyebrow--light">See more. Plan smarter.</p>
        <h1 id="hero-title">Explore more.<br />Travel independently.</h1>
        <p className="hero__intro">
          Find your way from the airport, compare day trips and plan what you
          can see without a car.
        </p>
        {exploreHref && <a className="text-link text-link--light" href={exploreHref} data-analytics-cta="explore_bookable_trips" data-analytics-location="hero">
          Explore bookable trips <span aria-hidden="true">→</span>
        </a>}
      </div>
    </section>
  );
}
