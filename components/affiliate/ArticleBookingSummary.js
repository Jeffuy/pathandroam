import Image from "next/image";
import AffiliateDisclosure from "./AffiliateDisclosure";
import AffiliateLink from "./AffiliateLink";
import ImageCaption from "../ImageCaption";
import { affiliateContextLabel, affiliateProviderName } from "../../data/affiliates";
import { getEditorialImage } from "../../data/editorial-images";

export default function ArticleBookingSummary({ affiliates, intro, options }) {
  if (!affiliates?.length) return null;

  return (
    <aside className="article-booking-summary" aria-labelledby="booking-summary-title">
      <div>
        <h2 id="booking-summary-title">Booking options</h2>
        {intro && <p className="article-booking-summary__intro">{intro}</p>}
        <AffiliateDisclosure compact />
      </div>
      <div className="article-booking-summary__actions">
        {affiliates.map((entry, index) => {
          const option = options[entry.key];
          const image = getEditorialImage(option?.image);
          return (
            <div key={entry.key}>
              {option ? (
                <>
                  <h3>{option.title}</h3>
                  <p className="article-booking-summary__description">{option.description}</p>
                </>
              ) : <p>{affiliateContextLabel(entry.context)} · {affiliateProviderName(entry)}</p>}
              <AffiliateLink
                articleAffiliate={entry}
                className={`commercial-button${index ? " commercial-button--secondary" : ""}`}
                placement="article_top"
                position={index + 1}
              >
                {entry.label} <span aria-hidden="true">↗</span>
              </AffiliateLink>
              {option?.details && (
                <details>
                  <summary aria-label={`See more about ${option.title}`}>See more</summary>
                  <p>{option.details}</p>
                </details>
              )}
              {image && (
                <figure className="article-booking-summary__image">
                  <Image src={option.image} alt={image.alt} fill sizes="(min-width: 640px) 25vw, 100vw" />
                  <ImageCaption as="figcaption" details={image} />
                </figure>
              )}
            </div>
          );
        })}
      </div>
    </aside>
  );
}
