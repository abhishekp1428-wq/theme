import { range, seededUnit, type EffectComponentProps, type EffectStyleVars } from './particles';

export function Embers({ count = 20 }: EffectComponentProps) {
  return (
    <>
      {range(count).map((i) => {
        const left = `${Math.round(seededUnit(i, 71) * 92 + 4)}%`;
        const size = `${Math.round(3 + seededUnit(i, 72) * 4)}px`;
        const dur = `${(4.2 + seededUnit(i, 73) * 3.8).toFixed(2)}s`;
        const delay = `${-(seededUnit(i, 74) * 5.5).toFixed(2)}s`;
        const drift = `${Math.round((seededUnit(i, 75) - 0.5) * 64)}px`;
        const alpha = (0.65 + seededUnit(i, 76) * 0.35).toFixed(2);
        const style: EffectStyleVars = {
          left,
          '--fx-size': size,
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
            className="cc-fx-particle cc-fx-ember"
            style={style}
          />
        );
      })}
    </>
  );
}
