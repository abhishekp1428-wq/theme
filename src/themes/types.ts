export type ThemeTier = 'free' | 'premium';
export type ThemeEffect = 'none' | 'petals' | 'aurora' | 'stars' | 'blossoms' | 'clouds' | 'goldSmoke' | 'circuit' | 'embers' | 'snow';
export interface ThemeManifestEntry {
  id: string;
  name: string;
  tier: ThemeTier;
  sortOrder: number;
  palette: [string, string, string, string];
  badge?: 'Top Pick';
  assets?: { hero: string; heroSm?: string; wallpaper: string; frame: string };
  effect?: ThemeEffect;
}
