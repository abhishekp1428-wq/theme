/// <reference types="node" />
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { describe, expect, it, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor, cleanup } from '@testing-library/react';
import { ThemeProvider, useThemeContext } from './ThemeProvider';
import { ThemeErrorBoundary } from './ThemeErrorBoundary';
import { sanitizeThemeId } from './useTheme';
import { ThemePicker } from './ThemePicker/ThemePicker';
import {
  ThemeApiError,
  hasPremiumThemeAccess,
  type PlanId,
  type ThemeApiClient,
  type ThemeSettingsResponse,
} from './api-client';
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
        Trigger 402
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

  it('external public/theme-init.js reads cc-theme against manifest allow-list and defaults on invalid values', () => {
    const indexHtml = fs.readFileSync(path.join(process.cwd(), 'index.html'), 'utf8');
    expect(indexHtml).toContain('<script src="/theme-init.js"></script>');

    const scriptCode = fs.readFileSync(path.join(process.cwd(), 'public/theme-init.js'), 'utf8');
    const runInit = (customStorage?: { getItem: (k: string) => string | null }) => {
      document.documentElement.removeAttribute('data-theme');
      vm.runInNewContext(scriptCode, {
        localStorage: customStorage ?? window.localStorage,
        document: window.document,
      });
      return document.documentElement.getAttribute('data-theme');
    };

    expect(runInit()).toBe('default');

    for (const entry of REGISTRY) {
      localStorage.setItem('cc-theme', entry.id);
      expect(runInit()).toBe(entry.id);
    }

    for (const bad of [
      '',
      'unknown-theme',
      'a'.repeat(120),
      '<script>alert(1)</script>',
      '{"broken":',
      '../etc/passwd',
    ]) {
      localStorage.setItem('cc-theme', bad);
      expect(runInit()).toBe('default');
    }

    expect(
      runInit({
        getItem: () => {
          throw new Error('storage disabled');
        },
      }),
    ).toBe('default');
  });

  it('unlocks premium themes only on crush_plus_monthly (not free or crush_weekly)', async () => {
    expect(hasPremiumThemeAccess('free')).toBe(false);
    expect(hasPremiumThemeAccess('crush_weekly')).toBe(false);
    expect(hasPremiumThemeAccess('crush_plus_monthly')).toBe(true);

    let planId: PlanId = 'crush_weekly';
    const api: ThemeApiClient = {
      getLikeQuota: vi.fn(async () => ({ planId })),
      updateSettings: vi.fn(async ({ themeId }) => ({ themeId })),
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

    planId = 'crush_plus_monthly';
    fireEvent.click(screen.getByText('Refresh'));

    await waitFor(() => {
      expect(
        screen.getByRole('button', { name: /Midnight Rose premium theme \(Unlocked\)/i }),
      ).toBeInTheDocument();
    });
  });

  it('server wins over cached localStorage on mount and reverts on entitlement downgrade/expiry', async () => {
    localStorage.setItem('cc-theme', 'midnight-rose');
    let planId: PlanId = 'crush_plus_monthly';
    const api: ThemeApiClient = {
      getLikeQuota: vi.fn(async () => ({ planId })),
      getSettings: vi.fn(async () => ({
        themeId: planId === 'crush_plus_monthly' ? 'aurora-borealis' : 'aurora-borealis',
      })),
      updateSettings: vi.fn(async ({ themeId }) => ({ themeId })),
    };

    render(
      <ThemeProvider apiClient={api}>
        <TestHarness />
      </ThemeProvider>,
    );

    await waitFor(() => {
      expect(screen.getByTestId('active-id')).toHaveTextContent('aurora-borealis');
    });

    planId = 'crush_weekly';
    fireEvent.click(screen.getByText('Refresh'));

    await waitFor(() => {
      expect(screen.getByTestId('active-id')).toHaveTextContent('default');
    });
  });

  it('previews locked theme without Apply button, opens Go Premium placeholder modal, and reverts on Cancel Preview', async () => {
    const api: ThemeApiClient = {
      getLikeQuota: vi.fn(async () => ({ planId: 'free' as const })),
      updateSettings: vi.fn(async ({ themeId }) => ({ themeId })),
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

  it('handles 402 problem+json premium_required and 422 unknown_theme without crashing', async () => {
    const err402 = new ThemeApiError({
      type: '/problems/premium-required',
      title: 'Plus required',
      status: 402,
      code: 'premium_required',
    });
    expect(err402.toProblemDetails()).toEqual({
      type: '/problems/premium-required',
      title: 'Plus required',
      status: 402,
      code: 'premium_required',
    });

    const api: ThemeApiClient = {
      getLikeQuota: vi.fn(async () => ({ planId: 'crush_weekly' as const })),
      updateSettings: vi.fn(async ({ themeId }) => {
        if (themeId === 'midnight-rose') throw err402;
        throw new ThemeApiError({
          type: '/problems/unknown-theme',
          title: 'Unknown theme',
          status: 422,
          code: 'unknown_theme',
        });
      }),
    };

    render(
      <ThemeProvider apiClient={api}>
        <TestHarness />
      </ThemeProvider>,
    );

    fireEvent.click(screen.getByText('Trigger 402'));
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
      getLikeQuota: vi.fn(async () => ({ planId: 'crush_plus_monthly' as const })),
      updateSettings: vi.fn(
        ({ themeId }: { themeId: string }) =>
          new Promise<ThemeSettingsResponse>((resolve) =>
            setTimeout(() => resolve({ themeId }), themeId === 'aurora-borealis' ? 30 : 5),
          ),
      ),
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
      localStorage.setItem('cc-theme', bad);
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
      getLikeQuota: vi.fn(
        () =>
          new Promise<{ planId: PlanId }>((resolve) =>
            setTimeout(() => resolve({ planId: 'crush_plus_monthly' }), 30),
          ),
      ),
      getSettings: vi.fn(
        () =>
          new Promise<ThemeSettingsResponse>((resolve) =>
            setTimeout(() => resolve({ themeId: 'default' }), 30),
          ),
      ),
      updateSettings: vi.fn(
        ({ themeId }: { themeId: string }) =>
          new Promise<ThemeSettingsResponse>((resolve) =>
            setTimeout(() => resolve({ themeId }), delays[themeId] ?? 10),
          ),
      ),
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
      getLikeQuota: vi.fn(async () => ({ planId: 'free' as const })),
      updateSettings: vi.fn(async ({ themeId }) => ({ themeId })),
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
    if (firstImg) {
      fireEvent.error(firstImg);
    }
    expect(container.querySelectorAll('.cc-picker-mini-img').length).toBe(initialCount - 1);
  });
});
