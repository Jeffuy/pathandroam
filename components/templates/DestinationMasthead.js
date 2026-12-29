import Image from "next/image";
import { getEditorialImage } from "../../data/editorial-images";
import Breadcrumbs from "../Breadcrumbs";
import ImageCaption from "../ImageCaption";

export default function DestinationMasthead({ destination, category }) {
  return (
    <header className="page-width hub-masthead">
      <div className="template-breadcrumbs"><Breadcrumbs items={destination.breadcrumbs} /></div>
      <div className="hub-hero">
        <div className="hub-hero__copy">
          <p className="eyebrow route-kicker">{category}</p>
          <h1 className={/\S{10}/u.test(destination.name) ? "hub-hero__long-name" : undefined}>
            {destination.name}
          </h1>
          <p>{destination.introduction}</p>
        </div>
        <figure className="hub-hero__figure">
          <div className="hub-hero__image">
            <Image src={destination.heroImage} alt={destination.heroAlt} fill
              sizes="(min-width: 760px) 57vw, 100vw" loading="eager" fetchPriority="high" />
          </div>
          <ImageCaption as="figcaption" details={getEditorialImage(destination.heroImage)} illustrative={destination.heroIllustrative} />
        </figure>
      </div>
    </header>
  );
}
