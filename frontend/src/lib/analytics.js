export const GA4_MEASUREMENT_ID = "G-T2VYJ2CK9M";
export const ANALYTICS_CONSENT_KEY = "id9_analytics_consent_v1";

const PRODUCTION_HOSTNAME = "id9-agency-website.vercel.app";
const VERCEL_PREVIEW_PREFIX = "id9-agency-website-";
const VERCEL_SUFFIX = ".vercel.app";

export function getAnalyticsEnvironment() {
  if (typeof window === "undefined") return "unknown";
  const { hostname } = window.location;

  if (hostname === PRODUCTION_HOSTNAME) return "production";
  if (hostname.startsWith(VERCEL_PREVIEW_PREFIX) && hostname.endsWith(VERCEL_SUFFIX)) return "preview";
  return "other";
}

export function isAnalyticsEnvironmentAllowed() {
  return ["production", "preview"].includes(getAnalyticsEnvironment());
}

export function isAnalyticsRouteAllowed(pathname) {
  const path = pathname ?? (typeof window !== "undefined" ? window.location.pathname : "");
  return path !== "/admin" && !path.startsWith("/admin/");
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
  if (!isAnalyticsEnvironmentAllowed() || !isAnalyticsRouteAllowed() || getAnalyticsConsent() !== "granted") return;
  if (typeof window.gtag !== "function") return;
  window.gtag("event", eventName, {
    ...parameters,
    environment: getAnalyticsEnvironment(),
  });
}
