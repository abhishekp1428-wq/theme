export type PlanId = 'free' | 'crush_weekly' | 'crush_plus_monthly';

export interface LikeQuotaResponse {
  planId: PlanId;
}

export interface ThemeSettingsPatch {
  themeId: string;
}

export interface ThemeSettingsResponse {
  themeId: string;
}

export interface ProblemDetails {
  type: string;
  title: string;
  status: number;
  code: string;
  detail?: string;
}

export function hasPremiumThemeAccess(planId: PlanId | null | undefined): boolean {
  return planId === 'crush_plus_monthly';
}

export class ThemeApiError extends Error {
  readonly type: string;
  readonly title: string;
  readonly status: number;
  readonly code: string;
  readonly detail?: string;

  constructor(problem: ProblemDetails) {
    super(problem.detail ?? problem.title);
    this.name = 'ThemeApiError';
    this.type = problem.type;
    this.title = problem.title;
    this.status = problem.status;
    this.code = problem.code;
    if (problem.detail !== undefined) {
      this.detail = problem.detail;
    }
  }

  toProblemDetails(): ProblemDetails {
    return {
      type: this.type,
      title: this.title,
      status: this.status,
      code: this.code,
      ...(this.detail !== undefined ? { detail: this.detail } : {}),
    };
  }
}

export interface ThemeApiClient {
  getLikeQuota(): Promise<LikeQuotaResponse>;
  updateSettings(patch: ThemeSettingsPatch): Promise<ThemeSettingsResponse>;
  getSettings?(): Promise<ThemeSettingsResponse>;
}
