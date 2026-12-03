export const GA4_MEASUREMENT_ID = "G-16472299190";
export const ANALYTICS_CONSENT_KEY = "id9_analytics_consent_v1";
const PRODUCTION_HOSTNAME = "id9-agency-website.vercel.app";

export function isProductionSite() {
  return typeof window !== "undefined" && window.location.hostname === PRODUCTION_HOSTNAME;
}

export function getAnalyticsConsent() {
  if (typeof window === "undefined") return "denied";
  try {
    return window.localStorage.getItem(ANALYTICS_CONSENT_KEY) === "granted" ? "granted" : "denied";
  } catch {
    return "denied";
  }
}

export function saveAnalyticsConsent(value) {
  if (typeof window === "undefined") return;
  const consent = value === "granted" ? "granted" : "denied";
  try {
    window.localStorage.setItem(ANALYTICS_CONSENT_KEY, consent);
  } catch {
    // If storage is unavailable, keep analytics disabled for this session.
    if (consent === "granted") return;
  }
  window.dispatchEvent(new CustomEvent("id9:analytics-consent-updated", { detail: consent }));
}

export function trackAnalyticsEvent(eventName, parameters = {}) {
  if (!isProductionSite() || getAnalyticsConsent() !== "granted") return;
  if (typeof window.gtag !== "function") return;
  window.gtag("event", eventName, parameters);
}
