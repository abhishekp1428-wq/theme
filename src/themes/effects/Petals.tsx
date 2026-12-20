import { range, seededUnit, type EffectComponentProps, type EffectStyleVars } from './particles';

export function Petals({ count = 18 }: EffectComponentProps) {
  return (
    <>
      {range(count).map((i) => {
        const left = `${Math.round(seededUnit(i, 1) * 94 + 3)}%`;
        const size = `${Math.round(8 + seededUnit(i, 2) * 7)}px`;
        const dur = `${(5.8 + seededUnit(i, 3) * 4.4).toFixed(2)}s`;
        const delay = `${-(seededUnit(i, 4) * 7.5).toFixed(2)}s`;
        const drift = `${Math.round((seededUnit(i, 5) - 0.5) * 72)}px`;
        const rotMid = `${Math.round(90 + seededUnit(i, 6) * 140)}deg`;
        const rotEnd = `${Math.round(240 + seededUnit(i, 7) * 180)}deg`;
        const scale = (0.75 + seededUnit(i, 8) * 0.55).toFixed(2);
        const alpha = (0.5 + seededUnit(i, 9) * 0.35).toFixed(2);
        const style: EffectStyleVars = {
          left,
          '--fx-size': size,
          '--fx-dur': dur,
          '--fx-delay': delay,
          '--fx-drift': drift,
          '--fx-rot-mid': rotMid,
          '--fx-rot-end': rotEnd,
          '--fx-scale': scale,
          '--fx-alpha': alpha,
        };
        return (
          <span
            key={i}
            aria-hidden="true"
            data-particle="true"
            className="cc-fx-particle cc-fx-petal"
            style={style}
          />
        );
      })}
    </>
  );
}
