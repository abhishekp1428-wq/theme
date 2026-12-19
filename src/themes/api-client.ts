import type { ThemeManifestEntry } from './types';

export interface ThemeWithLock extends ThemeManifestEntry {
  locked: boolean;
}

export interface ThemesResponse {
  current_theme_id: string;
  themes: ThemeWithLock[];
}

export interface ThemeEntitlement {
  plan: 'free' | 'plus';
  status: 'active' | 'expired';
  expires_at: string | null;
}

export class ThemeApiError extends Error {
  status: number;
  code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.name = 'ThemeApiError';
    this.status = status;
    this.code = code;
  }
}

export interface ThemeApiClient {
  getThemes(): Promise<ThemesResponse>;
  setTheme(themeId: string): Promise<{ theme_id: string }>;
  getEntitlement(): Promise<ThemeEntitlement>;
}
