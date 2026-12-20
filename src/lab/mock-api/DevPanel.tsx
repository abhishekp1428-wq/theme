import { useState } from 'react';
import type { PlanId } from '@/themes/api-client';
import { useThemeContext } from '@/themes/ThemeProvider';
import type { MockThemeApi } from './mockThemeApi';

export function DevPanel({ api }: { api: MockThemeApi }) {
  const { refreshFromServer, likeQuota, error } = useThemeContext();
  const [plan, setPlan] = useState<PlanId>(() => api.getPlan());

  const isDev =
    typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).get('dev') === '1';
  if (!isDev) return null;

  const choosePlan = (nextPlan: PlanId) => {
    setPlan(nextPlan);
    api.setPlan(nextPlan);
    void refreshFromServer();
  };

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
      <span>planId: {likeQuota?.planId ?? plan}</span>
      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
        {(['free', 'crush_weekly', 'crush_plus_monthly'] as const).map((id) => (
          <button
            key={id}
            type="button"
            onClick={() => choosePlan(id)}
            style={{ fontWeight: (likeQuota?.planId ?? plan) === id ? 700 : 400 }}
          >
            {id}
          </button>
        ))}
        <button
          type="button"
          onClick={() => {
            setPlan('free');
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
