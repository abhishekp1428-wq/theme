import type { ThemeManifestEntry } from '../types';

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
}: ThemePickerProps) {
  const currentApplied = appliedId ?? activeId;
  const isPreviewingLocked = Boolean(previewId && lockedIds.has(previewId));

  return (
    <div className="cc-picker-wrap">
      <div className="cc-picker-grid" role="listbox" aria-label="Appearance themes">
        {themes.map((t) => {
          const isLocked = lockedIds.has(t.id);
          const isApplied = currentApplied === t.id;
          const isSelected = activeId === t.id;

          return (
            <button
              key={t.id}
              type="button"
              aria-pressed={isSelected}
              aria-label={`${t.name} ${t.tier} theme (${isLocked ? 'Locked' : 'Unlocked'})${isApplied ? ', Active' : ''}`}
              className={`cc-picker-card ${isSelected ? 'is-selected' : ''} ${isLocked ? 'is-locked' : ''}`}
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
            <button type="button" className="cc-picker-go-premium">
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
    </div>
  );
}
