import React from 'react';
import ReactDOM from 'react-dom/client';
import '@/parts';
import '@/state/useSimulationStore';
import '@/mentor/mentorHook';
import '@/state/useBadgeStore';
import '@/styles/glass.css';
import App from '@/app/App';
import { ErrorBoundary } from '@/components/safety/ErrorBoundary';

if (import.meta.env.PROD && typeof window !== 'undefined' && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => undefined);
  });
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </React.StrictMode>
);
