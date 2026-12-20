import '@fontsource/poppins/latin-400.css';
import '@fontsource/poppins/latin-600.css';
import '@fontsource/poppins/latin-700.css';
import '@fontsource/poppins/latin-800-italic.css';
import { EffectLayer } from '@/themes/effects';
import { sanitizeThemeId } from '@/themes/useTheme';
import type { ThemeManifestEntry } from '@/themes/types';
import { ProfileAvatar } from './ProfileAvatar';
import './gallery.css';

const PROFILE_NAMES: Record<string, string> = {
  default: 'Ananya',
  'midnight-rose': 'Ananya',
  'aurora-borealis': 'Riya Sharma',
  'cobalt-rush': 'Aryan Singh',
  'sakura-bloom': 'Sneha Patel',
  'lavender-haze': 'Diya Sharma',
  'champagne-noir': 'Ishita Verma',
  'neon-circuit': 'Kunal Mehta',
  'solar-flare': 'Aditi Singh',
  'arctic-pearl': 'Rohan Kumar',
  'ruby-velvet': 'Kavya Tiwari',
};

function HeroFallbackArt({ id }: { id: string }) {
  switch (id) {
    case 'cobalt-rush':
      return (
        <svg viewBox="0 0 360 480" className="cc-phone-bg-svg" preserveAspectRatio="xMidYMid slice">
          <circle cx="290" cy="110" r="130" fill="currentColor" opacity="0.22" />
          <circle cx="290" cy="110" r="168" fill="none" stroke="currentColor" strokeWidth="1.5" opacity="0.28" />
          <ellipse cx="180" cy="310" rx="220" ry="60" fill="currentColor" opacity="0.14" />
        </svg>
      );
    case 'sakura-bloom':
      return (
        <svg viewBox="0 0 360 480" className="cc-phone-bg-svg" preserveAspectRatio="xMidYMid slice">
          <path d="M170 0 C220 75 270 115 360 150" fill="none" stroke="currentColor" strokeWidth="3" opacity="0.28" />
          <circle cx="285" cy="82" r="68" fill="currentColor" opacity="0.22" />
          <circle cx="320" cy="158" r="52" fill="currentColor" opacity="0.18" />
          <circle cx="48" cy="270" r="72" fill="currentColor" opacity="0.14" />
        </svg>
      );
    case 'neon-circuit':
      return (
        <svg viewBox="0 0 360 480" className="cc-phone-bg-svg" preserveAspectRatio="xMidYMid slice">
          <path
            d="M310 0 V95 L265 140 V235 L305 275 V390 M340 30 V130 L295 175 V260 M40 40 V140 L80 180 V250"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            opacity="0.34"
          />
          <circle cx="265" cy="140" r="4.5" fill="currentColor" opacity="0.55" />
          <circle cx="305" cy="275" r="4.5" fill="currentColor" opacity="0.55" />
          <circle cx="80" cy="180" r="4" fill="currentColor" opacity="0.45" />
        </svg>
      );
    case 'arctic-pearl':
      return (
        <svg viewBox="0 0 360 480" className="cc-phone-bg-svg" preserveAspectRatio="xMidYMid slice">
          <path d="M0 320 L95 215 L170 285 L275 155 L360 250 L360 480 L0 480 Z" fill="currentColor" opacity="0.22" />
          <path d="M0 360 L115 260 L215 325 L315 220 L360 270 L360 480 L0 480 Z" fill="currentColor" opacity="0.16" />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 360 480" className="cc-phone-bg-svg" preserveAspectRatio="xMidYMid slice">
          <circle cx="285" cy="120" r="115" fill="currentColor" opacity="0.18" />
          <circle cx="70" cy="295" r="95" fill="currentColor" opacity="0.14" />
          <path d="M0 340 Q180 270 360 330 L360 480 L0 480 Z" fill="currentColor" opacity="0.12" />
        </svg>
      );
  }
}

interface PhoneCardProps {
  theme: ThemeManifestEntry;
  artMode?: 'live' | 'ref';
  showDebug?: boolean;
  reduceEffects?: boolean;
  avatarSrc?: string;
  showFrame?: boolean;
  effectsEnabled?: boolean;
}

