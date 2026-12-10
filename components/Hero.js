import Image from "next/image";

export default function Hero({ hasDestinations, exploreHref }) {
  return (
    <section className="hero page-width" aria-labelledby="hero-title">
      <div className="hero__content">
        <p className="eyebrow route-kicker">See more. Plan smarter.</p>
        <h1 id="hero-title">Explore more.<br />Travel independently.</h1>
        <p className="hero__intro">
          Find your way from the airport, compare day trips and plan what you
          can see without a car.
        </p>
        <div className="hero__links">
          {hasDestinations && <a className="text-link" href="#destinations">Explore destinations <span aria-hidden="true">→</span></a>}
          {exploreHref && (
            <a className="text-link" href={exploreHref} data-analytics-cta="explore_bookable_trips" data-analytics-location="hero">
              Booking guides <span aria-hidden="true">→</span>
            </a>
          )}
        </div>
      </div>
      <figure className="hero__figure">
        <div className="hero__image">
          <Image
            src="/images/destinations/ireland-coast-placeholder.webp"
            alt="Illustrative view of a winding road through a green coastal landscape"
            fill
            loading="eager"
            fetchPriority="high"
            sizes="(min-width: 760px) 51vw, 100vw"
          />
        </div>
        <figcaption className="image-note">Illustrative image</figcaption>
      </figure>
    </section>
  );
}
