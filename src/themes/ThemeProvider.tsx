import { createContext, useContext, useEffect, type ReactNode } from 'react';
import { useTheme } from './useTheme';
import type { ThemeApiClient } from './api-client';

const ThemeContext = createContext<ReturnType<typeof useTheme> | null>(null);

export function ThemeProvider({
  children,
  apiClient,
}: {
  children: ReactNode;
  apiClient?: ThemeApiClient;
}) {
  const value = useTheme(apiClient);
  useEffect(() => {
    const bg = getComputedStyle(document.documentElement).getPropertyValue('--cc-bg').trim();
    if (!bg) return;
    let meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
    if (!meta) {
      meta = document.createElement('meta');
      meta.name = 'theme-color';
      document.head.appendChild(meta);
    }
    meta.content = bg;
  }, [value.theme.id]);
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useThemeContext() {
  const value = useContext(ThemeContext);
  if (!value) throw new Error('useThemeContext must be used within ThemeProvider');
  return value;
}
