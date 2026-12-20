import { Suspense, lazy } from 'react';
import { LazyThemePicker } from '@/themes/ThemePicker';
import { PhoneCard } from './PhoneCard';
import { useThemeContext } from '@/themes/ThemeProvider';

const GalleryPage = lazy(() =>
  import('./GalleryPage').then((m) => ({ default: m.GalleryPage })),
);
const MockScreensPage = lazy(() =>
  import('./screens/MockScreensPage').then((m) => ({ default: m.MockScreensPage })),
);

export function App() {
  const {
    theme,
    themes,
    appliedId,
    previewId,
    lockedIds,
    hasPlus,
    reduceEffects,
    setReduceEffects,
    applyTheme,
    previewTheme,
    clearPreview,
  } = useThemeContext();

  if (typeof window !== 'undefined') {
    if (window.location.pathname === '/gallery') {
      return (
        <Suspense fallback={null}>
          <GalleryPage />
        </Suspense>
      );
    }
    if (window.location.pathname === '/lab/screens') {
      return (
        <Suspense fallback={null}>
          <MockScreensPage />
        </Suspense>
      );
    }
  }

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
        <LazyThemePicker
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
