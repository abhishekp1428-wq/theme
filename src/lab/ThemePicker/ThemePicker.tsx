import type { ThemeManifestEntry } from '@/themes/types';
export function ThemePicker({ themes, activeId, onSelect }: { themes: ThemeManifestEntry[]; activeId: string; onSelect: (id: string) => void }) {
  return <div className="theme-grid" role="group" aria-label="Theme collection">
    {themes.map((theme) => <button className={`theme-tile${activeId === theme.id ? ' selected' : ''}`} type="button" key={theme.id} aria-label={`${theme.name} ${theme.tier} theme`} aria-pressed={activeId === theme.id} onClick={() => onSelect(theme.id)}>
      <span className="tile-preview" style={{ background: `linear-gradient(145deg, ${theme.palette[0]}, ${theme.palette[1]})` }}>
        <img src={theme.assets?.frame} alt="" className="tile-frame" />
        <span className="tile-swatches">{theme.palette.map((color) => <i key={color} style={{ backgroundColor: color }} />)}</span>
        {theme.badge && <span className="badge">{theme.badge}</span>}
      </span>
      <span className="tile-meta"><span><strong>{theme.name}</strong><small>{theme.tier === 'premium' ? 'PREMIUM' : 'FREE'}</small></span><span className="check">{activeId === theme.id ? '✓' : '+'}</span></span>
    </button>)}
  </div>;
}
