import { range, seededUnit, type EffectComponentProps, type EffectStyleVars } from './particles';

export function Stars({ count = 24 }: EffectComponentProps) {
  return (
    <>
      {range(count).map((i) => {
        const left = `${Math.round(seededUnit(i, 21) * 94 + 3)}%`;
        const top = `${Math.round(seededUnit(i, 22) * 76 + 4)}%`;
        const size = `${Math.round(2 + seededUnit(i, 23) * 3.5)}px`;
        const dur = `${(2.2 + seededUnit(i, 24) * 3.2).toFixed(2)}s`;
        const delay = `${-(seededUnit(i, 25) * 4.5).toFixed(2)}s`;
        const scale = (1.15 + seededUnit(i, 26) * 0.55).toFixed(2);
        const alpha = (0.65 + seededUnit(i, 27) * 0.35).toFixed(2);
        const style: EffectStyleVars = {
          left,
          top,
          '--fx-size': size,
          '--fx-dur': dur,
          '--fx-delay': delay,
          '--fx-scale': scale,
          '--fx-alpha': alpha,
        };
        return (
          <span
            key={i}
            aria-hidden="true"
            data-particle="true"
            className="cc-fx-particle cc-fx-star"
            style={style}
          />
        );
      })}
    </>
  );
}
