import {
  Component as ReactComponent,
  useEffect,
  useState,
  type ComponentType,
  type ErrorInfo,
  type ReactNode,
} from 'react';
import { Aurora } from './Aurora';
import { Blossoms } from './Blossoms';
import { Clouds } from './Clouds';
import { Circuit } from './Circuit';
import { Embers } from './Embers';
import { GoldSmoke } from './GoldSmoke';
import { Petals } from './Petals';
import { Snow } from './Snow';
import { Stars } from './Stars';
import type { EffectComponentProps } from './particles';
import type { ThemeEffect } from '@/themes/types';
import './effects.css';

interface EffectBoundaryProps {
  resetKey: string;
  children: ReactNode;
}

interface EffectBoundaryState {
  hasError: boolean;
}

export class EffectErrorBoundary extends ReactComponent<EffectBoundaryProps, EffectBoundaryState> {
  override state: EffectBoundaryState = { hasError: false };

  static getDerivedStateFromError(): EffectBoundaryState {
    return { hasError: true };
  }

  override componentDidCatch(_error: Error, _info: ErrorInfo) {
    if (typeof document !== 'undefined') {
      document.documentElement.setAttribute('data-theme', 'default');
    }
    try {
      localStorage.setItem('cc-theme-id', 'default');
    } catch {
      // ignore storage errors
    }
  }

  override componentDidUpdate(prevProps: EffectBoundaryProps) {
    if (prevProps.resetKey !== this.props.resetKey && this.state.hasError) {
      this.setState({ hasError: false });
    }
  }

  override render() {
    if (this.state.hasError) return null;
    return this.props.children;
  }
}

export const EFFECT_MAX_PARTICLES: Record<Exclude<ThemeEffect, 'none'>, number> = {
  petals: 18,
  aurora: 4,
  stars: 24,
  blossoms: 18,
  clouds: 6,
  goldSmoke: 8,
  circuit: 12,
  embers: 20,
  snow: 24,
};

export function getEffectParticleCount(
  effect: Exclude<ThemeEffect, 'none'>,
  halved: boolean,
): number {
  const max = EFFECT_MAX_PARTICLES[effect];
  return halved ? Math.max(1, Math.floor(max / 2)) : max;
}

const effects: Record<Exclude<ThemeEffect, 'none'>, ComponentType<EffectComponentProps>> = {
  petals: Petals,
  aurora: Aurora,
  stars: Stars,
  blossoms: Blossoms,
  clouds: Clouds,
  goldSmoke: GoldSmoke,
  circuit: Circuit,
  embers: Embers,
  snow: Snow,
};

function readMatches(query: string): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false;
  return window.matchMedia(query).matches;
}

export function EffectLayer({
  effect,
  enabled = true,
  reduceEffects = false,
}: {
  effect?: ThemeEffect;
  enabled?: boolean;
  reduceEffects?: boolean;
}) {
  const activeEffect = effect && effect !== 'none' ? effect : null;
  const shouldListen = Boolean(enabled && !reduceEffects && activeEffect);

  const [hidden, setHidden] = useState<boolean>(() =>
    typeof document !== 'undefined' ? document.hidden : false,
  );
  const [prefersReduced, setPrefersReduced] = useState<boolean>(() =>
    readMatches('(prefers-reduced-motion: reduce)'),
  );
  const [isMobile, setIsMobile] = useState<boolean>(() => readMatches('(max-width: 640px)'));

  useEffect(() => {
    if (!shouldListen) return;

    const onVis = () => setHidden(document.hidden);
    document.addEventListener('visibilitychange', onVis);

    const hasMatchMedia = typeof window !== 'undefined' && typeof window.matchMedia === 'function';
    const reduceMq = hasMatchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
    const mobileMq = hasMatchMedia ? window.matchMedia('(max-width: 640px)') : null;

    const onReduceChange = () => setPrefersReduced(Boolean(reduceMq?.matches));
    const onMobileChange = () => setIsMobile(Boolean(mobileMq?.matches));

    reduceMq?.addEventListener?.('change', onReduceChange);
    mobileMq?.addEventListener?.('change', onMobileChange);

    return () => {
      document.removeEventListener('visibilitychange', onVis);
      reduceMq?.removeEventListener?.('change', onReduceChange);
      mobileMq?.removeEventListener?.('change', onMobileChange);
    };
  }, [shouldListen, activeEffect]);

  if (!shouldListen || prefersReduced || hidden || !activeEffect) {
    return null;
  }

  const Component = effects[activeEffect];
  if (!Component) return null;

  const isLowEnd =
    typeof navigator !== 'undefined' &&
    typeof navigator.hardwareConcurrency === 'number' &&
    navigator.hardwareConcurrency <= 4;

  const halved = isMobile || isLowEnd;
  const particleCount = getEffectParticleCount(activeEffect, halved);

  return (
    <EffectErrorBoundary resetKey={activeEffect}>
      <div
        className="effect-layer"
        data-effect={activeEffect}
        data-particle-count={particleCount}
        data-low-end={isLowEnd ? 'true' : 'false'}
        data-mobile={isMobile ? 'true' : 'false'}
        style={{ pointerEvents: 'none' }}
        aria-hidden="true"
      >
        <Component key={activeEffect} count={particleCount} />
      </div>
    </EffectErrorBoundary>
  );
}

