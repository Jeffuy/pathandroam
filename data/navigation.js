import { siteConfig } from "../lib/site-config.js";

export function getPrimaryNavigation({ hasDestinations, hasBookingGuides }) {
  return [
    ...(hasDestinations ? [{ label: "Destinations", href: "/#destinations" }] : []),
    ...(hasBookingGuides ? [{ label: "Plan & book", href: "/#bookable-guides", emphasis: true }] : []),
    { label: "About", href: "/about" },
  ];
}

export const footerPolicies = [
  { label: "Editorial Policy", href: "/editorial-policy" },
  ...(siteConfig.contactEmail ? [{ label: "Contact", href: "/contact" }] : []),
  { label: "Affiliate Disclosure", href: "/affiliate-disclosure" },
  { label: "Privacy", href: "/privacy" },
  { label: "Cookies", href: "/cookies" },
  { label: "Terms", href: "/terms" },
];

export const guideTopics = {
  "airport-transfers": "Airport transfers",
  "day-trips": "Day trips",
  "tours-and-tickets": "Tours and tickets",
  "where-to-stay": "Where to stay",
  "travel-without-a-car": "Travel without a car",
};
