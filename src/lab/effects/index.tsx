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
const effects: Partial<Record<ThemeEffect, () => React.JSX.Element>> = { petals: Petals, aurora: Aurora, stars: Stars, blossoms: Blossoms, clouds: Clouds, goldSmoke: GoldSmoke, circuit: Circuit, embers: Embers, snow: Snow };
export function EffectLayer({ effect }: { effect?: ThemeEffect }) {
  const Component = effect ? effects[effect] : undefined;
  return Component ? <div className="effect-layer"><Component /></div> : null;
}
