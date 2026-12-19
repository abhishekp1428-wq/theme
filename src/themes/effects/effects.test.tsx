import { describe, expect, it, vi, beforeEach } from 'vitest';
import { render, fireEvent, cleanup } from '@testing-library/react';
import { EffectLayer, EFFECT_MAX_PARTICLES } from './index';

describe('EffectLayer', () => {
  beforeEach(() => {
    cleanup();
    Object.defineProperty(document, 'hidden', { configurable: true, value: false });
  });

  it('defines max particle limits for all 9 effects and stays within bounds', () => {
    expect(Object.keys(EFFECT_MAX_PARTICLES)).toHaveLength(9);
    for (const limit of Object.values(EFFECT_MAX_PARTICLES)) {
      expect(limit).toBeGreaterThan(0);
      expect(limit).toBeLessThanOrEqual(24);
    }
  });

  it('renders nothing when reduceEffects is true or enabled is false (Plus OFF)', () => {
    const { container: c1 } = render(<EffectLayer effect="petals" enabled={true} reduceEffects={true} />);
    expect(c1.querySelector('.effect-layer')).toBeNull();

    const { container: c2 } = render(<EffectLayer effect="petals" enabled={false} reduceEffects={false} />);
    expect(c2.querySelector('.effect-layer')).toBeNull();
  });

  it('pauses when tab is hidden and cleans up visibilitychange listener on unmount', () => {
    const addSpy = vi.spyOn(document, 'addEventListener');
    const remSpy = vi.spyOn(document, 'removeEventListener');

    const { container, unmount } = render(<EffectLayer effect="snow" enabled={true} reduceEffects={false} />);
    expect(container.querySelector('.effect-layer')).not.toBeNull();

    Object.defineProperty(document, 'hidden', { configurable: true, value: true });
    fireEvent(document, new Event('visibilitychange'));
    expect(container.querySelector('.effect-layer')).toBeNull();

    unmount();
    expect(addSpy).toHaveBeenCalledWith('visibilitychange', expect.any(Function));
    expect(remSpy).toHaveBeenCalledWith('visibilitychange', expect.any(Function));

    addSpy.mockRestore();
    remSpy.mockRestore();
  });
});
