import { useCallback, useEffect, useRef, useState } from 'react';
import manifest from './generated/manifest.json';
import type { ThemeManifestEntry } from './types';
import {
  ThemeApiError,
  hasPremiumThemeAccess,
  type LikeQuotaResponse,
  type ThemeApiClient,
} from './api-client';

const REGISTRY = manifest as ThemeManifestEntry[];
const FALLBACK_THEME: ThemeManifestEntry = REGISTRY[0] ?? {
  id: 'default',
  name: 'Default',
  tier: 'free',
  sortOrder: 0,
  palette: ['#21081d', '#2d1028', '#ff1a7d', '#fff1f0'],
  effect: 'none',
};
export const THEME_STORAGE_KEY = 'cc-theme';
const VALID_IDS = new Set(REGISTRY.map((t) => t.id));
const PREMIUM_IDS = new Set(REGISTRY.filter((t) => t.tier === 'premium').map((t) => t.id));

export function sanitizeThemeId(raw: unknown): string {
  if (typeof raw !== 'string' || raw.length === 0 || raw.length > 32) return 'default';
  if (!/^[a-z0-9-]+$/.test(raw)) return 'default';
  return VALID_IDS.has(raw) ? raw : 'default';
}

function readStoredThemeId(): string {
  try {
    return sanitizeThemeId(localStorage.getItem(THEME_STORAGE_KEY));
  } catch {
    return 'default';
  }
}

function writeStoredThemeId(id: string) {
  try {
    localStorage.setItem(THEME_STORAGE_KEY, id);
  } catch {
    // ignore storage errors
  }
}

export function useTheme(apiClient?: ThemeApiClient) {
  const [appliedId, setAppliedId] = useState<string>(() => readStoredThemeId());
  const [previewId, setPreviewId] = useState<string | null>(null);
  const [lockedIds, setLockedIds] = useState<Set<string>>(() => new Set());
  const [likeQuota, setLikeQuota] = useState<LikeQuotaResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [reduceEffects, setReduceEffects] = useState<boolean>(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });

  const appliedIdRef = useRef(appliedId);
  appliedIdRef.current = appliedId;
  const requestSeq = useRef(0);
  const mountedRef = useRef(true);
  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const activeId = previewId ?? appliedId;
  const theme = REGISTRY.find((t) => t.id === activeId) ?? FALLBACK_THEME;
  const hasPlus = hasPremiumThemeAccess(likeQuota?.planId);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme.id);
    if (!previewId) {
      writeStoredThemeId(theme.id);
    }
  }, [theme.id, previewId]);

  const refreshFromServer = useCallback(async () => {
    if (!apiClient) return;
    const seq = ++requestSeq.current;
    try {
      const [quotaRes, settingsRes] = await Promise.all([
        apiClient.getLikeQuota(),
        apiClient.getSettings ? apiClient.getSettings() : Promise.resolve(null),
      ]);
      if (!mountedRef.current || seq !== requestSeq.current) return;
      setLikeQuota(quotaRes);
      const unlocked = hasPremiumThemeAccess(quotaRes.planId);
      const locked = unlocked ? new Set<string>() : new Set(PREMIUM_IDS);
      setLockedIds(locked);

      const candidateId = settingsRes
        ? sanitizeThemeId(settingsRes.themeId)
        : sanitizeThemeId(appliedIdRef.current);
      const resolvedId = locked.has(candidateId) ? 'default' : candidateId;
      setAppliedId(resolvedId);
      setPreviewId(null);
      writeStoredThemeId(resolvedId);
    } catch {
      // keep local state if server unreachable
    }
  }, [apiClient]);

  useEffect(() => {
    void refreshFromServer();
  }, [refreshFromServer]);

  const applyTheme = useCallback(
    async (nextId: string) => {
      const seq = ++requestSeq.current;
      setError(null);
      if (!apiClient) {
        const safe = sanitizeThemeId(nextId);
        setPreviewId(null);
        setAppliedId(safe);
        return true;
      }
      try {
        const res = await apiClient.updateSettings({ themeId: nextId });
        if (!mountedRef.current || seq !== requestSeq.current) return false;
        const safe = sanitizeThemeId(res.themeId);
        setPreviewId(null);
        setAppliedId(safe);
        return true;
      } catch (err) {
        if (!mountedRef.current || seq !== requestSeq.current) return false;
        if (err instanceof ThemeApiError) {
          setError(err.message);
          if (err.status === 402 && lockedIds.size === 0) {
            setLockedIds(new Set(PREMIUM_IDS));
          }
        } else {
          setError('Failed to apply theme.');
        }
        setPreviewId(null);
        return false;
      }
    },
    [apiClient, lockedIds.size],
  );

  const setThemeId = useCallback(
    (nextId: string) => {
      void applyTheme(nextId);
    },
    [applyTheme],
  );

  const previewTheme = useCallback((id: string) => {
    setError(null);
    setPreviewId(sanitizeThemeId(id));
  }, []);

  const clearPreview = useCallback(() => {
    setPreviewId(null);
    setError(null);
  }, []);

  return {
    theme,
    appliedId,
    previewId,
    themes: REGISTRY,
    lockedIds,
    likeQuota,
    hasPlus,
    error,
    reduceEffects,
    setReduceEffects,
    setThemeId,
    applyTheme,
    previewTheme,
    clearPreview,
    refreshFromServer,
  };
}
