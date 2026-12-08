import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';

interface RootErrorBoundaryState {
  hasError: boolean;
}

class RootErrorBoundary extends React.Component<
  { children: React.ReactNode },
  RootErrorBoundaryState
> {
  state: RootErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): RootErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(): void {
    // Prevent uncaught render crashes from leaving an unrecoverable blank screen
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex h-[100dvh] w-screen flex-col items-center justify-center gap-3 bg-[#e8d9c5] p-6 text-center text-[#361c10]">
          <p className="text-base font-bold">Miga Mía</p>
          <button
            type="button"
            onClick={() => this.setState({ hasError: false })}
            className="cursor-pointer rounded-xl bg-[#b45309] px-4 py-2 text-sm font-bold text-white shadow"
          >
            Reintentar / Retry
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

let appMounted = false;

function mountApp(): void {
  if (appMounted) return;
  appMounted = true;
  let rootEl = document.getElementById('root');
  if (!rootEl) {
    rootEl = document.createElement('div');
    rootEl.id = 'root';
    document.body.appendChild(rootEl);
  }
  createRoot(rootEl).render(
    <RootErrorBoundary>
      <App />
    </RootErrorBoundary>,
  );
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', mountApp, { once: true });
} else {
  mountApp();
}

const isEmbeddedIframe = (() => {
  if (typeof window === 'undefined') return false;
  try {
    return window.self !== window.top;
  } catch {
    return true;
  }
})();

// Register auto-updating offline-capable service worker for standalone Vercel PWA deployments
if (
  typeof window !== 'undefined' &&
  !isEmbeddedIframe &&
  'serviceWorker' in navigator &&
  window.location.origin !== 'null' &&
  !window.location.href.startsWith('about:')
) {
  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register('./service-worker.js', { scope: './', updateViaCache: 'none' })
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

        // Re-check for new Vercel builds when the player returns (throttled to avoid rapid reload spam)
        let lastSwUpdateCheckAt = Date.now();
        document.addEventListener('visibilitychange', () => {
          if (document.visibilityState === 'visible') {
            const now = Date.now();
            if (now - lastSwUpdateCheckAt >= 5 * 60 * 1000) {
              lastSwUpdateCheckAt = now;
              void registration.update().catch(() => {});
            }
          }
        });
      })
      .catch(() => {
        // Silently ignore in restricted preview iframes or non-HTTPS environments
      });
  });
}
