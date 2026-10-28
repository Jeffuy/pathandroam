"use client";

import { useEffect, useSyncExternalStore } from "react";
import { GoogleAnalytics as GoogleTag } from "@next/third-parties/google";
import { siteConfig } from "../../lib/site-config.js";
import { productionAnalyticsAllowed, setAnalyticsEnabled } from "../../lib/analytics.js";
import AffiliateClickTracker from "./AffiliateClickTracker";
import WebVitals from "./WebVitals";

const subscribe = () => () => {};

export default function GoogleAnalytics({ deployment, catalog }) {
  const allowed = useSyncExternalStore(subscribe, () => productionAnalyticsAllowed({
    deployment,
    href: window.location.href,
  }), () => false);
  const installed = allowed && /^G-[A-Z0-9]+$/.test(siteConfig.gaId);

  useEffect(() => {
    setAnalyticsEnabled(installed);
    return () => setAnalyticsEnabled(false);
  }, [installed]);

  if (!installed) return null;
  return (
    <>
      <GoogleTag gaId={siteConfig.gaId} />
      <AffiliateClickTracker catalog={catalog} />
      <WebVitals />
    </>
  );
}
