import { range, seededUnit, type EffectComponentProps, type EffectStyleVars } from './particles';

export function Circuit({ count = 12 }: EffectComponentProps) {
  return (
    <>
      {range(count).map((i) => {
        const isHorizontal = i % 2 === 0;
        const pos = `${Math.round(8 + seededUnit(i, 61) * 84)}%`;
        const len = `${Math.round(64 + seededUnit(i, 62) * 72)}px`;
        const dur = `${(3.2 + seededUnit(i, 63) * 3.4).toFixed(2)}s`;
        const delay = `${-(seededUnit(i, 64) * 4.5).toFixed(2)}s`;
        const alpha = (0.55 + seededUnit(i, 65) * 0.35).toFixed(2);
        const style: EffectStyleVars = {
          ...(isHorizontal ? { top: pos, left: 0 } : { left: pos, top: 0 }),
          '--fx-angle': isHorizontal ? '90deg' : '180deg',
          '--fx-len': len,
          '--fx-dur': dur,
          '--fx-delay': delay,
          '--fx-alpha': alpha,
        };
        return (
          <span
            key={i}
            aria-hidden="true"
            data-particle="true"
            className={`cc-fx-particle cc-fx-circuit ${isHorizontal ? 'cc-fx-circuit-h' : 'cc-fx-circuit-v'}`}
            style={style}
          />
        );
      })}
    </>
  );
}
