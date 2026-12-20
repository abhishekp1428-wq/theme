import { range, seededUnit, type EffectComponentProps, type EffectStyleVars } from './particles';

export function Clouds({ count = 6 }: EffectComponentProps) {
  return (
    <>
      {range(count).map((i) => {
        const left = `${Math.round(seededUnit(i, 41) * 76 - 8)}%`;
        const top = `${Math.round(6 + (i / Math.max(1, count)) * 46)}%`;
        const width = `${Math.round(120 + seededUnit(i, 42) * 90)}px`;
        const height = `${Math.round(36 + seededUnit(i, 43) * 26)}px`;
        const dur = `${(14 + seededUnit(i, 44) * 9).toFixed(2)}s`;
        const delay = `${-(seededUnit(i, 45) * 10).toFixed(2)}s`;
        const drift = `${Math.round(24 + seededUnit(i, 46) * 44)}px`;
        const alpha = (0.24 + seededUnit(i, 47) * 0.2).toFixed(2);
        const style: EffectStyleVars = {
          left,
          top,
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
            className="cc-fx-particle cc-fx-cloud"
            style={style}
          />
        );
      })}
    </>
  );
}
