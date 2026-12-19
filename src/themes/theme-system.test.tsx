import { describe, expect, it, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor, cleanup } from '@testing-library/react';
import { ThemeProvider, useThemeContext } from './ThemeProvider';
import { ThemeErrorBoundary } from './ThemeErrorBoundary';
import { sanitizeThemeId } from './useTheme';
import { ThemePicker } from './ThemePicker/ThemePicker';
import { ThemeApiError, type ThemeApiClient } from './api-client';
import manifest from './generated/manifest.json';
import type { ThemeManifestEntry } from './types';

const REGISTRY = manifest as ThemeManifestEntry[];

function TestHarness() {
  const {
    theme,
    appliedId,
    previewId,
    themes,
    lockedIds,
    error,
    applyTheme,
    previewTheme,
    clearPreview,
    refreshFromServer,
  } = useThemeContext();

  return (
    <div>
      <span data-testid="active-id">{theme.id}</span>
      <span data-testid="applied-id">{appliedId}</span>
      {error && <span data-testid="error-msg">{error}</span>}
      <button type="button" onClick={() => void applyTheme('unknown-id-422')}>
        Trigger 422
      </button>
      <button type="button" onClick={() => void applyTheme('midnight-rose')}>
        Trigger 403
      </button>
      <button type="button" onClick={() => void refreshFromServer()}>
        Refresh
      </button>
      <ThemePicker
        themes={themes}
        activeId={theme.id}
        appliedId={appliedId}
        previewId={previewId}
        lockedIds={lockedIds}
        onSelect={(id) => void applyTheme(id)}
        onPreview={previewTheme}
        onApply={(id) => void applyTheme(id)}
        onCancelPreview={clearPreview}
      />
    </div>
  );
}

describe('theme system', () => {
  beforeEach(() => {
    cleanup();
    localStorage.clear();
    document.documentElement.removeAttribute('data-theme');
  });

  it('sanitizes corrupted localStorage values to default', () => {
    expect(sanitizeThemeId('')).toBe('default');
    expect(sanitizeThemeId('a'.repeat(40))).toBe('default');
    expect(sanitizeThemeId('<script>alert(1)</script>')).toBe('default');
    expect(sanitizeThemeId('{"broken":')).toBe('default');
    expect(sanitizeThemeId('midnight-rose')).toBe('midnight-rose');
  });

  it('server wins over cached localStorage on mount and reverts on entitlement expiry', async () => {
    localStorage.setItem('cc-theme-id', 'midnight-rose');
    let expired = false;
    const api: ThemeApiClient = {
      getThemes: vi.fn(async () => ({
        current_theme_id: expired ? 'default' : 'aurora-borealis',
        themes: REGISTRY.map((t) => ({ ...t, locked: t.tier === 'premium' && expired })),
      })),
      setTheme: vi.fn(async (id) => ({ theme_id: id })),
      getEntitlement: vi.fn(async () => ({
        plan: expired ? ('free' as const) : ('plus' as const),
        status: expired ? ('expired' as const) : ('active' as const),
        expires_at: null,
      })),
    };

    render(
      <ThemeProvider apiClient={api}>
        <TestHarness />
      </ThemeProvider>,
    );

    await waitFor(() => {
      expect(screen.getByTestId('active-id')).toHaveTextContent('aurora-borealis');
    });

    expired = true;
    fireEvent.click(screen.getByText('Refresh'));

    await waitFor(() => {
      expect(screen.getByTestId('active-id')).toHaveTextContent('default');
    });
  });

  it('previews locked theme and reverts on Cancel Preview', async () => {
    const api: ThemeApiClient = {
      getThemes: vi.fn(async () => ({
        current_theme_id: 'default',
        themes: REGISTRY.map((t) => ({ ...t, locked: t.tier === 'premium' })),
      })),
      setTheme: vi.fn(async (id) => ({ theme_id: id })),
      getEntitlement: vi.fn(async () => ({
        plan: 'free' as const,
        status: 'active' as const,
        expires_at: null,
      })),
    };

    render(
      <ThemeProvider apiClient={api}>
        <TestHarness />
      </ThemeProvider>,
    );

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /Midnight Rose premium theme \(Locked\)/i })).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: /Midnight Rose premium theme \(Locked\)/i }));
    expect(screen.getByTestId('active-id')).toHaveTextContent('midnight-rose');
    expect(screen.getByText('Go Premium')).toBeInTheDocument();

    fireEvent.click(screen.getByText('Cancel Preview'));
    expect(screen.getByTestId('active-id')).toHaveTextContent('default');
  });

  it('handles 403 premium_required and 422 unknown_theme without crashing', async () => {
    const api: ThemeApiClient = {
      getThemes: vi.fn(async () => ({
        current_theme_id: 'default',
        themes: REGISTRY.map((t) => ({ ...t, locked: t.tier === 'premium' })),
      })),
      setTheme: vi.fn(async (id) => {
        if (id === 'midnight-rose') throw new ThemeApiError(403, 'premium_required', 'Plus required');
        throw new ThemeApiError(422, 'unknown_theme', 'Unknown theme');
      }),
      getEntitlement: vi.fn(async () => ({
        plan: 'free' as const,
        status: 'active' as const,
        expires_at: null,
      })),
    };

    render(
      <ThemeProvider apiClient={api}>
        <TestHarness />
      </ThemeProvider>,
    );

    fireEvent.click(screen.getByText('Trigger 403'));
    await waitFor(() => {
      expect(screen.getByTestId('error-msg')).toHaveTextContent('Plus required');
      expect(screen.getByTestId('active-id')).toHaveTextContent('default');
    });

    fireEvent.click(screen.getByText('Trigger 422'));
    await waitFor(() => {
      expect(screen.getByTestId('error-msg')).toHaveTextContent('Unknown theme');
    });
  });

  it('keeps only the last selected theme on rapid switching', async () => {
    const api: ThemeApiClient = {
      getThemes: vi.fn(async () => ({
        current_theme_id: 'default',
        themes: REGISTRY.map((t) => ({ ...t, locked: false })),
      })),
      setTheme: vi.fn(
        (id: string) =>
          new Promise<{ theme_id: string }>((resolve) =>
            setTimeout(() => resolve({ theme_id: id }), id === 'aurora-borealis' ? 30 : 5),
          ),
      ),
      getEntitlement: vi.fn(async () => ({
        plan: 'plus' as const,
        status: 'active' as const,
        expires_at: null,
      })),
    };

    render(
      <ThemeProvider apiClient={api}>
        <TestHarness />
      </ThemeProvider>,
    );

    fireEvent.click(screen.getByRole('button', { name: /Aurora Borealis/i }));
    fireEvent.click(screen.getByRole('button', { name: /Solar Flare/i }));

    await waitFor(() => {
      expect(screen.getByTestId('active-id')).toHaveTextContent('solar-flare');
    });
  });

  it('ThemeErrorBoundary resets to default on render error', () => {
    function Boom(): never {
      throw new Error('boom');
    }
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    render(
      <ThemeErrorBoundary fallback={<span>Recovered</span>}>
        <Boom />
      </ThemeErrorBoundary>,
    );
    expect(screen.getByText('Recovered')).toBeInTheDocument();
    expect(document.documentElement.getAttribute('data-theme')).toBe('default');
    spy.mockRestore();
  });
});
