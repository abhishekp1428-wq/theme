import { range, seededUnit, type EffectComponentProps, type EffectStyleVars } from './particles';

export function Aurora({ count = 4 }: EffectComponentProps) {
  return (
    <>
      {range(count).map((i) => {
        const top = `${Math.round(4 + (i / Math.max(1, count)) * 34)}%`;
        const height = `${Math.round(78 + seededUnit(i, 11) * 48)}px`;
        const dur = `${(8.5 + seededUnit(i, 12) * 5).toFixed(2)}s`;
        const delay = `${-(seededUnit(i, 13) * 6).toFixed(2)}s`;
        const alpha = (0.28 + seededUnit(i, 14) * 0.22).toFixed(2);
        const style: EffectStyleVars = {
          '--fx-y': top,
          '--fx-height': height,
          '--fx-dur': dur,
          '--fx-delay': delay,
          '--fx-alpha': alpha,
        };
        return (
          <span
            key={i}
            aria-hidden="true"
            data-particle="true"
            className="cc-fx-particle cc-fx-aurora"
            style={style}
          />
        );
      })}
    </>
  );
}
