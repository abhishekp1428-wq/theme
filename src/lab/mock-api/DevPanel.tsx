import { useState } from 'react';
import { useThemeContext } from '@/themes/ThemeProvider';
import type { MockThemeApi } from './mockThemeApi';

export function DevPanel({ api }: { api: MockThemeApi }) {
  const { refreshFromServer, entitlement, error } = useThemeContext();
  const [plusOn, setPlusOn] = useState(false);

  const isDev =
    typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).get('dev') === '1';
  if (!isDev) return null;

  return (
    <aside
      aria-label="Theme dev panel"
      style={{
        position: 'fixed',
        bottom: 16,
        right: 16,
        zIndex: 80,
        padding: '10px 14px',
        borderRadius: 14,
        background: 'rgba(12, 8, 22, 0.92)',
        border: '1px solid rgba(255, 255, 255, 0.2)',
        color: '#fff',
        fontSize: '0.78rem',
        display: 'flex',
        flexDirection: 'column',
        gap: 8,
      }}
    >
      <strong>Dev Panel (?dev=1)</strong>
      <span>
        Plan: {entitlement?.plan ?? 'free'} ({entitlement?.status ?? 'active'})
      </span>
      <div style={{ display: 'flex', gap: 8 }}>
        <button
          type="button"
          onClick={() => {
            const next = !plusOn;
            setPlusOn(next);
            api.setPlus(next);
            void refreshFromServer();
          }}
        >
          Plus: {plusOn ? 'ON' : 'OFF'}
        </button>
        <button
          type="button"
          onClick={() => {
            setPlusOn(false);
            api.expireEntitlement();
            void refreshFromServer();
          }}
        >
          Entitlement expire करो
        </button>
      </div>
      {error && <span style={{ color: '#ff7b9c' }}>{error}</span>}
    </aside>
  );
}
