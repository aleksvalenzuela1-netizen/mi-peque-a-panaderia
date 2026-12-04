import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';

createRoot(document.getElementById('root')!).render(<App />);

// Register auto-updating offline-capable service worker for Vercel PWA deployments
if (
  typeof window !== 'undefined' &&
  'serviceWorker' in navigator &&
  window.location.origin !== 'null' &&
  !window.location.href.startsWith('about:')
) {
  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register('/service-worker.js', { scope: '/', updateViaCache: 'none' })
      .then((registration) => {
        // Activate any waiting service worker immediately without touching localStorage saves
        if (registration.waiting) {
          try {
            registration.waiting.postMessage({ type: 'SKIP_WAITING' });
          } catch {
            // Ignore messaging errors in restricted iframes
          }
        }

        registration.addEventListener('updatefound', () => {
          const installing = registration.installing;
          if (!installing) return;
          installing.addEventListener('statechange', () => {
            if (installing.state === 'installed' && navigator.serviceWorker.controller) {
              try {
                installing.postMessage({ type: 'SKIP_WAITING' });
              } catch {
                // Ignore messaging errors in restricted iframes
              }
            }
          });
        });

        // Re-check for new Vercel builds whenever the player returns to the app
        document.addEventListener('visibilitychange', () => {
          if (document.visibilityState === 'visible') {
            void registration.update().catch(() => {});
          }
        });
      })
      .catch(() => {
        // Silently ignore in restricted preview iframes or non-HTTPS environments
      });
  });
}
