// TEMP FROM MOCKUP: Lab-only gallery board replicating the reference mockup + ?compare=1 tools.
import { useEffect, useRef, useState } from 'react';
import '@fontsource/playfair-display/latin-700-italic.css';
import { useThemeContext } from '@/themes/ThemeProvider';
import { PhoneCard } from './PhoneCard';
import './gallery.css';

const FEATURES = [
  { label: '10 Stunning', sub: 'Themes', icon: 'palette' },
  { label: 'Exclusive', sub: 'App Icons', icon: 'diamond' },
  { label: 'Custom Chat', sub: 'Wallpapers', icon: 'image' },
  { label: 'Profile Frames', sub: '', icon: 'badge' },
  { label: 'Premium Animations', sub: '& Effects', icon: 'sparkles' },
] as const;

function FeatureIcon({ icon }: { icon: (typeof FEATURES)[number]['icon'] }) {
  switch (icon) {
    case 'palette':
      return (
        <svg viewBox="0 0 24 24" className="w-8 h-8" fill="none" stroke="currentColor" strokeWidth="1.7">
          <path d="M12 3a9 9 0 0 0 0 18c1.1 0 2-.9 2-2 0-.5-.2-1-.5-1.3-.3-.4-.5-.8-.5-1.3 0-1.1.9-2 2-2h2.2A4.8 4.8 0 0 0 22 9.6C22 5.9 17.5 3 12 3Z" />
          <circle cx="7.5" cy="10.5" r="1" fill="currentColor" />
          <circle cx="10.5" cy="7.5" r="1" fill="currentColor" />
          <circle cx="14.5" cy="7.5" r="1" fill="currentColor" />
          <circle cx="17" cy="10.5" r="1" fill="currentColor" />
        </svg>
      );
    case 'diamond':
      return (
        <svg viewBox="0 0 24 24" className="w-8 h-8" fill="none" stroke="currentColor" strokeWidth="1.7">
          <path d="M6 3h12l4 6-10 12L2 9l4-6Z" />
          <path d="M2 9h20" />
        </svg>
      );
    case 'image':
      return (
        <svg viewBox="0 0 24 24" className="w-8 h-8" fill="none" stroke="currentColor" strokeWidth="1.7">
          <rect x="3" y="4" width="18" height="16" rx="2.5" />
          <circle cx="8.5" cy="9.5" r="1.5" />
          <path d="m21 16-5-5-6 6-2-2-5 5" />
        </svg>
      );
    case 'badge':
      return (
        <svg viewBox="0 0 24 24" className="w-8 h-8" fill="none" stroke="currentColor" strokeWidth="1.7">
          <path d="M12 2 14.8 5l3.9-.6.6 3.9L22 12l-2.7 3.7-.6 3.9-3.9-.6L12 22l-2.8-3-3.9.6-.6-3.9L2 12l2.7-3.7.6-3.9L9.2 5 12 2Z" />
          <circle cx="12" cy="12" r="3" />
        </svg>
      );
    case 'sparkles':
      return (
        <svg viewBox="0 0 24 24" className="w-8 h-8" fill="none" stroke="currentColor" strokeWidth="1.7">
          <path d="m12 3 1.6 4.4L18 9l-4.4 1.6L12 15l-1.6-4.4L6 9l4.4-1.6L12 3Z" />
          <path d="m19 15 .8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8L19 15Z" />
        </svg>
      );
  }
}

