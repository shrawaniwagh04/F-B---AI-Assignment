// Registers the rider PWA service worker (scope /rider/). Only the rider area calls this,
// so the customer, cook and ops areas are never controlled by a service worker.
// The offline action queue (IndexedDB, rider/offline/) is built in MOD-08.
import { registerSW } from 'virtual:pwa-register';

let registered = false;

export function registerRiderPwa() {
  if (registered || !('serviceWorker' in navigator)) return;
  registered = true;
  registerSW({ immediate: true });
}
