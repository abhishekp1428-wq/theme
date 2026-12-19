import { ThemePicker } from '@/themes/ThemePicker/ThemePicker';
import { EffectLayer } from '@/themes/effects';
import { GalleryPage } from './GalleryPage';
import { MockScreensPage } from './screens/MockScreensPage';
import { useThemeContext } from '@/themes/ThemeProvider';
export function App() {
  const { theme, themes, setThemeId } = useThemeContext();
  if (typeof window !== 'undefined') {
    if (window.location.pathname === '/gallery') return <GalleryPage />;
    if (window.location.pathname === '/lab/screens') return <MockScreensPage />;
  }
  return <main className="lab-shell">
    <header className="topbar"><a className="brand" href="#top" aria-label="Campus Crush theme lab"><span className="brand-mark">C</span><span>Campus <b>Crush</b><small>THEME LAB</small></span></a><span className="lab-status"><i /> VISUAL PREVIEW</span></header>
    <section className="intro" id="top"><p className="eyebrow">THEME COLLECTION · 2026</p><h1>Make it <em>your</em> campus.</h1><p>Explore a little mood for every kind of connection.</p></section>
    <section className="preview" aria-label={`${theme.name} live preview`}>
      <div className="preview-backdrop" style={{ backgroundImage: `var(--cc-hero-image)` }} />
      <EffectLayer effect={theme.effect} />
      <div className="preview-head"><span className="preview-brand"><span className="brand-mark">C</span> Campus <b>Crush</b></span><span className="plus">✦ PLUS</span></div>
      <div className="profile"><div className="avatar">A</div><div><strong>Ananya ♡</strong><small>MITS Gwalior</small></div><span className="heart">♥</span></div>
      <div className="preview-card"><strong>Find your connection <span>♥</span></strong><p>Meet, connect and make memories.</p><button type="button">Explore Campus <span>→</span></button></div>
      <nav className="bottom-nav" aria-label="Preview navigation"><span className="active">⌂<small>Campus</small></span><span>◉<small>Discover</small></span><span>♡<small>Matches</small></span><span>◌<small>Chats</small></span><span>♙<small>Profile</small></span></nav>
    </section>
    <section className="collection"><div className="section-heading"><div><p className="eyebrow">PICK YOUR PALETTE</p><h2>Find your vibe</h2></div><span>{themes.length} themes</span></div><ThemePicker themes={themes} activeId={theme.id} onSelect={setThemeId} /></section>
    <footer>Made for the moments that bring us closer <span>♥</span></footer>
  </main>;
}
