// Runs in the root layout before hydration and before the single Google tag.
// Analytics is enabled by default at the owner's request; advertising stays denied.
export const googleConsentBootstrap = `
window.dataLayer = window.dataLayer || [];
window.gtag = function(){window.dataLayer.push(arguments);};
window.gtag('consent', 'default', {
  analytics_storage: 'granted',
  ad_storage: 'denied',
  ad_user_data: 'denied',
  ad_personalization: 'denied'
});
var analyticsReferrer = '';
try { analyticsReferrer = new URL(document.referrer).origin; } catch {}
window.gtag('set', {page_referrer: analyticsReferrer, allow_google_signals: false, allow_ad_personalization_signals: false});
`;
