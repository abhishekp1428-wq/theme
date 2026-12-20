import type { CSSProperties } from 'react';
import './effects.css';

export type EffectStyleVars = CSSProperties & Record<`--${string}`, string | number>;

export interface EffectComponentProps {
  count?: number;
}

/**
 * Deterministic pseudo-random in [0, 1) from integer index & seed.
 * Keeps renders pure and distributes particles organically without Math.random().
 */
export function seededUnit(index: number, seed: number): number {
  const x = Math.sin((index + 1) * 12.9898 + seed * 78.233) * 43758.5453;
  return x - Math.floor(x);
}

export function range(count: number): number[] {
  const safe = Math.max(0, Math.floor(count));
  return Array.from({ length: safe }, (_, i) => i);
}
