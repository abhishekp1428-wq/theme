import { describe, expect, it, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor, cleanup } from '@testing-library/react';
import { ThemeProvider, useThemeContext } from './ThemeProvider';
import { ThemeErrorBoundary } from './ThemeErrorBoundary';
import { sanitizeThemeId } from './useTheme';
import { ThemePicker } from './ThemePicker/ThemePicker';
import { ThemeApiError, type ThemeApiClient, type ThemesResponse } from './api-client';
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

  it('previews locked theme without Apply button, opens Go Premium placeholder modal, and reverts on Cancel Preview', async () => {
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
      expect(
        screen.getByRole('button', { name: /Midnight Rose premium theme \(Locked\)/i }),
      ).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: /Midnight Rose premium theme \(Locked\)/i }));
    expect(screen.getByTestId('active-id')).toHaveTextContent('midnight-rose');
    expect(screen.queryByRole('button', { name: /^Apply$/i })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Go Premium/i })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Go Premium/i }));
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByText('Campus Crush Plus जल्द आ रहा है')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'ठीक है' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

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

  it('falls back to default theme when localStorage contains empty, overly long, script, path-traversal, or broken JSON values', () => {
    const corruptedValues = [
      '',
      'a'.repeat(500),
      '<script>alert(1)</script>',
      '{"broken":',
      '../etc/passwd',
      'midnight-rose"; background:url(https://evil.example)',
    ];

    for (const bad of corruptedValues) {
      cleanup();
      localStorage.setItem('cc-theme-id', bad);
      document.documentElement.removeAttribute('data-theme');

      render(
        <ThemeProvider>
          <TestHarness />
        </ThemeProvider>,
      );

      expect(screen.getByTestId('active-id')).toHaveTextContent('default');
      expect(document.documentElement.getAttribute('data-theme')).toBe('default');
    }
  });

  it('falls back to default cleanly if localStorage.getItem throws', () => {
    const spy = vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('Storage blocked');
    });
    render(
      <ThemeProvider>
        <TestHarness />
      </ThemeProvider>,
    );
    expect(screen.getByTestId('active-id')).toHaveTextContent('default');
    expect(document.documentElement.getAttribute('data-theme')).toBe('default');
    spy.mockRestore();
  });

  it('survives missing CSS custom properties (--cc-bg absent) without crashing', () => {
    const origGetComputedStyle = window.getComputedStyle;
    const spy = vi.spyOn(window, 'getComputedStyle').mockImplementation((el) => {
      const style = origGetComputedStyle(el);
      return {
        ...style,
        getPropertyValue: (prop: string) => (prop === '--cc-bg' ? '' : style.getPropertyValue(prop)),
      } as CSSStyleDeclaration;
    });

    render(
      <ThemeProvider>
        <TestHarness />
      </ThemeProvider>,
    );

    expect(screen.getByTestId('active-id')).toHaveTextContent('default');
    spy.mockRestore();
  });

  it('handles rapid consecutive switches across 5 themes and overlapping server refresh without stale theme', async () => {
    const delays: Record<string, number> = {
      'midnight-rose': 45,
      'aurora-borealis': 35,
      'cobalt-rush': 25,
      'sakura-bloom': 15,
      'ruby-velvet': 5,
    };

    const api: ThemeApiClient = {
      getThemes: vi.fn(
        () =>
          new Promise<ThemesResponse>((resolve) =>
            setTimeout(
              () =>
                resolve({
                  current_theme_id: 'default',
                  themes: REGISTRY.map((t) => ({ ...t, locked: false })),
                }),
              30,
            ),
          ),
      ),
      setTheme: vi.fn(
        (id: string) =>
          new Promise<{ theme_id: string }>((resolve) =>
            setTimeout(() => resolve({ theme_id: id }), delays[id] ?? 10),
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

    fireEvent.click(screen.getByRole('button', { name: /Midnight Rose/i }));
    fireEvent.click(screen.getByRole('button', { name: /Aurora Borealis/i }));
    fireEvent.click(screen.getByRole('button', { name: /Cobalt Rush/i }));
    fireEvent.click(screen.getByRole('button', { name: /Sakura Bloom/i }));
    fireEvent.click(screen.getByRole('button', { name: /Ruby Velvet/i }));

    await waitFor(() => {
      expect(screen.getByTestId('active-id')).toHaveTextContent('ruby-velvet');
      expect(document.documentElement.getAttribute('data-theme')).toBe('ruby-velvet');
    });
  });

  it('supports keyboard arrow navigation in ThemePicker and restores focus on Go Premium modal Escape close', async () => {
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
      expect(
        screen.getByRole('button', { name: /Midnight Rose premium theme \(Locked\)/i }),
      ).toBeInTheDocument();
    });

    const firstCard = screen.getByRole('button', { name: /Default free theme/i });
    const secondCard = screen.getByRole('button', {
      name: /Midnight Rose premium theme \(Locked\)/i,
    });
    expect(secondCard).toHaveTextContent('Locked');

    firstCard.focus();
    fireEvent.keyDown(firstCard, { key: 'ArrowRight' });
    expect(document.activeElement).toBe(secondCard);

    fireEvent.click(secondCard);
    const goPremiumBtn = screen.getByRole('button', { name: /Go Premium/i });
    goPremiumBtn.focus();
    fireEvent.click(goPremiumBtn);

    const closeBtn = screen.getByRole('button', { name: 'ठीक है' });
    expect(document.activeElement).toBe(closeBtn);

    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(document.activeElement).toBe(goPremiumBtn);
  });

  it('gracefully hides a broken thumbnail image in ThemePicker on load error', () => {
    const { container } = render(
      <ThemePicker themes={REGISTRY} activeId="default" onSelect={vi.fn()} />,
    );
    const imgs = container.querySelectorAll<HTMLImageElement>('.cc-picker-mini-img');
    expect(imgs.length).toBeGreaterThan(0);
    const initialCount = imgs.length;

    const firstImg = imgs[0];
    expect(firstImg).toBeDefined();
    fireEvent.error(firstImg!);
    expect(container.querySelectorAll('.cc-picker-mini-img').length).toBe(initialCount - 1);
  });
});

