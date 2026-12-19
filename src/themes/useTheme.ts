import { useEffect, useState } from 'react';
import type { ThemeManifestEntry } from './types';
import themeManifest from './generated/manifest.json';

const themes = themeManifest as ThemeManifestEntry[];
export function useTheme() {
  const [themeId, setThemeId] = useState(() => localStorage.getItem('cc-theme') ?? 'midnight-rose');
  const theme = themes.find((item) => item.id === themeId) ?? themes.find((item) => item.id === 'default');
  if (!theme) throw new Error('Theme manifest has no themes. Run npm run generate.');
  useEffect(() => {
    document.documentElement.dataset.theme = theme.id;
    localStorage.setItem('cc-theme', theme.id);
  }, [theme.id]);
  return { theme, themes, setThemeId };
}
