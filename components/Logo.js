import Link from "next/link";

export default function Logo({ inverse = false }) {
  return (
    <Link
      className={`logo${inverse ? " logo--inverse" : ""}`}
      href="/"
      aria-label="Path & Roam home"
    >
      <svg className="logo__route" viewBox="0 0 30 18" fill="none" aria-hidden="true">
        <path d="M6 13h7l4-8h7" stroke="currentColor" strokeWidth="1.5" />
        <circle cx="5" cy="13" r="3" fill="var(--logo-ground)" stroke="currentColor" strokeWidth="1.5" />
        <circle cx="25" cy="5" r="3.5" fill="currentColor" />
      </svg>
      <span className="logo__wordmark">Path <span className="logo__ampersand">&amp;</span> Roam</span>
    </Link>
  );
}
