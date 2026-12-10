import PracticalInfoBlock from "../PracticalInfoBlock";
import RelatedArticles from "../RelatedArticles";
import CommercialGuideLinks from "../CommercialGuideLinks";
import TableOfContents from "../TableOfContents";
import DestinationMasthead from "./DestinationMasthead";

export default function CityHubLayout({ city, children }) {
  return (
    <main id="main-content" className="hub-template city-template" tabIndex={-1}>
      <DestinationMasthead destination={city} category="City guide" />
      <div className="page-width hub-reading">
        <TableOfContents items={city.sections} title="Plan your visit" />
        <CommercialGuideLinks articles={city.commercialArticles} eyebrow="Plan & book" title="Trips & booking guides" id="city-booking-guides" placement="city_hub_bookable_guides" />
        <div className="hub-template__body">{children}</div>
        {city.practicalInfo?.length > 1 && <PracticalInfoBlock title="Planning snapshot" items={city.practicalInfo} />}
      </div>
      <div className="page-width"><RelatedArticles articles={city.relatedArticles} title="Detailed guides" /></div>
    </main>
  );
}
