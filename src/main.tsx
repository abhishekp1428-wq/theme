import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { ThemeProvider } from '@/themes/ThemeProvider';
import { ThemeErrorBoundary } from '@/themes/ThemeErrorBoundary';
import { App } from '@/lab/App';
import { MockThemeApi } from '@/lab/mock-api/mockThemeApi';
import { DevPanel } from '@/lab/mock-api/DevPanel';
import '@/styles.css';

const mockApi = new MockThemeApi();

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
        <DevPanel api={mockApi} />
      </ThemeProvider>
    </ThemeErrorBoundary>
  </StrictMode>,
);
