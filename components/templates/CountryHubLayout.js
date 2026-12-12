import DestinationCard from "../DestinationCard";
import RelatedArticles from "../RelatedArticles";
import CommercialGuideLinks from "../CommercialGuideLinks";
import TableOfContents from "../TableOfContents";
import DestinationMasthead from "./DestinationMasthead";

export default function CountryHubLayout({ country, children }) {
  return (
    <main id="main-content" className="hub-template" tabIndex={-1}>
      <DestinationMasthead destination={country} category="Country guide" />
      <div className="page-width home-directory hub-directory">
        {country.destinations.length > 0 && (
          <section aria-labelledby="country-destinations">
            <div className="section-heading section-heading--single">
              <h2 id="country-destinations">Destinations in {country.name}</h2>
            </div>
            <div className="destination-grid">
              {country.destinations.map((destination) => <DestinationCard key={destination.slug} destination={destination} />)}
            </div>
          </section>
        )}
        <CommercialGuideLinks articles={country.commercialArticles} eyebrow="Plan & book" title="Journeys and day trips"
          id="country-booking-guides" placement="country_hub_bookable_guides" />
      </div>
      <div className="page-width hub-reading">
        <TableOfContents items={country.sections} title="Plan your visit" />
        <div className="hub-template__body">{children}</div>
      </div>
      <div className="page-width"><RelatedArticles articles={country.relatedArticles} title="Detailed guides" /></div>
    </main>
  );
}
