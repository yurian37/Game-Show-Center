import React from 'react';
import SvgEmoji from './SvgEmoji';

const LOGO_URL = `${import.meta.env.BASE_URL}logo.webp`;

export default function LoadPage({ onNavigate, onOpenLegal }) {
  return (
    <div className="w-full max-w-5xl flex flex-col gap-8 animate-fadeIn text-gsc-text-primary">
      
      {/* HERO SECTION */}
      <section className="gsc-panel p-8 md:p-12 text-center">
        <div className="flex flex-col items-center justify-center mb-6">
          <img 
            src={LOGO_URL} 
            alt="Game Show Center" 
            width={677}
            height={369}
            fetchPriority="high"
            decoding="async"
            className="max-h-36 md:max-h-44 w-auto object-contain"
          />
        </div>

        <h1 className="text-3xl md:text-5xl font-extrabold text-gsc-text-primary tracking-tight mb-4">
          Live Interactive Game Show Platform
        </h1>

        <p className="text-gsc-text-secondary text-base max-w-prose mx-auto mb-8 leading-relaxed">
          The comprehensive digital suite for educators, live streamers, content creators, and event producers. Build custom matchups, manage real-time scoreboards, and broadcast television-grade competitions with zero network latency.
        </p>

        {/* SINGLE PRIMARY CALL TO ACTION */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 max-w-lg mx-auto mb-7">
          <button
            type="button"
            onClick={() => onNavigate('settings')}
            className="gsc-btn-primary w-full sm:w-auto text-base py-4 px-8"
          >
            <SvgEmoji name="lightning" size={18} />
            <span>Launch Match Settings Panel</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3 text-xs font-medium text-gsc-text-secondary">
          <span className="inline-flex items-center gap-2 bg-gsc-inset px-3.5 py-1.5 rounded-full border border-gsc-border-subtle">
            <span className="w-2 h-2 rounded-full bg-gsc-success-text" aria-hidden="true" />
            100% Free Web Edition
          </span>
          <span className="inline-flex items-center gap-1.5 bg-gsc-inset px-3.5 py-1.5 rounded-full border border-gsc-border-subtle">
            <SvgEmoji name="star" size={14} />
            OBS &amp; Live Streaming Ready
          </span>
          <span className="inline-flex items-center gap-1.5 bg-gsc-inset px-3.5 py-1.5 rounded-full border border-gsc-border-subtle">
            <SvgEmoji name="lock" size={14} />
            Privacy Focused
          </span>
        </div>
      </section>

      {/* SECTION: COMPETITION MODES */}
      <section className="gsc-panel p-6 md:p-8">
        <div className="mb-6">
          <h2 className="text-2xl font-bold text-gsc-text-primary">
            Three Tailored Game Modes for Any Audience
          </h2>
          <p className="text-sm text-gsc-text-secondary mt-1.5 max-w-prose">
            Seamlessly adapt match structures to fit your audience size and hosting dynamic.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <article className="gsc-card p-5 flex flex-col justify-between transition-colors duration-150 hover:border-gsc-border-strong">
            <div>
              <div className="w-10 h-10 rounded-lg bg-gsc-inset border border-gsc-border-subtle flex items-center justify-center mb-4 text-gsc-accent-text">
                <SvgEmoji name="swords" size={20} />
              </div>
              <h3 className="text-base font-bold text-gsc-text-primary mb-2">1 vs 1 Head-to-Head</h3>
              <p className="text-sm text-gsc-text-secondary leading-relaxed">
                Direct head-to-head showdown between two contenders. Bilateral scoreboards, turn alternations, and intense round-by-round point swings.
              </p>
            </div>
            <p className="mt-4 pt-3 border-t border-gsc-border-subtle text-xs font-semibold text-gsc-accent-text">
              2 Contestants · Pure Duel
            </p>
          </article>

          <article className="gsc-card p-5 flex flex-col justify-between transition-colors duration-150 hover:border-gsc-border-strong">
            <div>
              <div className="w-10 h-10 rounded-lg bg-gsc-inset border border-gsc-border-subtle flex items-center justify-center mb-4 text-gsc-success-text">
                <SvgEmoji name="users" size={20} />
              </div>
              <h3 className="text-base font-bold text-gsc-text-primary mb-2">Team Showdown</h3>
              <p className="text-sm text-gsc-text-secondary leading-relaxed">
                Supports 2 to 4 squads competing for victory. Organize team captains, tally joint scores, and rotate group representatives across mini-game cycles.
              </p>
            </div>
            <p className="mt-4 pt-3 border-t border-gsc-border-subtle text-xs font-semibold text-gsc-success-text">
              2 to 4 Teams · Cooperative
            </p>
          </article>

          <article className="gsc-card p-5 flex flex-col justify-between transition-colors duration-150 hover:border-gsc-border-strong">
            <div>
              <div className="w-10 h-10 rounded-lg bg-gsc-inset border border-gsc-border-subtle flex items-center justify-center mb-4 text-gsc-gold-text">
                <SvgEmoji name="crown" size={20} />
              </div>
              <h3 className="text-base font-bold text-gsc-text-primary mb-2">Free-For-All (FFA)</h3>
              <p className="text-sm text-gsc-text-secondary leading-relaxed">
                Up to 8 individual players battle in an open arena. Dynamic leaderboard standings with an automated podium finale and tie-break thrill.
              </p>
            </div>
            <p className="mt-4 pt-3 border-t border-gsc-border-subtle text-xs font-semibold text-gsc-gold-text">
              Up to 8 Players · Dynamic &amp; Fun
            </p>
          </article>
        </div>
      </section>

      {/* SECTION: PRODUCER & HOST GUIDE */}
      <section className="gsc-panel p-6 md:p-8">
        <div className="mb-6">
          <h2 className="text-2xl font-bold text-gsc-text-primary">
            How to Host an Event in 4 Simple Steps
          </h2>
          <p className="text-sm text-gsc-text-secondary mt-1.5 max-w-prose">
            A quick-start workflow for event coordinators, show hosts, and teachers.
          </p>
        </div>

        <ol className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <li className="gsc-card p-5">
            <span className="text-xl font-extrabold text-gsc-accent-text mb-2 block font-mono gsc-tabular">01</span>
            <h3 className="text-sm font-bold text-gsc-text-primary mb-1.5">Set Roster</h3>
            <p className="text-sm text-gsc-text-secondary leading-relaxed">
              Select your mode (1vs1, Teams, or FFA) and enter contestant names or squad titles.
            </p>
          </li>

          <li className="gsc-card p-5">
            <span className="text-xl font-extrabold text-gsc-accent-text mb-2 block font-mono gsc-tabular">02</span>
            <h3 className="text-sm font-bold text-gsc-text-primary mb-1.5">Pick Mini-Games</h3>
            <p className="text-sm text-gsc-text-secondary leading-relaxed">
              Choose the games included in your loop and customize rounds, words, or timing goals.
            </p>
          </li>

          <li className="gsc-card p-5">
            <span className="text-xl font-extrabold text-gsc-accent-text mb-2 block font-mono gsc-tabular">03</span>
            <h3 className="text-sm font-bold text-gsc-text-primary mb-1.5">Tune Score Buttons</h3>
            <p className="text-sm text-gsc-text-secondary leading-relaxed">
              Customize quick score buttons (+10, +20, +40, penalties) to award points with one click.
            </p>
          </li>

          <li className="gsc-card p-5">
            <span className="text-xl font-extrabold text-gsc-accent-text mb-2 block font-mono gsc-tabular">04</span>
            <h3 className="text-sm font-bold text-gsc-text-primary mb-1.5">Broadcast Live!</h3>
            <p className="text-sm text-gsc-text-secondary leading-relaxed">
              Mirror your screen to a projector or capture the window in OBS Studio for broadcast.
            </p>
          </li>
        </ol>
      </section>

      {/* SECTION: FREQUENTLY ASKED QUESTIONS */}
      <section className="gsc-panel p-6 md:p-8">
        <div className="mb-6">
          <h2 className="text-2xl font-bold text-gsc-text-primary">
            Frequently Asked Questions
          </h2>
        </div>

        <div className="space-y-3">
          <div className="gsc-card p-5">
            <h3 className="text-sm font-bold text-gsc-text-primary mb-1.5">Is Game Show Center free to use online?</h3>
            <p className="text-sm text-gsc-text-secondary leading-relaxed max-w-prose">
              Yes. The web application is 100% free for schools, community events, and live streams. It is supported by verified ad spaces through Adsterra and official sponsorships.
            </p>
          </div>

          <div className="gsc-card p-5">
            <h3 className="text-sm font-bold text-gsc-text-primary mb-1.5">Is any personal data stored or transmitted?</h3>
            <p className="text-sm text-gsc-text-secondary leading-relaxed max-w-prose">
              No private personal data is collected without explicit consent. Match setups and contestant names remain strictly inside your browser’s local memory (localStorage).
            </p>
          </div>

          <div className="gsc-card p-5">
            <h3 className="text-sm font-bold text-gsc-text-primary mb-1.5">Can I stream this with OBS Studio or external monitors?</h3>
            <p className="text-sm text-gsc-text-secondary leading-relaxed max-w-prose">
              Absolutely. Game Show Center is built with responsive 1080p full-screen layouts that look crisp on projectors, secondary HDMI displays, and OBS window captures.
            </p>
          </div>
        </div>
      </section>

      {/* SECONDARY LEGAL & QUICK ACCESS STRIP */}
      <section className="gsc-panel p-6 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="text-center sm:text-left">
          <h2 className="text-base font-bold text-gsc-text-primary">Need the Offline Edition or Support?</h2>
          <p className="text-sm text-gsc-text-secondary">
            Explore contact options, privacy policies, and licensing details.
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3 text-sm font-semibold">
          <button
            type="button"
            onClick={() => onOpenLegal && onOpenLegal('contact')}
            className="gsc-btn-secondary py-2 px-4 text-xs"
          >
            Contact Us
          </button>
          <button
            type="button"
            onClick={() => onOpenLegal && onOpenLegal('privacy')}
            className="gsc-btn-secondary py-2 px-4 text-xs"
          >
            Privacy Policy
          </button>
          <button
            type="button"
            onClick={() => onOpenLegal && onOpenLegal('about')}
            className="gsc-btn-secondary py-2 px-4 text-xs"
          >
            About YonIA Enterprise
          </button>
        </div>
      </section>

    </div>
  );
}
