import { useEffect, useState } from 'react';
import { Aurora } from './Aurora';
import { Blossoms } from './Blossoms';
import { Clouds } from './Clouds';
import { Circuit } from './Circuit';
import { Embers } from './Embers';
import { GoldSmoke } from './GoldSmoke';
import { Petals } from './Petals';
import { Snow } from './Snow';
import { Stars } from './Stars';
import type { ThemeEffect } from '@/themes/types';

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

const effects: Partial<Record<ThemeEffect, () => React.JSX.Element>> = {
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

export function EffectLayer({
  effect,
  enabled = true,
  reduceEffects = false,
}: {
  effect?: ThemeEffect;
  enabled?: boolean;
  reduceEffects?: boolean;
}) {
  const [hidden, setHidden] = useState<boolean>(() =>
    typeof document !== 'undefined' ? document.hidden : false,
  );

  useEffect(() => {
    const onVis = () => setHidden(document.hidden);
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, []);

  if (!enabled || reduceEffects || hidden || !effect || effect === 'none') {
    return null;
  }

  const Component = effects[effect];
  if (!Component) return null;

  const isLowEnd =
    typeof navigator !== 'undefined' &&
    typeof navigator.hardwareConcurrency === 'number' &&
    navigator.hardwareConcurrency <= 4;

  return (
    <div
      className="effect-layer"
      data-effect={effect}
      data-low-end={isLowEnd ? 'true' : 'false'}
      style={{ pointerEvents: 'none' }}
      aria-hidden="true"
    >
      <Component />
    </div>
  );
}
