import { StrictMode, Suspense, lazy } from 'react';
import { createRoot } from 'react-dom/client';
import { ThemeProvider } from '@/themes/ThemeProvider';
import { ThemeErrorBoundary } from '@/themes/ThemeErrorBoundary';
import { App } from '@/lab/App';
import { MockThemeApi } from '@/lab/mock-api/mockThemeApi';
import '@/styles.css';

const DevPanel = lazy(() =>
  import('@/lab/mock-api/DevPanel').then((m) => ({ default: m.DevPanel })),
);

const mockApi = new MockThemeApi();
const isDev =
  typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('dev') === '1';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ThemeErrorBoundary
      fallback={
        <main className="lab-shell" style={{ padding: '48px 0', textAlign: 'center' }}>
          <h1>Campus Crush · Theme Lab</h1>
          <p>Theme display was reset to default after an unexpected error.</p>
        </main>
      }
    >
      <ThemeProvider apiClient={mockApi}>
        <App />
        {isDev && (
          <Suspense fallback={null}>
            <DevPanel api={mockApi} />
          </Suspense>
        )}
      </ThemeProvider>
    </ThemeErrorBoundary>
  </StrictMode>,
);