export function GalleryPage() {
  const { themes, reduceEffects } = useThemeContext();
  const premiumThemes = themes.filter((t) => t.id !== 'default').slice(0, 10);

  const params =
    typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null;
  const isCompare = params?.get('compare') === '1';
  const showDebug = params?.get('debug') === '1';
  const artMode = params?.get('art') === 'ref' ? 'ref' : 'live';

  const [overlayOpacity, setOverlayOpacity] = useState(0);
  const [sideBySide, setSideBySide] = useState(false);
  const [premiumOpen, setPremiumOpen] = useState(false);
  const modalRef = useRef<HTMLDivElement | null>(null);
  const modalCloseBtnRef = useRef<HTMLButtonElement | null>(null);
  const lastTriggerRef = useRef<HTMLElement | null>(null);

  const closePremiumModal = () => {
    setPremiumOpen(false);
    const trigger = lastTriggerRef.current;
    if (trigger && document.contains(trigger)) {
      trigger.focus();
    }
  };

  useEffect(() => {
    if (!premiumOpen) return;
    modalCloseBtnRef.current?.focus();

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        closePremiumModal();
        return;
      }
      if (event.key === 'Tab' && modalRef.current) {
        const focusables = modalRef.current.querySelectorAll<HTMLElement>(
          'button:not([disabled]), [href], input:not([disabled]), [tabindex]:not([tabindex="-1"])',
        );
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (!first || !last) return;
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [premiumOpen]);

  const board = (
    <div className="cc-gallery-board">
      <header className="cc-gallery-header">
        <div className="cc-gallery-brand">
          <span className="cc-gallery-logo" aria-hidden="true">
            <svg viewBox="0 0 36 36" className="w-10 h-10" fill="none">
              <defs>
                <linearGradient id="ccLogoGrad" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#ff4da6" />
                  <stop offset="100%" stopColor="#b026ff" />
                </linearGradient>
              </defs>
              <circle cx="18" cy="18" r="16" fill="url(#ccLogoGrad)" />
              <path
                d="M18 27a9 9 0 1 1 6.36-15.36"
                stroke="#fff"
                strokeWidth="2.8"
                strokeLinecap="round"
              />
              <path
                d="M18 21.5s-3.5-2.3-3.5-4.6a2.1 2.1 0 0 1 3.5-1.5 2.1 2.1 0 0 1 3.5 1.5c0 2.3-3.5 4.6-3.5 4.6Z"
                fill="#fff"
              />
            </svg>
          </span>
          <span className="cc-gallery-brand-name">
            Campus <em>Crush</em>
          </span>
        </div>

        <div className="cc-gallery-title-wrap">
          <h1>
            <span className="cc-title-pink">Premium</span>{' '}
            <span className="cc-title-gold">Theme</span>{' '}
            <span className="cc-title-white">Collection</span>
          </h1>
          <p>
            Customize your Campus Crush experience <span className="cc-title-heart">♥</span>
          </p>
        </div>

        <div className="cc-gallery-plus-pill">
          <span className="cc-gallery-plus-crown" aria-hidden="true">
            <svg viewBox="0 0 24 24" className="w-4 h-4" fill="currentColor">
              <path d="M3 18h18v2H3v-2Zm0-2 2-9 5 4 2-6 2 6 5-4 2 9H3Z" />
            </svg>
          </span>
          <div>
            <strong>Campus Crush Plus</strong>
            <small>Unlock all premium themes</small>
          </div>
        </div>
      </header>

      <section className="cc-gallery-grid" aria-label="Premium themes grid">
        {premiumThemes.map((theme) => (
          <div key={theme.id} className="cc-gallery-cell">
            <div className="cc-gallery-cell-head">
              <span className="cc-gallery-cell-title">
                {theme.sortOrder}. {theme.name}
              </span>
              {theme.badge === 'Top Pick' && (
                <span className="cc-gallery-top-pick">
                  <svg viewBox="0 0 24 24" className="w-3 h-3" fill="currentColor" aria-hidden="true">
                    <path d="M3 18h18v2H3v-2Zm0-2 2-9 5 4 2-6 2 6 5-4 2 9H3Z" />
                  </svg>
                  Top Pick
                </span>
              )}
            </div>
            <div className="cc-gallery-dots" aria-hidden="true">
              {theme.palette.map((hex, i) => (
                <span key={`${theme.id}-${i}`} style={{ backgroundColor: hex }} />
              ))}
            </div>
            <PhoneCard
              theme={theme}
              artMode={artMode}
              showDebug={showDebug}
              reduceEffects={reduceEffects}
            />
          </div>
        ))}
      </section>

      <footer className="cc-gallery-footer">
        <div className="cc-gallery-features">
          {FEATURES.map((feat, idx) => (
            <div key={feat.label} className="cc-gallery-feature-item">
              {idx > 0 && <span className="cc-gallery-divider" aria-hidden="true" />}
              <span className="cc-gallery-feature-icon" aria-hidden="true">
                <FeatureIcon icon={feat.icon} />
              </span>
              <span className="cc-gallery-feature-text">
                <strong>{feat.label}</strong>
                {feat.sub && <small>{feat.sub}</small>}
              </span>
            </div>
          ))}
        </div>

        <button
          type="button"
          className="cc-gallery-go-premium"
          onClick={() => {
            lastTriggerRef.current =
              document.activeElement instanceof HTMLElement ? document.activeElement : null;
            setPremiumOpen(true);
          }}
        >
          <svg viewBox="0 0 24 24" className="w-4 h-4" fill="currentColor" aria-hidden="true">
            <path d="M3 18h18v2H3v-2Zm0-2 2-9 5 4 2-6 2 6 5-4 2 9H3Z" />
          </svg>
          Go Premium <span aria-hidden="true">→</span>
        </button>
      </footer>
    </div>
  );

  return (
    <main className="cc-gallery-page">
      {isCompare && (
        <div className="cc-compare-toolbar" role="region" aria-label="Mockup comparison controls">
          <label className="cc-compare-slider">
            <span>Mockup Overlay: {overlayOpacity}%</span>
            <input
              type="range"
              aria-label="Mockup overlay opacity"
              min={0}
              max={100}
              value={overlayOpacity}
              onChange={(e) => setOverlayOpacity(Number(e.target.value))}
            />
          </label>
          <button
            type="button"
            className={`cc-compare-btn ${sideBySide ? 'is-active' : ''}`}
            onClick={() => setSideBySide((v) => !v)}
          >
            {sideBySide ? 'Exit Side by Side' : 'Side by Side'}
          </button>
        </div>
      )}

      {sideBySide ? (
        <div className="cc-compare-split">
          <div className="cc-compare-pane">
            <span className="cc-compare-label">Reference Mockup</span>
            <img
              src="/lab-temp/reference-mockup.png"
              alt="Reference mockup"
              className="cc-compare-ref-img"
            />
          </div>
          <div className="cc-compare-pane">
            <span className="cc-compare-label">Live /gallery</span>
            {board}
          </div>
        </div>
      ) : (
        <div className="cc-gallery-stage">
          {board}
          {isCompare && overlayOpacity > 0 && (
            <img
              src="/lab-temp/reference-mockup.png"
              alt=""
              aria-hidden="true"
              className="cc-compare-overlay"
              style={{ opacity: overlayOpacity / 100 }}
            />
          )}
        </div>
      )}
      {premiumOpen && (
        <div
          className="cc-premium-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="cc-gallery-premium-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) closePremiumModal();
          }}
        >
          <div className="cc-premium-modal" ref={modalRef}>
            <span className="cc-premium-modal-crown" aria-hidden="true">
              ♛
            </span>
            <h3 id="cc-gallery-premium-title">Campus Crush Plus जल्द आ रहा है</h3>
            <p>
              प्रीमियम थीम्स, चैट वॉलपेपर, प्रोफ़ाइल फ़्रेम और लाइव इफ़ेक्ट्स जल्द उपलब्ध होंगे।
            </p>
            <button
              ref={modalCloseBtnRef}
              type="button"
              className="cc-premium-modal-close"
              onClick={closePremiumModal}
            >
              ठीक है
            </button>
          </div>
        </div>
      )}
    </main>
  );
}
