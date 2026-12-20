import {
  Component as ReactComponent,
  Suspense,
  lazy,
  useEffect,
  useState,
  type ComponentType,
  type ErrorInfo,
  type LazyExoticComponent,
  type ReactNode,
} from 'react';
import type { EffectComponentProps } from './particles';
import type { ThemeEffect } from '@/themes/types';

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
      localStorage.setItem('cc-theme', 'default');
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

type LazyEffectComponent = LazyExoticComponent<ComponentType<EffectComponentProps>>;

const effects: Record<Exclude<ThemeEffect, 'none'>, LazyEffectComponent> = {
  petals: lazy(() => import('./Petals').then((m) => ({ default: m.Petals }))),
  aurora: lazy(() => import('./Aurora').then((m) => ({ default: m.Aurora }))),
  stars: lazy(() => import('./Stars').then((m) => ({ default: m.Stars }))),
  blossoms: lazy(() => import('./Blossoms').then((m) => ({ default: m.Blossoms }))),
  clouds: lazy(() => import('./Clouds').then((m) => ({ default: m.Clouds }))),
  goldSmoke: lazy(() => import('./GoldSmoke').then((m) => ({ default: m.GoldSmoke }))),
  circuit: lazy(() => import('./Circuit').then((m) => ({ default: m.Circuit }))),
  embers: lazy(() => import('./Embers').then((m) => ({ default: m.Embers }))),
  snow: lazy(() => import('./Snow').then((m) => ({ default: m.Snow }))),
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

  const isLowEnd =
    typeof navigator !== 'undefined' &&
    typeof navigator.hardwareConcurrency === 'number' &&
    navigator.hardwareConcurrency <= 4;

  const halved = isMobile || isLowEnd;
  const particleCount = getEffectParticleCount(activeEffect, halved);

  return (
    <EffectErrorBoundary resetKey={activeEffect}>
      <Suspense fallback={null}>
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
      </Suspense>
    </EffectErrorBoundary>
  );
}
