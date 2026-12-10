import Link from "next/link";

export default function MobileNav({ navigation }) {
  return (
    <details className="mobile-nav">
      <summary aria-controls="mobile-navigation">
        <span className="mobile-nav__label">Menu</span>
        <span className="mobile-nav__icon" aria-hidden="true" />
      </summary>
      <nav id="mobile-navigation" aria-label="Mobile navigation">
        {navigation.map((item) => (
          <Link className={item.emphasis ? "mobile-nav__featured" : undefined} href={item.href} key={item.label}>
            {item.label}
          </Link>
        ))}
      </nav>
    </details>
  );
}
