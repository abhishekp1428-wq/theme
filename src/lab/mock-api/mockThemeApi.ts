import manifest from '@/themes/generated/manifest.json';
import {
  ThemeApiError,
  type ThemeApiClient,
  type ThemeEntitlement,
  type ThemesResponse,
} from '@/themes/api-client';
import type { ThemeManifestEntry } from '@/themes/types';

const REGISTRY = manifest as ThemeManifestEntry[];
const VALID_IDS = new Set(REGISTRY.map((t) => t.id));

export class MockThemeApi implements ThemeApiClient {
  private currentThemeId = 'default';
  private hasPlus = false;
  private expired = false;

  setPlus(enabled: boolean) {
    this.hasPlus = enabled;
    if (enabled) this.expired = false;
  }

  expireEntitlement() {
    this.hasPlus = false;
    this.expired = true;
    this.currentThemeId = 'default';
  }

  async getThemes(): Promise<ThemesResponse> {
    const unlocked = this.hasPlus && !this.expired;
    return {
      current_theme_id: this.currentThemeId,
      themes: REGISTRY.map((t) => ({
        ...t,
        locked: t.tier === 'premium' && !unlocked,
      })),
    };
  }

  async setTheme(themeId: string): Promise<{ theme_id: string }> {
    if (typeof themeId !== 'string' || !VALID_IDS.has(themeId)) {
      throw new ThemeApiError(422, 'unknown_theme', 'Unknown theme id');
    }
    const entry = REGISTRY.find((t) => t.id === themeId)!;
    const unlocked = this.hasPlus && !this.expired;
    if (entry.tier === 'premium' && !unlocked) {
      throw new ThemeApiError(403, 'premium_required', 'Campus Crush Plus required');
    }
    this.currentThemeId = themeId;
    return { theme_id: themeId };
  }

  async getEntitlement(): Promise<ThemeEntitlement> {
    return {
      plan: this.hasPlus && !this.expired ? 'plus' : 'free',
      status: this.expired ? 'expired' : 'active',
      expires_at: this.hasPlus && !this.expired ? '2027-01-01T00:00:00Z' : null,
    };
  }
}
