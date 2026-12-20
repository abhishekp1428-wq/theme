import { useCallback, useEffect, useRef, useState } from 'react';
import manifest from './generated/manifest.json';
import type { ThemeManifestEntry } from './types';
import { ThemeApiError, type ThemeApiClient, type ThemeEntitlement } from './api-client';

const REGISTRY = manifest as ThemeManifestEntry[];
const STORAGE_KEY = 'cc-theme-id';
const VALID_IDS = new Set(REGISTRY.map((t) => t.id));

export function sanitizeThemeId(raw: unknown): string {
  if (typeof raw !== 'string' || raw.length === 0 || raw.length > 32) return 'default';
  if (!/^[a-z0-9-]+$/.test(raw)) return 'default';
  return VALID_IDS.has(raw) ? raw : 'default';
}

function readStoredThemeId(): string {
  try {
    return sanitizeThemeId(localStorage.getItem(STORAGE_KEY));
  } catch {
    return 'default';
  }
}

function writeStoredThemeId(id: string) {
  try {
    localStorage.setItem(STORAGE_KEY, id);
  } catch {
    // ignore storage errors
  }
}

export function useTheme(apiClient?: ThemeApiClient) {
  const [appliedId, setAppliedId] = useState<string>(() => readStoredThemeId());
  const [previewId, setPreviewId] = useState<string | null>(null);
  const [lockedIds, setLockedIds] = useState<Set<string>>(() => new Set());
  const [entitlement, setEntitlement] = useState<ThemeEntitlement | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [reduceEffects, setReduceEffects] = useState<boolean>(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });

  const requestSeq = useRef(0);
  const mountedRef = useRef(true);
  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const activeId = previewId ?? appliedId;
  const theme = (REGISTRY.find((t) => t.id === activeId) ?? REGISTRY[0])!;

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
      const [themesRes, entRes] = await Promise.all([
        apiClient.getThemes(),
        apiClient.getEntitlement(),
      ]);
      if (!mountedRef.current || seq !== requestSeq.current) return;
      setEntitlement(entRes);
      const locked = new Set(
        themesRes.themes.filter((t) => t.locked && VALID_IDS.has(t.id)).map((t) => t.id),
      );
      setLockedIds(locked);
      const serverId = sanitizeThemeId(themesRes.current_theme_id);
      const resolvedId =
        entRes.status === 'expired' || locked.has(serverId) ? 'default' : serverId;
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
        const res = await apiClient.setTheme(nextId);
        if (!mountedRef.current || seq !== requestSeq.current) return false;
        const safe = sanitizeThemeId(res.theme_id);
        setPreviewId(null);
        setAppliedId(safe);
        return true;
      } catch (err) {
        if (!mountedRef.current || seq !== requestSeq.current) return false;
        if (err instanceof ThemeApiError) {
          setError(err.message);
        } else {
          setError('Failed to apply theme.');
        }
        setPreviewId(null);
        return false;
      }
    },
    [apiClient],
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
    entitlement,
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
