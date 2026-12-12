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
      title="How I like to travel"
      intro="I write Path & Roam as Mara Vale. I enjoy planning a day around a walk, a train or a local bus, with time left to look around once I get there."
    >
      <section>
        <h2>Leave time for the place itself</h2>
        <p>
          A bus can leave you with an afternoon on the cliffs. A coach tour may
          get you there more easily and give you less time on foot. I’m interested
          in what each journey lets you do once you arrive. Start with the {" "}
          <Link href="/#destinations">destination guides</Link> to find a route that suits your trip.
        </p>
      </section>
      <section>
        <h2>Research and firsthand notes</h2>
        <p>
          For details that can change, I use the operator’s timetable or the
          attraction’s visitor information. When I describe a bus ride I took,
          the fare and crowding belong to that journey. Tour comparisons explain
          what you can expect from each route and what the operator includes. My {" "}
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
          Mara Vale is my pen name. You can find my guides together on the {" "}
          <Link href="/authors/mara-vale">Mara Vale author page</Link>.
        </p>
      </section>
    </EditorialPage>
  );
}
