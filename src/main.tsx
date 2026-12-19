import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import { ErrorBoundary } from './components/ErrorBoundary.tsx';
import './index.css';

declare global {
  interface Window {
    __AB_MOUNTED__?: boolean;
    __AB_CLEAR_BOOT_TIMER__?: () => void;
  }
}

const markMounted = () => {
  window.__AB_MOUNTED__ = true;
  if (typeof window.__AB_CLEAR_BOOT_TIMER__ === 'function') {
    window.__AB_CLEAR_BOOT_TIMER__();
  }
};

const rootElement = document.getElementById('root');

if (rootElement) {
  createRoot(rootElement).render(
    <StrictMode>
      <ErrorBoundary>
        <App />
      </ErrorBoundary>
    </StrictMode>
  );
  markMounted();
} else {
  console.error('Root element (#root) was not found in index.html.');
}
