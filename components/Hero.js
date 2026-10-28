import Image from "next/image";

export default function Hero() {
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
        <h1 id="hero-title">Plan Limerick<br />without a car.</h1>
        <p className="hero__intro">
          I put the bus connections, walking routes and day-trip choices in one
          place, so you can work out what fits before you book.
        </p>
        <a className="text-link text-link--light" href="#bookable-guides" data-analytics-cta="explore_bookable_trips" data-analytics-location="hero">
          Explore bookable trips <span aria-hidden="true">→</span>
        </a>
      </div>
    </section>
  );
}
