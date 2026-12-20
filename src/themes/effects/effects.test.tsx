import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest';
import { render, fireEvent, cleanup, waitFor } from '@testing-library/react';
import { EffectLayer, EFFECT_MAX_PARTICLES } from './index';
import type { ThemeEffect } from '@/themes/types';

type ActiveEffect = Exclude<ThemeEffect, 'none'>;

function mockMatchMedia(matchesMap: Record<string, boolean>) {
  const listeners = new Map<string, Set<() => void>>();
  const addSpy = vi.fn();
  const removeSpy = vi.fn();

  const impl = vi.fn((query: string) => ({
    matches: Boolean(matchesMap[query]),
    media: query,
    onchange: null,
    addEventListener: (_event: string, fn: () => void) => {
      addSpy(query, fn);
      if (!listeners.has(query)) listeners.set(query, new Set());
      listeners.get(query)!.add(fn);
    },
    removeEventListener: (_event: string, fn: () => void) => {
      removeSpy(query, fn);
      listeners.get(query)?.delete(fn);
    },
    addListener: vi.fn(),
    removeListener: vi.fn(),
    dispatchEvent: vi.fn(),
  }));

  Object.defineProperty(window, 'matchMedia', {
    configurable: true,
    writable: true,
    value: impl,
  });

  return { addSpy, removeSpy };
}

