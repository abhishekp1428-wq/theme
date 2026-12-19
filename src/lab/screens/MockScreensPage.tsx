import { useState } from 'react';
import { useThemeContext } from '@/themes/ThemeProvider';
import { ThemePicker } from '@/themes/ThemePicker/ThemePicker';
import { EffectLayer } from '@/themes/effects';
import { ProfileAvatar } from '../ProfileAvatar';

export function MockScreensPage() {
  const {
    theme,
    themes,
    appliedId,
    previewId,
    lockedIds,
    entitlement,
    reduceEffects,
    setReduceEffects,
    applyTheme,
    previewTheme,
    clearPreview,
  } = useThemeContext();
  const hasPlus = entitlement?.plan === 'plus' && entitlement?.status === 'active';

  const [tab, setTab] = useState<'campus' | 'discover' | 'matches' | 'chats' | 'profile'>('campus');
  const [sheetOpen, setSheetOpen] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [note, setNote] = useState('');

  return (
    <main
      style={{
        minHeight: '100dvh',
        background: 'var(--cc-bg)',
        color: 'var(--cc-text)',
        padding: '16px',
        fontFamily: 'system-ui, -apple-system, sans-serif',
      }}
    >
      <header
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12,
          padding: '12px 16px',
          borderRadius: 16,
          background: 'var(--cc-surface)',
          border: '1px solid var(--cc-border)',
          marginBottom: 16,
        }}
      >
        <div>
          <strong>Mock Screens · {theme.name}</strong>
          <div style={{ fontSize: '0.8rem', color: 'var(--cc-text-muted)' }}>
            Testing --cc-* tokens across all app surfaces
          </div>
        </div>
        <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.85rem' }}>
          <input
            type="checkbox"
            checked={reduceEffects}
            onChange={(e) => setReduceEffects(e.target.checked)}
          />
          Reduce effects
        </label>
      </header>

      <section style={{ marginBottom: 20 }}>
        <ThemePicker
          themes={themes}
          activeId={theme.id}
          appliedId={appliedId}
          previewId={previewId}
          lockedIds={lockedIds}
          onSelect={(id) => void applyTheme(id)}
          onPreview={previewTheme}
          onApply={(id) => void applyTheme(id)}
          onCancelPreview={clearPreview}
        />
      </section>

      <section
        style={{
          position: 'relative',
          maxWidth: 420,
          margin: '0 auto',
          borderRadius: 24,
          background: 'var(--cc-bg)',
          border: '1.5px solid var(--cc-border)',
          boxShadow: reduceEffects ? 'none' : '0 0 24px var(--cc-glow)',
          overflow: 'hidden',
          padding: 14,
          display: 'flex',
          flexDirection: 'column',
          gap: 12,
        }}
      >
        <EffectLayer effect={theme.effect} enabled={hasPlus} reduceEffects={reduceEffects} />
        {tab === 'campus' && (
          <>
            <div
              style={{
                borderRadius: 16,
                padding: 16,
                backgroundImage: 'var(--cc-hero-image)',
                backgroundSize: 'cover',
                border: '1px solid var(--cc-border)',
              }}
            >
              <h2 style={{ margin: 0, fontSize: '1.1rem' }}>Find your connection ♥</h2>
              <p style={{ margin: '4px 0 12px', color: 'var(--cc-text-muted)', fontSize: '0.85rem' }}>
                Meet, connect and make memories.
              </p>
              <button
                type="button"
                onClick={() => setToast('Exploring Campus!')}
                style={{
                  width: '100%',
                  minHeight: 44,
                  borderRadius: 999,
                  border: 'none',
                  background: 'var(--cc-cta-bg)',
                  color: 'var(--cc-cta-text)',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                Explore Campus →
              </button>
            </div>

            <article
              style={{
                borderRadius: 14,
                padding: 12,
                background: 'var(--cc-surface)',
                border: '1px solid var(--cc-border)',
              }}
            >
              <strong>Campus Post</strong>
              <p style={{ margin: '4px 0 8px', color: 'var(--cc-text-muted)', fontSize: '0.85rem' }}>
                Coffee at the canteen after 4 PM?
              </p>
              <div style={{ display: 'flex', gap: 8 }}>
                <button type="button" onClick={() => setSheetOpen(true)}>
                  Pick Music
                </button>
                <button type="button" onClick={() => setModalOpen(true)}>
                  Open Modal
                </button>
              </div>
            </article>

            <aside
              style={{
                borderRadius: 14,
                padding: 12,
                background: 'var(--cc-surface-2)',
                border: '1px dashed var(--cc-border)',
                fontSize: '0.8rem',
              }}
            >
              <span style={{ color: 'var(--cc-accent)', fontWeight: 700 }}>Sponsored</span>
              <p style={{ margin: '4px 0 0', color: 'var(--cc-text-muted)' }}>
                Ad card placeholder
              </p>
            </aside>
          </>
        )}

        {tab === 'discover' && (
          <div style={{ padding: 16, background: 'var(--cc-surface)', borderRadius: 14 }}>
            <strong>Discover</strong>
            <p style={{ color: 'var(--cc-text-muted)' }}>Swipe & discover people near MITS Gwalior.</p>
          </div>
        )}
        {tab === 'matches' && (
          <div style={{ padding: 16, background: 'var(--cc-surface)', borderRadius: 14 }}>
            <strong>Matches</strong>
            <p style={{ color: 'var(--cc-text-muted)' }}>Your mutual crushes appear here.</p>
          </div>
        )}
        {tab === 'chats' && (
          <div
            data-testid="chats-surface"
            style={{
              position: 'relative',
              padding: 16,
              backgroundColor: 'var(--cc-surface)',
              backgroundImage: hasPlus ? 'var(--cc-chat-wallpaper)' : 'none',
              backgroundSize: 'cover',
              borderRadius: 14,
              overflow: 'hidden',
            }}
          >
            <div
              style={{
                position: 'relative',
                zIndex: 1,
                background: 'rgba(0,0,0,0.35)',
                padding: 10,
                borderRadius: 10,
              }}
            >
              <strong>Chats</strong>
              <p style={{ margin: '6px 0', fontSize: '0.85rem' }}>Hey! Meet at MITS canteen?</p>
            </div>
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Write a message..."
              style={{
                position: 'relative',
                zIndex: 1,
                width: '100%',
                marginTop: 8,
                padding: '10px 12px',
                borderRadius: 10,
                background: 'var(--cc-surface-2)',
                color: 'var(--cc-text)',
                border: '1px solid var(--cc-border)',
              }}
            />
          </div>
        )}
        {tab === 'profile' && (
          <div
            style={{
              padding: 16,
              background: 'var(--cc-surface)',
              borderRadius: 14,
              display: 'flex',
              alignItems: 'center',
              gap: 12,
            }}
          >
            <ProfileAvatar alt="Profile" showFrame={hasPlus} />
            <div>
              <strong>Profile</strong>
              <p style={{ margin: 0, color: 'var(--cc-text-muted)' }}>
                MITS Gwalior · {theme.name}
              </p>
            </div>
          </div>
        )}

        <nav
          aria-label="Mock app navigation"
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(5, 1fr)',
            gap: 4,
            paddingTop: 8,
            borderTop: '1px solid var(--cc-border)',
          }}
        >
          {(['campus', 'discover', 'matches', 'chats', 'profile'] as const).map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => setTab(item)}
              style={{
                minHeight: 44,
                borderRadius: 10,
                border: 'none',
                background: tab === item ? 'var(--cc-nav-active)' : 'transparent',
                color: tab === item ? 'var(--cc-cta-text)' : 'var(--cc-text-muted)',
                fontSize: '0.72rem',
                fontWeight: 600,
                textTransform: 'capitalize',
                cursor: 'pointer',
              }}
            >
              {item}
            </button>
          ))}
        </nav>
      </section>

      {sheetOpen && (
        <div
          role="dialog"
          aria-label="Music picker"
          style={{
            position: 'fixed',
            inset: 'auto 0 0 0',
            padding: 20,
            borderTopLeftRadius: 20,
            borderTopRightRadius: 20,
            background: 'var(--cc-surface-2)',
            borderTop: '1px solid var(--cc-border)',
            zIndex: 70,
          }}
        >
          <strong>Music Picker Bottom Sheet</strong>
          <p style={{ color: 'var(--cc-text-muted)' }}>Select a song for your profile.</p>
          <button type="button" onClick={() => setSheetOpen(false)}>
            Close Sheet
          </button>
        </div>
      )}

      {modalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Sample modal"
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0,0,0,0.6)',
            display: 'grid',
            placeItems: 'center',
            zIndex: 75,
          }}
        >
          <div
            style={{
              padding: 20,
              borderRadius: 16,
              background: 'var(--cc-surface-2)',
              border: '1px solid var(--cc-border)',
              maxWidth: 320,
            }}
          >
            <strong>Theme Modal</strong>
            <p style={{ color: 'var(--cc-text-muted)' }}>Styled with --cc-* tokens.</p>
            <button type="button" onClick={() => setModalOpen(false)}>
              Close Modal
            </button>
          </div>
        </div>
      )}

      {toast && (
        <div
          role="status"
          style={{
            position: 'fixed',
            bottom: 20,
            left: '50%',
            transform: 'translateX(-50%)',
            padding: '8px 16px',
            borderRadius: 999,
            background: 'var(--cc-accent)',
            color: 'var(--cc-cta-text)',
            fontWeight: 700,
          }}
        >
          {toast}
        </div>
      )}
    </main>
  );
}
