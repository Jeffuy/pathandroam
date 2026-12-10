import Image from "next/image";
import Link from "next/link";
import { getEditorialImage } from "../data/editorial-images";
import { getContentRoute } from "../lib/content";
import ImageCaption from "./ImageCaption";

export default function DestinationCard({ country }) {
  return (
    <article className="destination-card">
      <div className="destination-card__image">
        <Image
          src={country.heroImage}
          alt={country.heroAlt}
          fill
          sizes="(min-width: 1024px) 16vw, (min-width: 640px) 33vw, 75vw"
        />
        <ImageCaption details={getEditorialImage(country.heroImage)} illustrative={country.heroIllustrative} />
      </div>
      <div className="destination-card__meta">
        <h3><Link href={getContentRoute(country)} prefetch={false}>{country.country}</Link></h3>
        <span aria-hidden="true">↗</span>
      </div>
    </article>
  );
}
