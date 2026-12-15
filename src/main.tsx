import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';

interface EarlyBeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

declare global {
  interface Window {
    __earfulDeferredInstallPrompt?: EarlyBeforeInstallPromptEvent | null;
    __earfulAppInstalled?: boolean;
  }
}

window.addEventListener('beforeinstallprompt', (e: Event) => {
  e.preventDefault();
  window.__earfulDeferredInstallPrompt = e as EarlyBeforeInstallPromptEvent;
  window.dispatchEvent(new CustomEvent('earful:pwa-prompt-ready'));
});

window.addEventListener('appinstalled', () => {
  window.__earfulAppInstalled = true;
  window.__earfulDeferredInstallPrompt = null;
  window.dispatchEvent(new CustomEvent('earful:pwa-installed'));
});

// Ensure Service Worker registers even when Vite HMR is disabled (e.g. DISABLE_HMR=true)
if (
  'serviceWorker' in navigator &&
  !(window as unknown as { Capacitor?: { isNativePlatform?: () => boolean } }).Capacitor?.isNativePlatform?.()
) {
  window.addEventListener('load', () => {
    const swUrl = import.meta.env.DEV ? '/dev-sw.js?dev-sw' : '/sw.js';
    navigator.serviceWorker
      .getRegistration('/')
      .then((existing) => {
        if (!existing) {
          return navigator.serviceWorker.register(swUrl, { scope: '/' });
        }
        return existing;
      })
      .catch(() => {
        // ignore SW registration failure in restricted contexts
      });
  });
}

createRoot(document.getElementById('root')!).render(<App />);
