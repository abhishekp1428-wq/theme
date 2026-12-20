import { range, seededUnit, type EffectComponentProps, type EffectStyleVars } from './particles';

export function Blossoms({ count = 18 }: EffectComponentProps) {
  return (
    <>
      {range(count).map((i) => {
        const left = `${Math.round(seededUnit(i, 31) * 92 + 4)}%`;
        const size = `${Math.round(9 + seededUnit(i, 32) * 6)}px`;
        const dur = `${(6.4 + seededUnit(i, 33) * 4.6).toFixed(2)}s`;
        const delay = `${-(seededUnit(i, 34) * 8).toFixed(2)}s`;
        const drift = `${Math.round(18 + seededUnit(i, 35) * 48)}px`;
        const rotMid = `${Math.round(120 + seededUnit(i, 36) * 120)}deg`;
        const rotEnd = `${Math.round(280 + seededUnit(i, 37) * 140)}deg`;
        const scale = (0.75 + seededUnit(i, 38) * 0.5).toFixed(2);
        const alpha = (0.55 + seededUnit(i, 39) * 0.35).toFixed(2);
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
            className="cc-fx-particle cc-fx-blossom"
            style={style}
          />
        );
      })}
    </>
  );
}
