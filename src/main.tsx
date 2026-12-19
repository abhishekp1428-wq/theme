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
    <ThemeErrorBoundary>
      <ThemeProvider apiClient={mockApi}>
        <App />
        <DevPanel api={mockApi} />
      </ThemeProvider>
    </ThemeErrorBoundary>
  </StrictMode>,
);
