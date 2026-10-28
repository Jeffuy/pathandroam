import Link from "next/link";
import EditorialPage from "../../components/EditorialPage";
import { createPageMetadata } from "../../lib/seo.js";

export const metadata = createPageMetadata({
  title: "About",
  description: "I write Path & Roam under the pen name Mara Vale. Here is how I research practical routes, use firsthand notes and keep affiliate links transparent.",
  pathname: "/about",
});

export default function AboutPage() {
  return (
    <EditorialPage
      eyebrow="About Path & Roam"
      title="Why I put these guides together"
      intro="I write Path & Roam under the pen name Mara Vale, with a focus on Limerick, getting around without a car and choosing day trips that fit."
    >
      <section>
        <h2>The questions I start with</h2>
        <p>
          How do I get there? What happens if I miss the connection? Is a tour worth
          the loss of flexibility? Those are the questions I try to answer before
          adding a booking option. Start with the <Link href="/ireland/limerick">Limerick guide</Link> or
          the <Link href="/ireland">Ireland planning overview</Link> to find a route that suits your trip.
        </p>
      </section>
      <section>
        <h2>Research and firsthand notes</h2>
        <p>
          I use official timetables, attraction information and provider listings for
          details that can change. I distinguish that research from confirmed firsthand
          observations. A comparison of tours does not mean I took those tours, and a
          past bus journey cannot guarantee the same timetable today. My {" "}
          <Link href="/editorial-policy">editorial policy</Link> explains the approach.
        </p>
      </section>
      <section>
        <h2>How the site is funded</h2>
        <p>
          Some guides include affiliate links. Path &amp; Roam may earn a
          commission from a qualifying booking or purchase, at no extra cost to the reader.
          I keep the practical information useful even if you never book anything,
          and affiliate relationships do not determine my conclusions. See the {" "}
          <Link href="/affiliate-disclosure">affiliate disclosure</Link>.
        </p>
      </section>
      <section>
        <h2>The byline</h2>
        <p>
          Mara Vale is an editorial pen name, not a separate traveller persona or
          a claim to experience I have not documented. You can find the guides and
          more about the byline on the {" "}
          <Link href="/authors/mara-vale">Mara Vale author page</Link>.
        </p>
      </section>
    </EditorialPage>
  );
}
