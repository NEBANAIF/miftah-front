// Installable-app plumbing: registers the service worker, remembers the browser's "install" offer,
// and tells the screen when a new version is waiting. Components read it with usePwa().
import { useSyncExternalStore } from 'react';

const isStandalone = () => typeof window !== 'undefined'
  && (window.matchMedia?.('(display-mode: standalone)').matches || window.navigator.standalone === true);
const isIos = () => typeof navigator !== 'undefined' && /iphone|ipad|ipod/i.test(navigator.userAgent);

let state = { canInstall: false, updateReady: false, installed: isStandalone(), showIosHint: isIos() && !isStandalone() };
let installEvent = null;
let waitingWorker = null;
const listeners = new Set();

function set(patch) {
  state = { ...state, ...patch };
  listeners.forEach((l) => l());
}

if (typeof window !== 'undefined') {
  // Chrome / Edge / Android: the browser offers to install; keep the offer so our own button can trigger it.
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    installEvent = e;
    set({ canInstall: true });
  });
  window.addEventListener('appinstalled', () => {
    installEvent = null;
    set({ canInstall: false, installed: true, showIosHint: false });
  });
}

/** Call once at start-up. Only active in the production build (a dev server must never cache files). */
export function registerServiceWorker() {
  if (typeof window === 'undefined' || !('serviceWorker' in navigator) || !import.meta.env.PROD) return;

  let reloading = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (reloading) return;
    reloading = true;
    window.location.reload();      // the new version just took over
  });

  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').then((reg) => {
      if (reg.waiting && navigator.serviceWorker.controller) {
        waitingWorker = reg.waiting;
        set({ updateReady: true });
      }
      reg.addEventListener('updatefound', () => {
        const worker = reg.installing;
        worker?.addEventListener('statechange', () => {
          if (worker.state === 'installed' && navigator.serviceWorker.controller) {
            waitingWorker = worker;
            set({ updateReady: true });
          }
        });
      });
      // Look for a new version now and then while the app stays open.
      setInterval(() => reg.update().catch(() => {}), 60 * 60 * 1000);
    }).catch(() => { /* no service worker (private mode, old browser): the app still works normally */ });
  });
}

export async function promptInstall() {
  if (!installEvent) return false;
  installEvent.prompt();
  const choice = await installEvent.userChoice;
  installEvent = null;
  set({ canInstall: false });
  return choice.outcome === 'accepted';
}

export function applyUpdate() {
  if (waitingWorker) waitingWorker.postMessage({ type: 'SKIP_WAITING' });
}

const subscribe = (fn) => { listeners.add(fn); return () => listeners.delete(fn); };
export const usePwa = () => useSyncExternalStore(subscribe, () => state);
