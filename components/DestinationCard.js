import Image from "next/image";
import Link from "next/link";
import { getEditorialImage } from "../data/editorial-images";
import { getContentRoute } from "../lib/content";
import ImageCaption from "./ImageCaption";

export default function DestinationCard({ destination }) {
  return (
    <article className="destination-card">
      <figure className="destination-card__figure">
        <div className="destination-card__image">
          <Image src={destination.heroImage} alt={destination.heroAlt} fill sizes="(min-width: 760px) 35vw, 100vw" />
        </div>
        <ImageCaption as="figcaption" details={getEditorialImage(destination.heroImage)} illustrative={destination.heroIllustrative} />
      </figure>
      <div className="destination-card__meta">
        <h3><Link href={getContentRoute(destination)} prefetch={false}>{destination.city || destination.country} <span aria-hidden="true">→</span></Link></h3>
      </div>
    </article>
  );
}
