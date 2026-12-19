// TEMP FROM MOCKUP: Uses /lab-temp/<id>-hero.webp for hero art preview in the lab.
import type { ThemeManifestEntry } from '@/themes/types';

const PROFILE_NAMES: Record<string, { name: string; initials: string }> = {
  'midnight-rose': { name: 'Ananya ♡', initials: 'A' },
  'aurora-borealis': { name: 'Riya Sharma', initials: 'RS' },
  'cobalt-rush': { name: 'Aryan Singh', initials: 'AS' },
  'sakura-bloom': { name: 'Sneha Patel', initials: 'SP' },
  'lavender-haze': { name: 'Diya Sharma', initials: 'DS' },
  'champagne-noir': { name: 'Ishita Verma', initials: 'IV' },
  'neon-circuit': { name: 'Kunal Mehta', initials: 'KM' },
  'solar-flare': { name: 'Aditi Singh', initials: 'AS' },
  'arctic-pearl': { name: 'Rohan Kumar', initials: 'RK' },
  'ruby-velvet': { name: 'Kavya Tiwari', initials: 'KT' },
};

interface PhoneCardProps {
  theme: ThemeManifestEntry;
}

export function PhoneCard({ theme }: PhoneCardProps) {
  const profile = PROFILE_NAMES[theme.id] ?? { name: theme.name, initials: 'CC' };

  return (
    <article
      className="cc-phone-card"
      data-theme={theme.id}
      aria-label={`${theme.name} phone preview`}
    >
      <div
        className="cc-phone-hero-bg"
        style={{ backgroundImage: `url(/lab-temp/${theme.id}-hero.webp)` }}
      />

      <header className="cc-phone-header">
        <div className="cc-phone-brand-pill">
          <span className="cc-phone-logo" aria-hidden="true">
            <svg viewBox="0 0 24 24" className="w-3.5 h-3.5" fill="none">
              <path
                d="M12 21a9 9 0 1 1 6.36-15.36"
                stroke="currentColor"
                strokeWidth="2.4"
                strokeLinecap="round"
              />
              <path
                d="M12 15.2s-3.2-2.1-3.2-4.2a1.9 1.9 0 0 1 3.2-1.4 1.9 1.9 0 0 1 3.2 1.4c0 2.1-3.2 4.2-3.2 4.2Z"
                fill="currentColor"
              />
            </svg>
          </span>
          <span className="cc-phone-brand-text">
            Campus <em>Crush</em>
          </span>
        </div>
        <button type="button" className="cc-phone-icon-btn" aria-label="Campus Crush Plus">
          <svg viewBox="0 0 24 24" className="w-3.5 h-3.5" fill="currentColor" aria-hidden="true">
            <path d="M3 18h18v2H3v-2Zm0-2 2-9 5 4 2-6 2 6 5-4 2 9H3Z" />
          </svg>
        </button>
      </header>

      <div className="cc-phone-profile">
        <div className="cc-phone-avatar" aria-hidden="true">
          <span>{profile.initials}</span>
        </div>
        <div className="cc-phone-profile-meta">
          <strong>{profile.name}</strong>
          <small>MITS Gwalior</small>
        </div>
        <button type="button" className="cc-phone-icon-btn" aria-label="Like profile">
          <svg viewBox="0 0 24 24" className="w-3.5 h-3.5" fill="currentColor" aria-hidden="true">
            <path d="M12 20.3 10.6 19C5.4 14.3 2 11.2 2 7.5A4.5 4.5 0 0 1 6.5 3c1.7 0 3.4.8 4.5 2.1A6 6 0 0 1 15.5 3 4.5 4.5 0 0 1 20 7.5c0 3.7-3.4 6.8-8.6 11.5L12 20.3Z" />
          </svg>
        </button>
      </div>

      <div className="cc-phone-glass-card">
        <h3>
          Find your connection <span className="cc-phone-heart-inline">♥</span>
        </h3>
        <p>Meet, connect and make memories.</p>
        <button type="button" className="cc-phone-cta">
          Explore Campus <span aria-hidden="true">→</span>
        </button>
      </div>

      <nav className="cc-phone-nav" aria-label={`${theme.name} navigation`}>
        <span className="cc-phone-nav-item is-active">
          <span className="cc-phone-nav-pill">
            <svg viewBox="0 0 24 24" className="w-3.5 h-3.5" fill="currentColor" aria-hidden="true">
              <path d="M12 3 3 10.5h2.5V20h5v-5.5h3V20h5v-9.5H21L12 3Z" />
            </svg>
          </span>
          <small>Campus</small>
        </span>
        <span className="cc-phone-nav-item">
          <svg viewBox="0 0 24 24" className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
            <circle cx="12" cy="12" r="9" />
            <path d="m14.8 9.2-1.8 4.6-4.6 1.8 1.8-4.6 4.6-1.8Z" />
          </svg>
          <small>Discover</small>
        </span>
        <span className="cc-phone-nav-item">
          <svg viewBox="0 0 24 24" className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
            <path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10Z" />
          </svg>
          <small>Matches</small>
        </span>
        <span className="cc-phone-nav-item">
          <svg viewBox="0 0 24 24" className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
            <path d="M21 11.5a8.4 8.4 0 0 1-12.2 7.5L3 20l1.2-4.6A8.4 8.4 0 1 1 21 11.5Z" />
          </svg>
          <small>Chats</small>
        </span>
        <span className="cc-phone-nav-item">
          <svg viewBox="0 0 24 24" className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
            <circle cx="12" cy="8" r="3.5" />
            <path d="M5 20a7 7 0 0 1 14 0" />
          </svg>
          <small>Profile</small>
        </span>
      </nav>
    </article>
  );
}
