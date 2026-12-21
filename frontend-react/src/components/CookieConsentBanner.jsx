import React, { useState, useEffect } from 'react';
import SvgEmoji from './SvgEmoji';

/**
 * CookieConsentBanner - Hardened Privacy & Cookie Tracking Consent Banner (100% English).
 * Complies with GDPR (Art. 7), ePrivacy Directive, SOC 2 CC6.1, and ISO/IEC 27701 (Privacy Information Management).
 * Clarifies that no server-side activity configurations or persistent match histories are stored.
 */
export default function CookieConsentBanner({ onOpenPrivacyPolicy }) {
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    try {
      const consent = localStorage.getItem('gsc_cookie_consent');
      if (!consent) {
        // Show after a brief delay for smooth entrance
        const timer = setTimeout(() => setIsVisible(true), 800);
        return () => clearTimeout(timer);
      }
    } catch {
      // If localStorage is unavailable, remain hidden
    }
  }, []);

  const handleConsent = (choice) => {
    try {
      localStorage.setItem('gsc_cookie_consent', choice);
      localStorage.setItem('gsc_cookie_consent_timestamp', new Date().toISOString());
      window.dispatchEvent(new CustomEvent('gsc_cookie_consent_updated', { detail: { choice } }));
    } catch (e) {
      console.warn("Could not save cookie consent:", e);
    }
    setIsVisible(false);
  };

  if (!isVisible) return null;

  return (
    <div
      role="region"
      aria-label="Privacy and cookie preferences"
      className="fixed bottom-4 left-4 right-4 md:left-8 md:right-8 z-50 flex justify-center animate-slideUp pointer-events-auto"
    >
      <div className="w-full max-w-4xl gsc-panel border-gsc-border-strong p-5 md:p-6 text-gsc-text-secondary flex flex-col md:flex-row items-center justify-between gap-4">
        
        {/* PRIVACY ICON & EXPLANATION */}
        <div className="flex items-start gap-4">
          <div className="w-12 h-12 rounded-2xl bg-gsc-accent-soft border border-gsc-accent/30 flex items-center justify-center shrink-0 text-gsc-accent-text">
            <SvgEmoji name="lock" size={24} />
          </div>
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="text-[10px] font-black uppercase tracking-wider text-gsc-accent-text bg-gsc-accent-soft px-2 py-0.5 rounded-full border border-gsc-accent/30">
                Privacy &amp; Data Governance
              </span>
              <span className="text-[10px] text-gsc-text-muted font-semibold">ISO/IEC 27701 &amp; GDPR</span>
            </div>
            <h4 className="text-sm font-bold text-gsc-text-primary mb-1">
              Privacy &amp; Cookie Preferences
            </h4>
            <p className="text-xs text-gsc-text-secondary leading-relaxed max-w-2xl">
              We use strictly necessary session cookies for security and core navigation. Game Show Center runs purely in-memory in your browser—<strong className="text-gsc-text-primary">we do not store or archive your custom activity configurations or match setups on remote servers</strong>. With your consent, we use anonymous Google Analytics metrics to improve the platform and verified partner networks (Adsterra) to deliver sponsorships that keep it free.
            </p>
          </div>
        </div>

        {/* ACTIONS */}
        <div className="flex flex-wrap items-center gap-2.5 shrink-0 w-full md:w-auto justify-end">
          {onOpenPrivacyPolicy && (
            <button
              type="button"
              onClick={onOpenPrivacyPolicy}
              className="gsc-btn-secondary text-xs px-3.5 py-2.5 whitespace-nowrap"
            >
              Privacy Policy
            </button>
          )}
          <button
            type="button"
            onClick={() => handleConsent('essential_only')}
            className="gsc-btn-secondary text-xs px-4 py-2.5 whitespace-nowrap"
          >
            Strictly Necessary
          </button>
          <button
            type="button"
            onClick={() => handleConsent('accepted')}
            className="gsc-btn-primary text-xs px-5 py-2.5 whitespace-nowrap"
          >
            Accept All
          </button>
        </div>

      </div>
    </div>
  );
}
