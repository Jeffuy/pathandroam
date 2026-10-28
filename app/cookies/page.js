import EditorialPage from "../../components/EditorialPage";
import { createPageMetadata } from "../../lib/seo.js";

export const metadata = createPageMetadata({
  title: "Cookie Policy",
  description: "Cookie information for Path & Roam.",
  pathname: "/cookies",
  noindex: true,
});

export default function CookiesPage() {
  return (
    <EditorialPage
      eyebrow="Legal"
      title="Cookie policy"
      intro="This notice explains how cookies and similar browser storage may be used."
    >
      <section>
        <h2>What we store</h2>
        <p>
          This site currently has no cookie banner or preference panel and does not
          save choices through the former cookie-preference system.
          Hosting infrastructure may also process information needed to deliver the site.
        </p>
        <p>
          Google Analytics is enabled by default on the production site and may set
          _ga cookies to measure visits, booking-link interactions, content engagement
          and page performance. Affiliate booking
          widgets use third-party technology for affiliate attribution
          and displaying booking options. Configured booking widgets load automatically.
          Google&apos;s advertising consent remains denied. Their providers may process device, referral
          and interaction information under their own privacy policies.
        </p>
        <p>
          Travelpayouts Drive loads automatically on every page through emrld.ltd
          for the site&apos;s affiliate integration, independently of Google Analytics.
        </p>
        <p>
          Provider information: <a href="https://policies.google.com/privacy">Google privacy policy</a>
          {" "}and <a href="https://www.travelpayouts.com/privacy">Travelpayouts privacy policy</a>.
        </p>
      </section>
      <section>
        <h2>Your controls</h2>
        <p>
          You can use browser settings to block or remove cookies and other site
          storage. Removing cookies alone does not stop them being set again on a
          later visit. This site currently provides no in-page controls to change
          Analytics or booking-widget preferences.
        </p>
        <p>
          Guides and ordinary outbound affiliate links work independently of Analytics.
          Following an external booking link takes you to another website, whose own
          privacy and cookie choices apply.
        </p>
      </section>
    </EditorialPage>
  );
}