describe('EffectLayer', () => {
  const originalMatchMedia = window.matchMedia;
  const originalHardwareConcurrency = navigator.hardwareConcurrency;

  beforeEach(() => {
    cleanup();
    Object.defineProperty(document, 'hidden', { configurable: true, value: false });
    Object.defineProperty(navigator, 'hardwareConcurrency', { configurable: true, value: 8 });
    mockMatchMedia({});
  });

  afterEach(() => {
    Object.defineProperty(window, 'matchMedia', {
      configurable: true,
      writable: true,
      value: originalMatchMedia,
    });
    Object.defineProperty(navigator, 'hardwareConcurrency', {
      configurable: true,
      value: originalHardwareConcurrency,
    });
  });

  it('defines max particle limits for all 9 effects and stays within bounds', () => {
    expect(Object.keys(EFFECT_MAX_PARTICLES)).toHaveLength(9);
    for (const limit of Object.values(EFFECT_MAX_PARTICLES)) {
      expect(limit).toBeGreaterThan(0);
      expect(limit).toBeLessThanOrEqual(24);
    }
  });

  it('renders actual particles within EFFECT_MAX_PARTICLES for all 9 effects on desktop', async () => {
    const allEffects = Object.keys(EFFECT_MAX_PARTICLES) as ActiveEffect[];
    for (const effect of allEffects) {
      const { container, unmount } = render(
        <EffectLayer effect={effect} enabled={true} reduceEffects={false} />,
      );
      await waitFor(() => {
        const particles = container.querySelectorAll('[data-particle="true"]');
        expect(particles.length).toBe(EFFECT_MAX_PARTICLES[effect]);
      });
      unmount();
    }
  });

  it('halves particle count on mobile viewports', async () => {
    mockMatchMedia({ '(max-width: 640px)': true });
    const { container } = render(
      <EffectLayer effect="petals" enabled={true} reduceEffects={false} />,
    );
    await waitFor(() => {
      const particles = container.querySelectorAll('[data-particle="true"]');
      expect(particles.length).toBe(Math.floor(EFFECT_MAX_PARTICLES.petals / 2));
    });
  });

  it('renders nothing when reduceEffects is true, enabled is false (Plus OFF), or prefers-reduced-motion matches', () => {
    const { container: c1 } = render(
      <EffectLayer effect="petals" enabled={true} reduceEffects={true} />,
    );
    expect(c1.querySelector('.effect-layer')).toBeNull();

    const { container: c2 } = render(
      <EffectLayer effect="petals" enabled={false} reduceEffects={false} />,
    );
    expect(c2.querySelector('.effect-layer')).toBeNull();

    mockMatchMedia({ '(prefers-reduced-motion: reduce)': true });
    const { container: c3 } = render(
      <EffectLayer effect="snow" enabled={true} reduceEffects={false} />,
    );
    expect(c3.querySelector('.effect-layer')).toBeNull();
    expect(c3.querySelectorAll('[data-particle="true"]')).toHaveLength(0);
  });

  it('pauses when tab is hidden, resumes when visible, and cleans up visibilitychange listener on unmount', async () => {
    const addSpy = vi.spyOn(document, 'addEventListener');
    const remSpy = vi.spyOn(document, 'removeEventListener');

    const { container, unmount } = render(
      <EffectLayer effect="snow" enabled={true} reduceEffects={false} />,
    );
    await waitFor(() => {
      expect(container.querySelector('.effect-layer')).not.toBeNull();
    });

    Object.defineProperty(document, 'hidden', { configurable: true, value: true });
    fireEvent(document, new Event('visibilitychange'));
    expect(container.querySelector('.effect-layer')).toBeNull();

    Object.defineProperty(document, 'hidden', { configurable: true, value: false });
    fireEvent(document, new Event('visibilitychange'));
    await waitFor(() => {
      expect(container.querySelector('.effect-layer')).not.toBeNull();
    });

    unmount();
    expect(addSpy).toHaveBeenCalledWith('visibilitychange', expect.any(Function));
    expect(remSpy).toHaveBeenCalledWith('visibilitychange', expect.any(Function));

    addSpy.mockRestore();
    remSpy.mockRestore();
  });

  it('cleans up old effect listeners and swaps particles when switching themes', async () => {
    const docAddSpy = vi.spyOn(document, 'addEventListener');
    const docRemSpy = vi.spyOn(document, 'removeEventListener');
    const { addSpy: mqAddSpy, removeSpy: mqRemSpy } = mockMatchMedia({});

    const { container, rerender, unmount } = render(
      <EffectLayer effect="petals" enabled={true} reduceEffects={false} />,
    );
    await waitFor(() => {
      expect(container.querySelector('.effect-layer')).toHaveAttribute('data-effect', 'petals');
      expect(container.querySelectorAll('[data-particle="true"]')).toHaveLength(
        EFFECT_MAX_PARTICLES.petals,
      );
    });

    rerender(<EffectLayer effect="aurora" enabled={true} reduceEffects={false} />);
    expect(docRemSpy).toHaveBeenCalledWith('visibilitychange', expect.any(Function));
    expect(mqRemSpy).toHaveBeenCalled();
    await waitFor(() => {
      expect(container.querySelector('.effect-layer')).toHaveAttribute('data-effect', 'aurora');
      expect(container.querySelectorAll('[data-particle="true"]')).toHaveLength(
        EFFECT_MAX_PARTICLES.aurora,
      );
    });

    unmount();
    expect(docRemSpy.mock.calls.filter(([e]) => e === 'visibilitychange').length).toBe(
      docAddSpy.mock.calls.filter(([e]) => e === 'visibilitychange').length,
    );
    expect(mqRemSpy.mock.calls.length).toBe(mqAddSpy.mock.calls.length);

    docAddSpy.mockRestore();
    docRemSpy.mockRestore();
  });

  it('recovers cleanly to default theme when an effect throws during render', async () => {
    const { EffectErrorBoundary } = await import('./index');
    function CrashingEffect(): never {
      throw new Error('effect render crash');
    }

    document.documentElement.setAttribute('data-theme', 'midnight-rose');
    const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    const { container, rerender } = render(
      <div>
        <span data-testid="app-content">App stays alive</span>
        <EffectErrorBoundary resetKey="petals">
          <CrashingEffect />
        </EffectErrorBoundary>
      </div>,
    );

    expect(container.querySelector('[data-testid="app-content"]')).toHaveTextContent(
      'App stays alive',
    );
    expect(document.documentElement.getAttribute('data-theme')).toBe('default');

    // Switching to another healthy effect resets the boundary cleanly
    rerender(
      <div>
        <span data-testid="app-content">App stays alive</span>
        <EffectErrorBoundary resetKey="aurora">
          <span data-testid="healthy-effect">OK</span>
        </EffectErrorBoundary>
      </div>,
    );
    expect(container.querySelector('[data-testid="healthy-effect"]')).toHaveTextContent('OK');
    errSpy.mockRestore();
  });

  it('animates only GPU-friendly transform and opacity properties inside effects.css keyframes', async () => {
    const fs = await import('node:fs/promises');
    const path = await import('node:path');
    const css = await fs.readFile(path.join(process.cwd(), 'src/themes/effects/effects.css'), 'utf8');

    const keyframeBlocks = css.match(/@keyframes\s+[^{]+\{[\s\S]*?\n\}/g) ?? [];
    expect(keyframeBlocks.length).toBeGreaterThanOrEqual(9);

    for (const block of keyframeBlocks) {
      const inner = block.slice(block.indexOf('{') + 1, block.lastIndexOf('}'));
      const propMatches = [...inner.matchAll(/^\s*([a-z-]+)\s*:/gm)];
      for (const [, prop] of propMatches) {
        expect(['transform', 'opacity']).toContain(prop);
      }
    }
  });
});

