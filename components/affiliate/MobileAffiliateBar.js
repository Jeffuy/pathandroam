"use client";

import { useEffect, useState } from "react";
import AffiliateLink from "./AffiliateLink";

export default function MobileAffiliateBar({ affiliate }) {
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const primaryCta = document.querySelector('[data-affiliate-placement="article_top"][data-affiliate-position="1"]');
    const endSentinel = document.querySelector(".mobile-affiliate-end-sentinel");
    if (!primaryCta || !endSentinel) return undefined;

    const mobile = window.matchMedia("(width < 64rem)");
    let frame = 0;
    function scheduleVisibility() {
      if (frame) return;
      frame = window.requestAnimationFrame(() => {
        frame = 0;
        setIsVisible(
          mobile.matches &&
          primaryCta.getBoundingClientRect().bottom <= 0 &&
          endSentinel.getBoundingClientRect().top > window.innerHeight * 1.2,
        );
      });
    }

    scheduleVisibility();
    window.addEventListener("scroll", scheduleVisibility, { passive: true });
    window.addEventListener("resize", scheduleVisibility);
    return () => {
      window.removeEventListener("scroll", scheduleVisibility);
      window.removeEventListener("resize", scheduleVisibility);
      window.cancelAnimationFrame(frame);
    };
  }, [affiliate.key]);

  return (
    <aside
      className={`mobile-affiliate-bar${isVisible ? " is-visible" : ""}`}
      aria-label="Booking option"
      hidden={!isVisible}
    >
      <AffiliateLink articleAffiliate={affiliate} placement="article_mobile_sticky" position={1}>
        {affiliate.label} <span aria-hidden="true">↗</span>
      </AffiliateLink>
    </aside>
  );
}
