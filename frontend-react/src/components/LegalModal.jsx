import React, { useState, useEffect } from 'react';
import Modal from './Modal';
import SvgEmoji from './SvgEmoji';

export default function LegalModal({ isOpen, onClose, initialTab = 'privacy' }) {
  const [activeTab, setActiveTab] = useState(initialTab);
  const [copiedSubject, setCopiedSubject] = useState(false);

  useEffect(() => {
    if (initialTab) {
      setActiveTab(initialTab);
    }
  }, [initialTab, isOpen]);

  if (!isOpen) return null;

  const handleCopySubject = () => {
    navigator.clipboard?.writeText("I am interested in game-show-center");
    setCopiedSubject(true);
    setTimeout(() => setCopiedSubject(false), 3000);
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      ariaLabelledBy="legal-modal-title"
      ariaDescribedBy="legal-modal-desc"
      panelClassName="w-full max-w-3xl gsc-panel border-gsc-border-strong p-6 md:p-8 text-gsc-text-primary relative max-h-[90vh] flex flex-col"
    >
        {/* CLOSE BUTTON */}
        <button
          type="button"
          onClick={onClose}
          className="gsc-btn-secondary gsc-touch-target !p-0 absolute top-4 right-4 text-sm"
          title="Close window"
          aria-label="Close window"
        >
          <span aria-hidden="true">✕</span>
        </button>

        {/* HEADER */}
        <div className="mb-4 pr-14">
          <h2 id="legal-modal-title" className="text-xl md:text-2xl font-extrabold text-gsc-text-primary flex items-center gap-2">
            <SvgEmoji name="star" size={20} /> Information, Contact &amp; Policies
          </h2>
          <p id="legal-modal-desc" className="text-sm text-gsc-text-secondary mt-1">
            Data protection, offline licensing, contact channels, and terms of service for Game Show Center.
          </p>
        </div>

        {/* TABS */}
        <div role="tablist" aria-label="Legal and contact sections" className="flex border-b border-gsc-border-subtle mb-5 gap-2 overflow-x-auto pb-1">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'contact'}
            onClick={() => setActiveTab('contact')}
            className={`min-h-[44px] py-2 px-4 text-xs font-bold uppercase tracking-wider border-b-2 transition-colors cursor-pointer whitespace-nowrap rounded-t-lg ${
              activeTab === 'contact'
                ? 'border-gsc-success text-gsc-success-text bg-gsc-success-soft'
                : 'border-transparent text-gsc-text-muted hover:text-gsc-text-primary hover:bg-gsc-interactive/70'
            }`}
          >
            Contact Us
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'privacy'}
            onClick={() => setActiveTab('privacy')}
            className={`min-h-[44px] py-2 px-4 text-xs font-bold uppercase tracking-wider border-b-2 transition-colors cursor-pointer whitespace-nowrap rounded-t-lg ${
              activeTab === 'privacy'
                ? 'border-gsc-accent text-gsc-accent-text bg-gsc-accent-soft'
                : 'border-transparent text-gsc-text-muted hover:text-gsc-text-primary hover:bg-gsc-interactive/70'
            }`}
          >
            Privacy Policy
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'terms'}
            onClick={() => setActiveTab('terms')}
            className={`min-h-[44px] py-2 px-4 text-xs font-bold uppercase tracking-wider border-b-2 transition-colors cursor-pointer whitespace-nowrap rounded-t-lg ${
              activeTab === 'terms'
                ? 'border-gsc-gold text-gsc-gold-text bg-gsc-gold-soft'
                : 'border-transparent text-gsc-text-muted hover:text-gsc-text-primary hover:bg-gsc-interactive/70'
            }`}
          >
            Terms of Service
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'about'}
            onClick={() => setActiveTab('about')}
            className={`min-h-[44px] py-2 px-4 text-xs font-bold uppercase tracking-wider border-b-2 transition-colors cursor-pointer whitespace-nowrap rounded-t-lg ${
              activeTab === 'about'
                ? 'border-gsc-accent text-gsc-text-primary bg-gsc-elevated'
                : 'border-transparent text-gsc-text-muted hover:text-gsc-text-primary hover:bg-gsc-interactive/70'
            }`}
          >
            About Us
          </button>
        </div>

        {/* TAB CONTENT (SCROLLABLE) */}
        <div className="overflow-y-auto pr-2 space-y-4 text-sm text-gsc-text-secondary leading-relaxed max-h-[60vh]">
          
          {/* TAB 0: CONTACT US & COMPLETE OFFLINE EDITION */}
          {activeTab === 'contact' && (
            <div className="space-y-4">
              <div className="gsc-card p-5 border-gsc-success/35">
                <div className="flex items-center gap-3 mb-3">
                  <span className="p-2.5 rounded-xl bg-gsc-success-soft border border-gsc-success/30 text-gsc-success-text">
                    <SvgEmoji name="megaphone" size={20} />
                  </span>
                  <div>
                    <h3 className="text-sm font-black text-gsc-success-text uppercase tracking-wide">
                      Contact YonIA Enterprise
                    </h3>
                    <p className="text-xs text-gsc-text-muted">
                      Official communication channels for licensing, commercial inquiries, and technical support.
                    </p>
                  </div>
                </div>

                <div className="p-3.5 gsc-inset flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <span className="text-[10px] uppercase font-bold text-gsc-text-muted block tracking-wider">Official Inquiries &amp; Support</span>
                    <span className="text-sm font-mono font-bold text-gsc-success-text select-all">yoniadevs@gmail.com</span>
                  </div>
                  <a
                    href="mailto:yoniadevs@gmail.com?subject=I%20am%20interested%20in%20game-show-center"
                    className="gsc-btn-success text-xs uppercase tracking-wider px-4 py-2"
                  >
                    <span>Send Email</span>
                    <span aria-hidden="true">✉️</span>
                  </a>
                </div>
              </div>

              {/* COMPLETE OFFLINE STANDALONE EDITION HIGHLIGHT */}
              <div className="gsc-card p-5 border-gsc-accent/35 space-y-4">
                <div className="flex items-center gap-3">
                  <span className="p-2.5 rounded-xl bg-gsc-accent-soft border border-gsc-accent/30 text-gsc-accent-text">
                    <SvgEmoji name="desktop" size={20} />
                  </span>
                  <div>
                    <h4 className="text-sm font-black text-gsc-accent-text uppercase tracking-wide">
                      Complete Offline Standalone Edition
                    </h4>
                    <span className="text-[10px] text-gsc-text-muted font-bold uppercase tracking-wider block">
                      100% Offline • Zero Latency • Native Windows Application
                    </span>
                  </div>
                </div>

                <p className="text-gsc-text-secondary text-xs leading-relaxed">
                  In addition to this web version, we offer a <strong className="text-gsc-text-primary">Complete Offline Standalone Edition</strong> for Windows. Designed specifically for live stage productions, school auditoriums, corporate events, Twitch/YouTube broadcasts, and gaming arenas, the offline edition operates without an internet connection, includes native multi-screen presenter management, low-latency audio processing, and unlimited gameplay capabilities.
                </p>

                <div className="gsc-inset p-4 border-gsc-accent/25 space-y-3">
                  <div className="flex items-center gap-2 text-xs font-black text-gsc-gold-text uppercase tracking-wide">
                    <SvgEmoji name="star" size={14} /> How to Acquire the Offline Edition
                  </div>
                  <p className="text-gsc-text-secondary text-xs leading-relaxed">
                    To purchase or license the complete offline software, please contact our team via email at <strong className="text-gsc-success-text font-mono">yoniadevs@gmail.com</strong> with the required subject line:
                  </p>

                  <div className="flex items-center justify-between bg-gsc-surface p-3 rounded-lg border border-gsc-border-strong gap-2">
                    <span className="font-mono text-xs font-black text-gsc-gold-text select-all">
                      I am interested in game-show-center
                    </span>
                    <button
                      type="button"
                      onClick={handleCopySubject}
                      className="gsc-btn-secondary text-xs uppercase px-3.5 py-2 shrink-0"
                    >
                      {copiedSubject ? '✓ Copied!' : 'Copy Subject'}
                    </button>
                  </div>

                  <a
                    href="mailto:yoniadevs@gmail.com?subject=I%20am%20interested%20in%20game-show-center"
                    className="gsc-btn-primary w-full py-3 px-4 text-xs uppercase tracking-wider"
                  >
                    <span>Request Offline Edition via Email</span>
                    <SvgEmoji name="rocket" size={14} />
                  </a>
                </div>
              </div>
            </div>
          )}

          {/* TAB 1: PRIVACY POLICY (ADSTERRA & ADVERTISING PARTNERS COMPLIANT) */}
          {activeTab === 'privacy' && (
            <div className="space-y-4">
              <div className="gsc-card p-4 border-gsc-accent/30">
                <h3 className="text-sm font-bold text-gsc-accent-text mb-2">1. Privacy Policy for Game Show Center</h3>
                <p>
                  At <strong className="text-gsc-text-primary">Game Show Center</strong> (accessible from https://game-show-center.vercel.app/), developed by YonIA Enterprise, the privacy of our visitors and users is of utmost importance. This policy outlines the types of information we collect and how it is used.
                </p>
              </div>

              <div className="gsc-card p-4">
                <h3 className="text-sm font-bold text-gsc-text-primary mb-2">2. Third-Party Advertising &amp; Adsterra Network Disclosure</h3>
                <p className="mb-2">
                  Our website displays advertisements served by verified advertising networks including <strong className="text-gsc-text-primary">Adsterra</strong> and participating sponsors. In accordance with digital advertising standards, please note:
                </p>
                <ul className="list-disc list-inside space-y-1 text-gsc-text-secondary pl-2">
                  <li>
                    <strong className="text-gsc-text-primary">Third-Party Vendors:</strong> Third-party ad networks, including Adsterra and its advertising partners, may use cookies, web beacons, or non-personal identifiers to deliver relevant contextual banner advertisements on our website.
                  </li>
                  <li>
                    <strong className="text-gsc-text-primary">Non-Personal Data:</strong> These advertising technologies collect non-identifiable telemetry (such as browser type, approximate geography, device characteristics, and general interaction metrics) solely for campaign attribution and fraud prevention.
                  </li>
                  <li>
                    <strong className="text-gsc-text-primary">User Privacy &amp; Opt-Out:</strong> Users can manage, restrict, or opt out of personalized tracking via their browser cookie settings or through industry opt-out portals such as the Network Advertising Initiative (<a href="https://optout.networkadvertising.org" target="_blank" rel="noopener noreferrer" className="text-gsc-accent-text font-semibold underline">optout.networkadvertising.org</a>) and Your Online Choices (<a href="https://www.youronlinechoices.com" target="_blank" rel="noopener noreferrer" className="text-gsc-accent-text font-semibold underline">www.youronlinechoices.com</a>).
                  </li>
                </ul>
              </div>

              <div className="gsc-card p-4">
                <h3 className="text-sm font-bold text-gsc-text-primary mb-2">3. Ephemeral In-Memory Execution</h3>
                <p>
                  Game Show Center operates as a transient live show engine. We do not store, archive, or retain your custom match setups, activity configurations, or historical game data on remote servers. Matches run strictly within transient browser session memory to eliminate persistent storage overhead and guarantee complete privacy.
                </p>
              </div>

              <div className="gsc-card p-4">
                <h3 className="text-sm font-bold text-gsc-text-primary mb-2">4. Log Files and System Metrics</h3>
                <p>
                  Like most modern web services, standard non-identifying server logs may be generated for operational diagnostics, performance optimization, and cybersecurity purposes. These logs are not linked to any personally identifiable information.
                </p>
              </div>

              <div className="gsc-card p-4">
                <h3 className="text-sm font-bold text-gsc-text-primary mb-2">5. Privacy Inquiries</h3>
                <p>
                  If you have additional questions or require more information about our Privacy Policy, please contact our team directly at: <span className="text-gsc-accent-text font-mono font-bold">yoniadevs@gmail.com</span>.
                </p>
              </div>
            </div>
          )}

          {/* TAB 2: TERMS OF SERVICE */}
          {activeTab === 'terms' && (
            <div className="space-y-4">
              <div className="gsc-card p-4 border-gsc-gold/35">
                <h3 className="text-sm font-bold text-gsc-gold-text mb-2">1. Acceptance of Terms</h3>
                <p>
                  By accessing and using Game Show Center, you acknowledge and agree to be bound by these Terms of Service. If you do not agree with any part of these terms, please discontinue using the service.
                </p>
              </div>

              <div className="gsc-card p-4">
                <h3 className="text-sm font-bold text-gsc-text-primary mb-2">2. Permitted Use</h3>
                <p>
                  Game Show Center is designed as an interactive entertainment and gamification suite for live shows, classrooms, corporate team-building, and digital streaming broadcasts. You agree to use the software responsibly and are solely responsible for any customized questions or content entered during matches.
                </p>
              </div>

              <div className="gsc-card p-4">
                <h3 className="text-sm font-bold text-gsc-text-primary mb-2">3. Intellectual Property</h3>
                <p>
                  All interface layouts, software logic, branding, and assets associated with Game Show Center remain the exclusive intellectual property of YonIA Enterprise. Unauthorized commercial redistribution or repackaging of the platform without an appropriate license is prohibited.
                </p>
              </div>

              <div className="gsc-card p-4">
                <h3 className="text-sm font-bold text-gsc-text-primary mb-2">4. Service Availability</h3>
                <p>
                  The online web service is provided &quot;as is&quot;. While YonIA Enterprise strives for maximum reliability and 100% uptime, we cannot guarantee uninterrupted access in the event of third-party network outages or browser incompatibilities.
                </p>
              </div>
            </div>
          )}

          {/* TAB 3: ABOUT */}
          {activeTab === 'about' && (
            <div className="space-y-4">
              <div className="gsc-card p-4 border-gsc-accent/30">
                <h3 className="text-sm font-bold text-gsc-accent-text mb-2">About Game Show Center</h3>
                <p className="mb-2">
                  <strong className="text-gsc-text-primary">Game Show Center</strong> was envisioned to bring the thrill and production quality of televised game shows to everyday screens: classrooms, community gatherings, Twitch and YouTube live streams, and corporate game nights.
                </p>
                <p>
                  Built with state-of-the-art web performance and zero-latency sound engines, it offers a seamless web version as well as a standalone desktop edition engineered in JavaFX and Spring Boot.
                </p>
              </div>

              <div className="gsc-card p-4">
                <h3 className="text-sm font-bold text-gsc-text-primary mb-2">Developed by YonIA Enterprise</h3>
                <p>
                  YonIA Enterprise specializes in modern interactive entertainment software, gamification frameworks, and high-impact digital experiences.
                </p>
                <div className="mt-3 pt-3 border-t border-gsc-border-subtle flex flex-col sm:flex-row items-start sm:items-center justify-between text-xs text-gsc-text-muted gap-2">
                  <span>Web Version: 2.5 (Adsterra &amp; Privacy Compliant)</span>
                  <span className="text-gsc-accent-text font-mono font-bold">yoniadevs@gmail.com</span>
                </div>
              </div>
            </div>
          )}

        </div>

        {/* FOOTER ACTION */}
        <div className="mt-6 pt-4 border-t border-gsc-border-subtle flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="gsc-btn-primary px-6 py-2.5 text-xs uppercase tracking-wider"
          >
            Close
          </button>
        </div>

    </Modal>
  );
}
