import Link from "next/link";
import Logo from "./Logo";
import { footerPolicies } from "../data/navigation";

export default function Footer({ navigation }) {
  return (
    <footer className="site-footer">
      <div className="site-footer__top page-width">
        <div>
          <Logo inverse />
          <p>See more. Plan smarter.</p>
        </div>
        <nav aria-label="Footer navigation">
          {[...navigation, ...footerPolicies].map((item) => (
            <Link href={item.href} prefetch={false} key={item.label}>{item.label}</Link>
          ))}
        </nav>
      </div>
      <div className="site-footer__base page-width">
        <p>Independent travel guides by Mara Vale.</p>
        <p>© {new Date().getFullYear()} Path &amp; Roam</p>
      </div>
    </footer>
  );
}
