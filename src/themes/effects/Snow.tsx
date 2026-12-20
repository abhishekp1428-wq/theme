import { range, seededUnit, type EffectComponentProps, type EffectStyleVars } from './particles';

export function Snow({ count = 24 }: EffectComponentProps) {
  return (
    <>
      {range(count).map((i) => {
        const left = `${Math.round(seededUnit(i, 81) * 94 + 3)}%`;
        const size = `${Math.round(3 + seededUnit(i, 82) * 4.5)}px`;
        const dur = `${(6.2 + seededUnit(i, 83) * 5.2).toFixed(2)}s`;
        const delay = `${-(seededUnit(i, 84) * 8).toFixed(2)}s`;
        const drift = `${Math.round((seededUnit(i, 85) - 0.5) * 42)}px`;
        const scale = (0.75 + seededUnit(i, 86) * 0.5).toFixed(2);
        const alpha = (0.55 + seededUnit(i, 87) * 0.38).toFixed(2);
        const style: EffectStyleVars = {
          left,
          '--fx-size': size,
          '--fx-dur': dur,
          '--fx-delay': delay,
          '--fx-drift': drift,
          '--fx-scale': scale,
          '--fx-alpha': alpha,
        };
        return (
          <span
            key={i}
            aria-hidden="true"
            data-particle="true"
            className="cc-fx-particle cc-fx-snow"
            style={style}
          />
        );
      })}
    </>
  );
}
