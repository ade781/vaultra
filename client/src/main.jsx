import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import App from './App.jsx';
import ErrorBoundary from './components/layout/ErrorBoundary.jsx';

window.addEventListener('vite:preloadError', (event) => {
  const storageKey = 'vaultra_vite_preload_reload';
  const now = Date.now();
  let shouldReload = true;

  try {
    const lastReload = Number(window.sessionStorage.getItem(storageKey) || 0);
    if (lastReload && now - lastReload <= 15000) {
      shouldReload = false;
    } else {
      window.sessionStorage.setItem(storageKey, String(now));
    }
  } catch {
    // Ignore storage access errors
  }

  if (shouldReload) {
    event.preventDefault();
    const clearCaches =
      'caches' in window
        ? caches
            .keys()
            .then((keys) =>
              Promise.all(
                keys
                  .filter((key) => key.startsWith('vaultra-static-'))
                  .map((key) => caches.delete(key))
              )
            )
            .catch(() => {})
        : Promise.resolve();
    Promise.race([clearCaches, new Promise((resolve) => setTimeout(resolve, 1500))]).finally(
      () => {
        window.location.reload();
      }
    );
  }
});

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </StrictMode>
);

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {});
  });
}
