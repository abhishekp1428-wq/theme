import { useEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from 'react';
import type { ThemeManifestEntry } from '../types';
import './ThemePicker.css';

export interface ThemePickerProps {
  themes: ThemeManifestEntry[];
  activeId: string;
  appliedId?: string;
  previewId?: string | null;
  lockedIds?: Set<string>;
  onSelect: (id: string) => void;
  onPreview?: (id: string) => void;
  onApply?: (id: string) => void;
  onCancelPreview?: () => void;
  onGoPremium?: () => void;
}

export function ThemePicker({
  themes,
  activeId,
  appliedId,
  previewId,
  lockedIds = new Set(),
  onSelect,
  onPreview,
  onApply,
  onCancelPreview,
  onGoPremium,
}: ThemePickerProps) {
  const [premiumOpen, setPremiumOpen] = useState(false);
  const [failedThumbs, setFailedThumbs] = useState<Set<string>>(() => new Set());
  const cardRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const modalRef = useRef<HTMLDivElement | null>(null);
  const modalCloseBtnRef = useRef<HTMLButtonElement | null>(null);
  const lastTriggerRef = useRef<HTMLElement | null>(null);

  const currentApplied = appliedId ?? activeId;
  const isPreviewingLocked = Boolean(previewId && lockedIds.has(previewId));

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

  const handleGoPremium = () => {
    lastTriggerRef.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    onGoPremium?.();
    setPremiumOpen(true);
  };

  const handleGridKeyDown = (index: number, event: ReactKeyboardEvent<HTMLButtonElement>) => {
    let nextIndex: number | null = null;
    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
      nextIndex = (index + 1) % themes.length;
    } else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
      nextIndex = (index - 1 + themes.length) % themes.length;
    } else if (event.key === 'Home') {
      nextIndex = 0;
    } else if (event.key === 'End') {
      nextIndex = themes.length - 1;
    }
    if (nextIndex !== null) {
      event.preventDefault();
      cardRefs.current[nextIndex]?.focus();
    }
  };

  return (
    <div className="cc-picker-wrap">
      <div className="cc-picker-grid" role="group" aria-label="Appearance themes">
        {themes.map((t, index) => {
          const isLocked = lockedIds.has(t.id);
          const isApplied = currentApplied === t.id;
          const isSelected = activeId === t.id;
          const thumbSrc =
            t.assets?.heroSm ?? (t.assets?.hero?.endsWith('.webp') ? t.assets.hero : null);
          const showThumb = Boolean(thumbSrc && !failedThumbs.has(t.id));

          return (
            <button
              key={t.id}
              ref={(el) => {
                cardRefs.current[index] = el;
              }}
              type="button"
              aria-pressed={isSelected}
              aria-label={`${t.name} ${t.tier} theme (${isLocked ? 'Locked' : 'Unlocked'})${isApplied ? ', Active' : ''}`}
              className={`cc-picker-card ${isSelected ? 'is-selected' : ''} ${isLocked ? 'is-locked' : ''}`}
              onKeyDown={(e) => handleGridKeyDown(index, e)}
              onClick={() => {
                if (isLocked && onPreview) {
                  onPreview(t.id);
                } else {
                  onSelect(t.id);
                }
              }}
            >
              <div
                className="cc-picker-mini-preview"
                style={{
                  background: `linear-gradient(135deg, ${t.palette[0]} 0%, ${t.palette[1]} 55%, ${t.palette[2]} 100%)`,
                }}
              >
                {showThumb && thumbSrc && (
                  <img
                    src={thumbSrc}
                    alt=""
                    aria-hidden="true"
                    loading="lazy"
                    className="cc-picker-mini-img"
                    onError={() =>
                      setFailedThumbs((prev) => {
                        const next = new Set(prev);
                        next.add(t.id);
                        return next;
                      })
                    }
                  />
                )}
                {t.badge === 'Top Pick' && <span className="cc-picker-badge">Top Pick</span>}
                {t.tier === 'premium' && (
                  <span className="cc-picker-crown" aria-hidden="true" title="Premium">
                    ♛
                  </span>
                )}
                {isApplied && (
                  <span className="cc-picker-tick" aria-label="Active">
                    ✓
                  </span>
                )}
              </div>

              <div className="cc-picker-meta">
                <strong>{t.name}</strong>
                <span className="cc-picker-lock-label">
                  {isLocked && (
                    <svg
                      viewBox="0 0 16 16"
                      className="cc-picker-lock-icon"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.6"
                      aria-hidden="true"
                    >
                      <rect x="3.5" y="7" width="9" height="6.5" rx="1.5" />
                      <path d="M5.5 7V5a2.5 2.5 0 0 1 5 0v2" />
                    </svg>
                  )}
                  {isLocked ? 'Locked' : isApplied ? 'Active' : 'Unlocked'}
                </span>
              </div>

              <div className="cc-picker-dots" aria-hidden="true">
                {t.palette.map((hex, idx) => (
                  <span key={`${t.id}-${idx}`} style={{ backgroundColor: hex }} />
                ))}
              </div>
            </button>
          );
        })}
      </div>

      {isPreviewingLocked && (
        <div className="cc-picker-preview-bar" role="status">
          <span>Previewing locked theme</span>
          <div className="cc-picker-preview-actions">
            <button type="button" className="cc-picker-go-premium" onClick={handleGoPremium}>
              Go Premium
            </button>
            {onCancelPreview && (
              <button type="button" className="cc-picker-cancel" onClick={onCancelPreview}>
                Cancel Preview
              </button>
            )}
          </div>
        </div>
      )}

      {!isPreviewingLocked && previewId && onApply && (
        <div className="cc-picker-preview-bar">
          <span>Previewing {previewId}</span>
          <div className="cc-picker-preview-actions">
            <button type="button" className="cc-picker-apply" onClick={() => onApply(previewId)}>
              Apply
            </button>
            {onCancelPreview && (
              <button type="button" className="cc-picker-cancel" onClick={onCancelPreview}>
                Cancel
              </button>
            )}
          </div>
        </div>
      )}

      {premiumOpen && (
        <div
          className="cc-premium-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="cc-premium-modal-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) closePremiumModal();
          }}
        >
          <div className="cc-premium-modal" ref={modalRef}>
            <span className="cc-premium-modal-crown" aria-hidden="true">
              ♛
            </span>
            <h3 id="cc-premium-modal-title">Campus Crush Plus जल्द आ रहा है</h3>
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
    </div>
  );
}

