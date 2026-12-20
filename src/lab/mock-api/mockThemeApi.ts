import manifest from '@/themes/generated/manifest.json';
import {
  ThemeApiError,
  hasPremiumThemeAccess,
  type LikeQuotaResponse,
  type PlanId,
  type ThemeApiClient,
  type ThemeSettingsPatch,
  type ThemeSettingsResponse,
} from '@/themes/api-client';
import type { ThemeManifestEntry } from '@/themes/types';

const REGISTRY = manifest as ThemeManifestEntry[];
const VALID_IDS = new Set(REGISTRY.map((t) => t.id));

/**
 * Lab-only mock matching the real backend shape:
 * - No GET /v1/themes (theme list comes from client manifest.json)
 * - GET /v1/me/like-quota -> { planId: "free" | "crush_weekly" | "crush_plus_monthly" }
 * - PATCH /v1/me/settings { themeId } -> { themeId } | 422 | 402 application/problem+json
 */
export class MockThemeApi implements ThemeApiClient {
  private themeId = 'default';
  private planId: PlanId = 'free';

  setPlan(planId: PlanId) {
    this.planId = planId;
    if (!hasPremiumThemeAccess(planId)) {
      const current = REGISTRY.find((t) => t.id === this.themeId);
      if (current?.tier === 'premium') {
        this.themeId = 'default';
      }
    }
  }

  setPlus(enabled: boolean) {
    this.setPlan(enabled ? 'crush_plus_monthly' : 'free');
  }

  expireEntitlement() {
    this.setPlan('free');
  }

  getPlan(): PlanId {
    return this.planId;
  }

  /** Mock for GET /v1/me/like-quota */
  async getLikeQuota(): Promise<LikeQuotaResponse> {
    return { planId: this.planId };
  }

  /** Mock for reading current user's saved themeId */
  async getSettings(): Promise<ThemeSettingsResponse> {
    return { themeId: this.themeId };
  }

  /** Mock for PATCH /v1/me/settings { themeId } */
  async updateSettings(patch: ThemeSettingsPatch): Promise<ThemeSettingsResponse> {
    const nextId = patch?.themeId;
    if (typeof nextId !== 'string' || !VALID_IDS.has(nextId)) {
      throw new ThemeApiError({
        type: '/problems/unknown-theme',
        title: 'Unknown theme id',
        status: 422,
        code: 'unknown_theme',
      });
    }
    const entry = REGISTRY.find((t) => t.id === nextId);
    if (!entry) {
      throw new ThemeApiError({
        type: '/problems/unknown-theme',
        title: 'Unknown theme id',
        status: 422,
        code: 'unknown_theme',
      });
    }
    if (entry.tier === 'premium' && !hasPremiumThemeAccess(this.planId)) {
      throw new ThemeApiError({
        type: '/problems/premium-required',
        title: 'Campus Crush Plus required',
        status: 402,
        code: 'premium_required',
      });
    }
    this.themeId = nextId;
    return { themeId: nextId };
  }
}
