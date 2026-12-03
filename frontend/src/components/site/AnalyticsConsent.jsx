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

  const isFrench = lang === "fr";

  const choose = (value) => {
    saveAnalyticsConsent(value);
    setOpen(false);
  };

  if (!isAnalyticsRouteAllowed(location.pathname)) return null;

  return (
    <>
      {open && (
        <section
          aria-label={isFrench ? "Préférences de confidentialité" : "Privacy preferences"}
          className="fixed inset-x-3 bottom-24 z-[100] mx-auto max-w-3xl rounded-2xl border border-white/15 bg-[#111014] p-5 shadow-2xl sm:inset-x-6 sm:bottom-6 sm:p-6"
          role="dialog"
          aria-live="polite"
        >
          <p className="font-display text-lg font-semibold text-white">
            {isFrench ? "Préférences de confidentialité" : "Privacy preferences"}
          </p>
          <p className="mt-2 max-w-2xl font-inter text-sm leading-relaxed text-white/70">
            {isFrench
              ? "Avec votre accord, Google Analytics mesure l’audience de ce site. Aucun champ du formulaire de contact n’est transmis à Google Analytics. Vous pouvez refuser et modifier votre choix à tout moment."
              : "With your permission, Google Analytics measures this website’s audience. Contact form fields are never sent to Google Analytics. You can decline and change your choice at any time."}
          </p>
          <div className="mt-4 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => choose("granted")}
              className="min-h-11 rounded-full bg-orange_impact px-5 py-2.5 font-ui text-sm font-semibold text-ink-900 hover:bg-gold_light"
            >
              {isFrench ? "Accepter les statistiques" : "Accept analytics"}
            </button>
            <button
              type="button"
              onClick={() => choose("denied")}
              className="min-h-11 rounded-full border border-white/25 px-5 py-2.5 font-ui text-sm text-white hover:bg-white/10"
            >
              {isFrench ? "Refuser" : "Decline"}
            </button>
          </div>
        </section>
      )}

      {!open && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="fixed bottom-20 left-3 z-[90] rounded-full border border-white/20 bg-[#111014]/90 px-3 py-2 font-ui text-xs text-white/75 shadow-lg backdrop-blur hover:text-white sm:bottom-5 sm:left-5"
          aria-label={isFrench ? "Modifier les préférences de confidentialité" : "Change privacy preferences"}
        >
          {isFrench ? "Confidentialité" : "Privacy settings"}
        </button>
      )}
    </>
  );
}
