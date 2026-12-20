import { Suspense, lazy, type ReactNode } from 'react';
import type { ThemePickerProps } from './ThemePicker';

const ThemePickerChunk = lazy(() =>
  import('./ThemePicker').then((m) => ({ default: m.ThemePicker })),
);

export type { ThemePickerProps };

export function LazyThemePicker({
  fallback = null,
  ...props
}: ThemePickerProps & { fallback?: ReactNode }) {
  return (
    <Suspense fallback={fallback}>
      <ThemePickerChunk {...props} />
    </Suspense>
  );
}
