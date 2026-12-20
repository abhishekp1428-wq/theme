import { ThemePicker } from '@/themes/ThemePicker/ThemePicker';
import { GalleryPage } from './GalleryPage';
import { PhoneCard } from './PhoneCard';
import { MockScreensPage } from './screens/MockScreensPage';
import { useThemeContext } from '@/themes/ThemeProvider';

export function App() {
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

  if (typeof window !== 'undefined') {
    if (window.location.pathname === '/gallery') return <GalleryPage />;
    if (window.location.pathname === '/lab/screens') return <MockScreensPage />;
  }

  const hasPlus = entitlement?.plan === 'plus' && entitlement?.status === 'active';

  return (
    <main className="lab-shell">
      <header className="topbar">
        <a className="brand" href="#top" aria-label="Campus Crush theme lab">
          <span className="brand-mark">C</span>
          <span>
            Campus <b>Crush</b>
            <small>THEME LAB</small>
          </span>
        </a>
        <div className="topbar-right">
          <label className="reduce-toggle">
            <input
              type="checkbox"
              checked={reduceEffects}
              onChange={(e) => setReduceEffects(e.target.checked)}
            />
            Reduce effects
          </label>
          <span className="lab-status">
            <i /> VISUAL PREVIEW
          </span>
        </div>
      </header>

      <section className="intro" id="top">
        <p className="eyebrow">THEME COLLECTION · 2026</p>
        <h1>
          Make it <em>your</em> campus.
        </h1>
        <p>Explore a little mood for every kind of connection.</p>
      </section>

      <section className="home-preview-stage" aria-label={`${theme.name} live preview`}>
        <PhoneCard
          theme={theme}
          showFrame={hasPlus}
          effectsEnabled={hasPlus}
          reduceEffects={reduceEffects}
        />
      </section>

      <section className="collection">
        <div className="section-heading">
          <div>
            <p className="eyebrow">PICK YOUR PALETTE</p>
            <h2>Find your vibe</h2>
          </div>
          <span>{themes.length} themes</span>
        </div>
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

      <footer>
        Made for the moments that bring us closer <span>♥</span>
      </footer>
    </main>
  );
}