export function PhoneCard({
  theme,
  artMode = 'live',
  showDebug = false,
  reduceEffects = false,
  avatarSrc,
  showFrame = true,
  effectsEnabled = false,
}: PhoneCardProps) {
  const safeId = sanitizeThemeId(theme.id);
  const displayName = (PROFILE_NAMES[safeId] ?? theme.name).replace(/\s*♡\s*$/, '');
  const hasRasterHero = artMode === 'ref' || Boolean(theme.assets?.hero?.endsWith('.webp'));
  const heroBg =
    artMode === 'ref' ? `url(/lab-temp/${safeId}-hero.webp)` : 'var(--cc-hero-image)';

  return (
    <article
      className="cc-phone-card"
      data-theme={safeId}
      data-reduce-effects={reduceEffects ? 'true' : 'false'}
      aria-label={`${theme.name} phone preview`}
    >
      {/* Full-bleed hero art (or rich gradient + subtle SVG when hero.webp is absent) + bottom scrim */}
      <div className="cc-phone-bg" aria-hidden="true">
        {hasRasterHero ? (
          <div className="cc-phone-bg-art" style={{ backgroundImage: heroBg }} />
        ) : (
          <HeroFallbackArt id={safeId} />
        )}
        <div className="cc-phone-bg-scrim" />
      </div>

      {/* Live animated theme effects (enabled on home preview when Plus is ON) */}
      <EffectLayer effect={theme.effect} enabled={effectsEnabled} reduceEffects={reduceEffects} />

      {/* Subtle bokeh orbs & 4-point sparkles (disabled/static when reduced) */}
      {!reduceEffects && (
        <div className="cc-phone-bokeh" aria-hidden="true">
          <span className="cc-bokeh-orb cc-bokeh-orb-1" />
          <span className="cc-bokeh-orb cc-bokeh-orb-2" />
          <span className="cc-bokeh-orb cc-bokeh-orb-3" />
          <svg viewBox="0 0 24 24" className="cc-bokeh-sparkle cc-bokeh-sparkle-1">
            <path
              fill="currentColor"
              d="M12 1.5 14.1 9.9 22.5 12 14.1 14.1 12 22.5 9.9 14.1 1.5 12 9.9 9.9Z"
            />
          </svg>
          <svg viewBox="0 0 24 24" className="cc-bokeh-sparkle cc-bokeh-sparkle-2">
            <path
              fill="currentColor"
              d="M12 1.5 14.1 9.9 22.5 12 14.1 14.1 12 22.5 9.9 14.1 1.5 12 9.9 9.9Z"
            />
          </svg>
        </div>
      )}

      {showDebug && artMode === 'live' && !hasRasterHero && (
        <span className="cc-phone-placeholder-tag">placeholder art</span>
      )}

      {/* Header: translucent glass brand pill + golden crown */}
      <header className="cc-phone-header">
        <div className="cc-phone-brand-pill">
          <span className="cc-phone-logo" aria-hidden="true">
            <svg viewBox="0 0 32 32" className="cc-phone-logo-svg" fill="none">
              <defs>
                <linearGradient id={`ccLogo-${safeId}`} x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="var(--cc-accent)" />
                  <stop offset="100%" stopColor="var(--cc-glow)" />
                </linearGradient>
              </defs>
              <path
                d="M23.5 9.2A10.5 10.5 0 1 0 23.5 22.8"
                stroke={`url(#ccLogo-${safeId})`}
                strokeWidth="4.2"
                strokeLinecap="round"
              />
              <path
                d="M16.5 20.6s-4.2-2.7-4.2-5.4a2.5 2.5 0 0 1 4.2-1.8 2.5 2.5 0 0 1 4.2 1.8c0 2.7-4.2 5.4-4.2 5.4Z"
                fill={`url(#ccLogo-${safeId})`}
              />
            </svg>
          </span>
          <span className="cc-phone-brand-text">
            Campus{' '}
            <span className="cc-phone-brand-crush">
              Crush
              <svg
                viewBox="0 0 92 12"
                className="cc-phone-crush-wave"
                fill="none"
                aria-hidden="true"
              >
                <path
                  d="M4 7.5C24 2.5 64 11 88 5"
                  stroke="currentColor"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                />
              </svg>
            </span>
          </span>
        </div>

        <button type="button" className="cc-phone-crown-btn" aria-label="Campus Crush Plus">
          <svg viewBox="0 0 28 24" className="cc-phone-crown-svg" aria-hidden="true">
            <defs>
              <linearGradient id={`ccCrown-${safeId}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#ffe885" />
                <stop offset="55%" stopColor="#f8c232" />
                <stop offset="100%" stopColor="#d98e12" />
              </linearGradient>
            </defs>
            <path
              fill={`url(#ccCrown-${safeId})`}
              d="M4.2 19.2h19.6a1.1 1.1 0 0 1 1.1 1.1v.9a1.1 1.1 0 0 1-1.1 1.1H4.2a1.1 1.1 0 0 1-1.1-1.1v-.9a1.1 1.1 0 0 1 1.1-1.1Zm-.4-2L1.8 7.5a1.3 1.3 0 0 1 2.1-1.2l4.7 3.8L12.9 3a1.3 1.3 0 0 1 2.2 0l4.3 7.1 4.7-3.8a1.3 1.3 0 0 1 2.1 1.2l-2 9.7H3.8Z"
            />
          </svg>
        </button>
      </header>

      {/* Full-width glass profile card */}
      <section className="cc-phone-profile" aria-label={`${displayName} profile`}>
        <ProfileAvatar
          src={avatarSrc}
          alt={displayName}
          frameUrl={theme.assets?.frame}
          showFrame={showFrame}
          size={58}
        />
        <div className="cc-phone-profile-meta">
          <strong className="cc-phone-profile-name">
            <span className="cc-phone-profile-name-text">{displayName}</span>
            <span className="cc-phone-profile-heart" aria-hidden="true">
              ♡
            </span>
          </strong>
          <small>MITS Gwalior</small>
        </div>
        <button type="button" className="cc-phone-icon-btn" aria-label="Like profile">
          <svg viewBox="0 0 24 24" className="cc-phone-like-svg" fill="currentColor" aria-hidden="true">
            <path d="M12 20.5 10.6 19.2C5.4 14.5 2 11.4 2 7.6A4.6 4.6 0 0 1 6.6 3c1.7 0 3.3.8 4.4 2.1A5.8 5.8 0 0 1 15.4 3 4.6 4.6 0 0 1 20 7.6c0 3.8-3.4 6.9-8.6 11.6L12 20.5Z" />
          </svg>
        </button>
      </section>

      {/* Inset main connection glass card */}
      <section className="cc-phone-glass-card">
        <h3>
          Find your connection{' '}
          <span className="cc-phone-heart-inline" aria-hidden="true">
            ♥
          </span>
        </h3>
        <p>Meet, connect and make memories.</p>
        <button type="button" className="cc-phone-cta">
          Explore Campus <span aria-hidden="true">→</span>
        </button>
      </section>

      {/* Bottom navigation bar (5 items, >= 44x44px touch targets) */}
      <nav className="cc-phone-nav" aria-label={`${theme.name} navigation`}>
        <span className="cc-phone-nav-item is-active">
          <span className="cc-phone-nav-active-box" aria-hidden="true">
            <svg viewBox="0 0 24 24" className="cc-phone-nav-svg" fill="currentColor">
              <path d="M12 3.2 3.4 10.3a1 1 0 0 0 .64 1.77H5.5V19a1.5 1.5 0 0 0 1.5 1.5h3.2v-4.6c0-.8.65-1.45 1.45-1.45h.7c.8 0 1.45.65 1.45 1.45v4.6H17a1.5 1.5 0 0 0 1.5-1.5v-6.93h1.46a1 1 0 0 0 .64-1.77L12 3.2Z" />
            </svg>
          </span>
          <small>Campus</small>
        </span>

        <span className="cc-phone-nav-item">
          <span className="cc-phone-nav-ring" aria-hidden="true">
            <svg viewBox="0 0 24 24" className="cc-phone-nav-svg" fill="none" stroke="currentColor" strokeWidth="1.9">
              <path d="m14.8 9.2-1.8 4.6-4.6 1.8 1.8-4.6 4.6-1.8Z" />
            </svg>
          </span>
          <small>Discover</small>
        </span>

        <span className="cc-phone-nav-item">
          <span className="cc-phone-nav-icon" aria-hidden="true">
            <svg viewBox="0 0 24 24" className="cc-phone-nav-svg-lg" fill="none" stroke="currentColor" strokeWidth="1.9">
              <path d="M12 19.6s-7-4.4-7-9.8A4 4 0 0 1 12 7.2a4 4 0 0 1 7 2.6c0 5.4-7 9.8-7 9.8Z" />
            </svg>
          </span>
          <small>Matches</small>
        </span>

        <span className="cc-phone-nav-item">
          <span className="cc-phone-nav-ring" aria-hidden="true">
            <svg viewBox="0 0 24 24" className="cc-phone-nav-svg" fill="none" stroke="currentColor" strokeWidth="1.9">
              <path d="M19.5 11.6a7.1 7.1 0 0 1-10.3 6.3L5 19l1-3.8a7.1 7.1 0 1 1 13.5-3.6Z" />
              <circle cx="9.6" cy="11.8" r="0.8" fill="currentColor" stroke="none" />
              <circle cx="12.2" cy="11.8" r="0.8" fill="currentColor" stroke="none" />
              <circle cx="14.8" cy="11.8" r="0.8" fill="currentColor" stroke="none" />
            </svg>
          </span>
          <small>Chats</small>
        </span>

        <span className="cc-phone-nav-item">
          <span className="cc-phone-nav-icon" aria-hidden="true">
            <svg viewBox="0 0 24 24" className="cc-phone-nav-svg-lg" fill="none" stroke="currentColor" strokeWidth="1.9">
              <circle cx="12" cy="8.2" r="3.4" />
              <path d="M5.4 19.6a6.6 6.6 0 0 1 13.2 0" strokeLinecap="round" />
            </svg>
          </span>
          <small>Profile</small>
        </span>
      </nav>
    </article>
  );
}
