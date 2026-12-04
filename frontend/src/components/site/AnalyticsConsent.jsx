import { useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import { useI18n } from "@/lib/i18n";
import {
  ANALYTICS_CONSENT_KEY,
  GA4_MEASUREMENT_ID,
  getAnalyticsConsent,
  isAnalyticsEnvironmentAllowed,
  isAnalyticsRouteAllowed,
  saveAnalyticsConsent,
  trackAnalyticsEvent,
} from "@/lib/analytics";

function initializeGoogleAnalytics() {
  if (!isAnalyticsEnvironmentAllowed() || !isAnalyticsRouteAllowed() || getAnalyticsConsent() !== "granted") return false;
  if (window.__id9Ga4Initialized) {
    window.gtag("consent", "update", { analytics_storage: "granted" });
    return true;
  }

  window.dataLayer = window.dataLayer || [];
  window.gtag = window.gtag || function gtag() {
    window.dataLayer.push(arguments);
  };

  window.gtag("consent", "default", {
    analytics_storage: "denied",
    ad_storage: "denied",
    ad_user_data: "denied",
    ad_personalization: "denied",
  });
  window.gtag("consent", "update", { analytics_storage: "granted" });
  window.gtag("js", new Date());
  window.gtag("config", GA4_MEASUREMENT_ID, {
    send_page_view: false,
    allow_google_signals: false,
    allow_ad_personalization_signals: false,
  });

  if (!document.getElementById("id9-ga4-script")) {
    const script = document.createElement("script");
    script.id = "id9-ga4-script";
    script.async = true;
    script.src = `https://www.googletagmanager.com/gtag/js?id=${GA4_MEASUREMENT_ID}`;
    document.head.appendChild(script);
  }

  window.__id9Ga4Initialized = true;
  return true;
}

export function AnalyticsTracker() {
  const location = useLocation();
  const [enabled, setEnabled] = useState(false);
  const lastPageView = useRef("");

  useEffect(() => {
    const syncConsent = () => {
      const allowed = isAnalyticsEnvironmentAllowed() && isAnalyticsRouteAllowed(location.pathname);
      const initialized = allowed && initializeGoogleAnalytics();
      setEnabled(Boolean(initialized));
      if (!initialized && typeof window.gtag === "function") {
        window.gtag("consent", "update", { analytics_storage: "denied" });
      }
    };

    syncConsent();
    window.addEventListener("id9:analytics-consent-updated", syncConsent);
    return () => window.removeEventListener("id9:analytics-consent-updated", syncConsent);
  }, [location.pathname]);

  useEffect(() => {
    if (!enabled || !isAnalyticsEnvironmentAllowed() || !isAnalyticsRouteAllowed(location.pathname)) return;
    const trackedPath = location.pathname;
    if (lastPageView.current === trackedPath) return;
    lastPageView.current = trackedPath;

    trackAnalyticsEvent("page_view", {
      page_title: document.title,
      page_location: `${window.location.origin}${trackedPath}`,
      page_path: trackedPath,
      page_type: "public",
    });
  }, [enabled, location.pathname]);

  useEffect(() => {
    if (!enabled || !isAnalyticsEnvironmentAllowed() || !isAnalyticsRouteAllowed(location.pathname)) return undefined;

    const handleClick = (event) => {
      const anchor = event.target?.closest?.("a[href]");
      if (!anchor) return;
      const href = anchor.getAttribute("href") || "";
      if (href.startsWith("https://wa.me/")) {
        trackAnalyticsEvent("whatsapp_click", { link_type: "whatsapp" });
      } else if (href.startsWith("mailto:")) {
        trackAnalyticsEvent("email_click", { link_type: "email" });
      }
    };

    document.addEventListener("click", handleClick, true);
    return () => document.removeEventListener("click", handleClick, true);
  }, [enabled, location.pathname]);

  return null;
}

export default function AnalyticsConsent() {
  const { lang } = useI18n();
  const location = useLocation();
  const [open, setOpen] = useState(() => {
    try {
      return !window.localStorage.getItem(ANALYTICS_CONSENT_KEY);
    } catch {
      return true;
    }
  });
  const [customizing, setCustomizing] = useState(false);
  const [analyticsEnabled, setAnalyticsEnabled] = useState(() => getAnalyticsConsent() === "granted");

  const isFrench = lang === "fr";

  const choose = (value) => {
    saveAnalyticsConsent(value);
    setAnalyticsEnabled(value === "granted");
    setCustomizing(false);
    setOpen(false);
  };

  const openPreferences = () => {
    setAnalyticsEnabled(getAnalyticsConsent() === "granted");
    setCustomizing(false);
    setOpen(true);
  };

  if (!isAnalyticsRouteAllowed(location.pathname)) return null;

  return (
    <>
      {open && (
        <aside
          aria-label={isFrench ? "Préférences de confidentialité" : "Privacy preferences"}
          className="fixed inset-x-3 bottom-20 z-[100] mx-auto max-w-2xl rounded-xl border border-white/10 bg-[#111014]/95 p-4 shadow-xl shadow-black/20 backdrop-blur-xl sm:inset-x-6 sm:bottom-5 sm:p-5"
          role="region"
        >
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <p className="font-display text-sm font-semibold tracking-wide text-white">
                {isFrench ? "Votre confidentialité" : "Your privacy"}
              </p>
              <p className="mt-1.5 max-w-xl font-inter text-xs leading-relaxed text-white/65 sm:text-sm">
                {isFrench
                  ? "ID9 utilise des statistiques d’audience pour améliorer le site. Aucun contenu de formulaire n’est transmis à Google Analytics."
                  : "ID9 uses audience analytics to improve the website. No form content is sent to Google Analytics."}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="shrink-0 rounded-full p-1 text-white/45 transition hover:bg-white/10 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
              aria-label={isFrench ? "Fermer" : "Close"}
            >
              <span aria-hidden="true">×</span>
            </button>
          </div>

          {customizing && (
            <div className="mt-3 rounded-lg border border-white/10 bg-white/[0.04] p-3">
              <label className="flex cursor-pointer items-start gap-3 text-xs text-white/80 sm:text-sm">
                <input
                  type="checkbox"
                  checked={analyticsEnabled}
                  onChange={(event) => setAnalyticsEnabled(event.target.checked)}
                  className="mt-0.5 h-4 w-4 accent-orange-500"
                />
                <span>
                  <span className="block font-medium text-white">
                    {isFrench ? "Statistiques d’audience" : "Audience analytics"}
                  </span>
                  <span className="mt-0.5 block leading-relaxed text-white/55">
                    {isFrench
                      ? "Autoriser Google Analytics à mesurer la fréquentation et l’utilisation des pages publiques."
                      : "Allow Google Analytics to measure visits and usage of public pages."}
                  </span>
                </span>
              </label>
            </div>
          )}

          <div className="mt-3 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => choose("granted")}
              className="min-h-9 rounded-full bg-orange_impact px-4 py-2 font-ui text-xs font-semibold text-ink-900 transition hover:bg-gold_light focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              {isFrench ? "Accepter" : "Accept"}
            </button>
            <button
              type="button"
              onClick={() => choose("denied")}
              className="min-h-9 rounded-full border border-white/20 px-4 py-2 font-ui text-xs text-white/80 transition hover:border-white/40 hover:bg-white/[0.06] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              {isFrench ? "Refuser" : "Decline"}
            </button>
            {customizing ? (
              <button
                type="button"
                onClick={() => choose(analyticsEnabled ? "granted" : "denied")}
                className="min-h-9 rounded-full px-3 py-2 font-ui text-xs font-medium text-white/80 underline decoration-white/30 underline-offset-4 transition hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
              >
                {isFrench ? "Enregistrer" : "Save preferences"}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setCustomizing(true)}
                className="min-h-9 rounded-full px-3 py-2 font-ui text-xs text-white/65 underline decoration-white/25 underline-offset-4 transition hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
              >
                {isFrench ? "Personnaliser" : "Customize"}
              </button>
            )}
          </div>
        </aside>
      )}

      {!open && (
        <button
          type="button"
          onClick={openPreferences}
          className="fixed bottom-20 left-3 z-[90] rounded-full border border-white/10 bg-[#111014]/75 px-3 py-1.5 font-ui text-[11px] text-white/55 shadow-md backdrop-blur-lg transition hover:border-white/25 hover:text-white/90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white sm:bottom-5 sm:left-5"
          aria-label={isFrench ? "Modifier les préférences de confidentialité" : "Change privacy preferences"}
        >
          {isFrench ? "Confidentialité" : "Privacy"}
        </button>
      )}
    </>
  );
}
