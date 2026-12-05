"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";

import {
  OPEN_PREFERENCES_EVENT,
  readConsent,
  saveConsent,
  type ConsentState,
} from "@/lib/cookie-consent";

/**
 * The site's own cookie consent: banner + preferences modal.
 *
 * Mounted in the public-site layout only, so it never appears in /admin.
 * It renders nothing until it has mounted (consent lives in the browser,
 * so the first render can't know whether a choice already exists — and
 * rendering the banner server-side would flash it at visitors who have
 * already chosen).
 *
 * Behaviour:
 * - No saved consent -> banner shows. Accept all / Reject all save the
 *   choice and hide it at once; Customise opens the preferences modal.
 * - Closing the modal without saving returns to the banner (closing it
 *   is not a choice). When a choice already exists, closing it just
 *   closes it — the visitor changes their mind through "Cookie settings"
 *   in the footer, which opens this modal again.
 */
export default function CookieConsent() {
  const [mounted, setMounted] = useState(false);
  const [consent, setConsent] = useState<ConsentState | null>(null);
  const [bannerOpen, setBannerOpen] = useState(false);
  const [prefsOpen, setPrefsOpen] = useState(false);
  const [draftAnalytics, setDraftAnalytics] = useState(false);
  const [draftMarketing, setDraftMarketing] = useState(false);

  useEffect(() => {
    const saved = readConsent();
    setConsent(saved);
    if (!saved) setBannerOpen(true);
    setMounted(true);
  }, []);

  const openPreferences = useCallback(() => {
    const saved = readConsent();
    setDraftAnalytics(saved?.analytics ?? false);
    setDraftMarketing(saved?.marketing ?? false);
    setBannerOpen(false);
    setPrefsOpen(true);
  }, []);

  // "Cookie settings" in the footer asks for the modal from outside this
  // component (see lib/cookie-consent.ts).
  useEffect(() => {
    window.addEventListener(OPEN_PREFERENCES_EVENT, openPreferences);
    return () => window.removeEventListener(OPEN_PREFERENCES_EVENT, openPreferences);
  }, [openPreferences]);

  const closePreferences = useCallback(() => {
    setPrefsOpen(false);
    // No choice saved yet: closing the modal is not consent, so the
    // banner comes back. With a choice saved, it just closes.
    if (!readConsent()) setBannerOpen(true);
  }, []);

  useEffect(() => {
    if (!prefsOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") closePreferences();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [prefsOpen, closePreferences]);

  function choose(analytics: boolean, marketing: boolean) {
    const saved = saveConsent({ analytics, marketing });
    setConsent(saved);
    setBannerOpen(false);
    setPrefsOpen(false);
  }

  if (!mounted) return null;

  return (
    <>
      {bannerOpen && !prefsOpen && (
        <div
          className="cookie-banner is-visible"
          role="dialog"
          aria-live="polite"
          aria-label="Cookie consent"
        >
          <p className="cookie-banner__title">We use cookies</p>
          <p className="cookie-banner__text">
            We use cookies to keep the site working and to understand how
            it&rsquo;s used. Accept all for the full experience, or choose
            what you&rsquo;re happy with — you can change your mind any time
            from the footer.
          </p>
          <div className="cookie-banner__actions">
            <button
              type="button"
              className="cookie-banner__accept"
              onClick={() => choose(true, true)}
            >
              Accept all
            </button>
            <button
              type="button"
              className="cookie-banner__decline"
              onClick={() => choose(false, false)}
            >
              Reject all
            </button>
            <button
              type="button"
              className="cookie-banner__customise"
              onClick={openPreferences}
            >
              Customise
            </button>
          </div>
          <p className="cookie-banner__policy">
            Read the full{" "}
            <Link href="/cookie-policy" className="cookie-banner__link">
              Cookie Policy
            </Link>
            .
          </p>
        </div>
      )}

      {prefsOpen && (
        <div
          className="cookie-modal-overlay"
          role="presentation"
          onClick={(event) => {
            if (event.target === event.currentTarget) closePreferences();
          }}
        >
          <div
            className="cookie-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="cookie-preferences-title"
          >
            <div className="cookie-modal__head">
              <h2 id="cookie-preferences-title" className="cookie-modal__title">
                Cookie preferences
              </h2>
              <button
                type="button"
                className="cookie-modal__close"
                onClick={closePreferences}
                aria-label="Close cookie preferences"
              >
                ✕
              </button>
            </div>
            <p className="cookie-modal__intro">
              Choose which cookies Melted Mindz Records can use. Your choice
              is saved on this device for 12 months.
            </p>

            <div className="cookie-category">
              <div className="cookie-category__text">
                <p className="cookie-category__name">
                  Necessary <span className="cookie-category__tag">Always on</span>
                </p>
                <p className="cookie-category__desc">
                  Required for the site to work — security, page navigation,
                  and remembering the cookie choice you make here. These
                  can&rsquo;t be switched off.
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked="true"
                aria-label="Necessary cookies (always on)"
                className="cookie-switch"
                disabled
              >
                <span className="cookie-switch__knob" />
              </button>
            </div>

            <div className="cookie-category">
              <div className="cookie-category__text">
                <p className="cookie-category__name">Analytics</p>
                <p className="cookie-category__desc">
                  Helps us understand how visitors use the site — which pages
                  are viewed and how the site performs. Analytics only runs
                  when this is on.
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={draftAnalytics}
                aria-label="Analytics cookies"
                className="cookie-switch"
                data-on={draftAnalytics}
                onClick={() => setDraftAnalytics((v) => !v)}
              >
                <span className="cookie-switch__knob" />
              </button>
            </div>

            <div className="cookie-category">
              <div className="cookie-category__text">
                <p className="cookie-category__name">Marketing</p>
                <p className="cookie-category__desc">
                  Used to measure how our campaigns perform and to share
                  relevant news about artists, releases and events. Marketing
                  only runs when this is on.
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={draftMarketing}
                aria-label="Marketing cookies"
                className="cookie-switch"
                data-on={draftMarketing}
                onClick={() => setDraftMarketing((v) => !v)}
              >
                <span className="cookie-switch__knob" />
              </button>
            </div>

            <div className="cookie-modal__actions">
              <button
                type="button"
                className="cookie-banner__accept"
                onClick={() => choose(draftAnalytics, draftMarketing)}
              >
                Save preferences
              </button>
              <button
                type="button"
                className="cookie-banner__decline"
                onClick={() => choose(true, true)}
              >
                Accept all
              </button>
              <button
                type="button"
                className="cookie-banner__customise"
                onClick={() => choose(false, false)}
              >
                Reject all
              </button>
            </div>
            <p className="cookie-banner__policy">
              Read the full{" "}
              <Link href="/cookie-policy" className="cookie-banner__link">
                Cookie Policy
              </Link>
              .
            </p>
          </div>
        </div>
      )}
    </>
  );
}
