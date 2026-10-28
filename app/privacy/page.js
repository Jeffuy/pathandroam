import Link from "next/link";
import EditorialPage from "../../components/EditorialPage";
import { createPageMetadata } from "../../lib/seo.js";

export const metadata = createPageMetadata({
  title: "Privacy Policy",
  description: "Privacy information for Path & Roam.",
  pathname: "/privacy",
  noindex: true,
});

export default function PrivacyPage() {
  return (
    <EditorialPage
      eyebrow="Legal"
      title="Privacy policy"
      intro="This notice describes the main ways information may be handled on Path & Roam."
    >
      <section>
        <h2>Information you provide</h2>
        <p>
          Path &amp; Roam may receive information you choose to send by email, such as
          your email address and message. It should be used only to respond and manage
          the related correspondence.
        </p>
      </section>
      <section>
        <h2>Technical information</h2>
        <p>
          Hosting processes technical information needed to deliver and protect this
          website. Google Analytics is enabled by default on the production site
          and may set Analytics cookies. Google&apos;s advertising consent remains denied.
          Google Analytics measures visits
          and booking-link interactions, content engagement and page performance.
          Configured affiliate booking widgets load automatically. Travelpayouts
          Drive loads on every page for the site&apos;s affiliate integration. These providers
          may process device, browser, referral and interaction information.
        </p>
      </section>
      <section>
        <h2>Your choices</h2>
        <p>
          This site currently has no cookie banner or preference panel. You can
          block or remove cookies and other site storage through your browser settings.
          See the <Link href="/cookies">cookie policy</Link> for details and provider
          policies. Ordinary outbound booking links work independently of Analytics.
        </p>
      </section>
    </EditorialPage>
  );
}
