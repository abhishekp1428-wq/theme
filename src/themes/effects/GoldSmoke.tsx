import { range, seededUnit, type EffectComponentProps, type EffectStyleVars } from './particles';

export function GoldSmoke({ count = 8 }: EffectComponentProps) {
  return (
    <>
      {range(count).map((i) => {
        const left = `${Math.round(seededUnit(i, 51) * 84 - 4)}%`;
        const width = `${Math.round(96 + seededUnit(i, 52) * 80)}px`;
        const height = `${Math.round(48 + seededUnit(i, 53) * 42)}px`;
        const dur = `${(9 + seededUnit(i, 54) * 6).toFixed(2)}s`;
        const delay = `${-(seededUnit(i, 55) * 9).toFixed(2)}s`;
        const drift = `${Math.round((seededUnit(i, 56) - 0.5) * 64)}px`;
        const alpha = (0.24 + seededUnit(i, 57) * 0.2).toFixed(2);
        const style: EffectStyleVars = {
          left,
          '--fx-width': width,
          '--fx-height': height,
          '--fx-dur': dur,
          '--fx-delay': delay,
          '--fx-drift': drift,
          '--fx-alpha': alpha,
        };
        return (
          <span
            key={i}
            aria-hidden="true"
            data-particle="true"
            className="cc-fx-particle cc-fx-smoke"
            style={style}
          />
        );
      })}
    </>
  );
}
