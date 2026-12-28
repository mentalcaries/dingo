import { isTauri } from '@tauri-apps/api/core';

export function isDesktop(): boolean {
  if (typeof window === 'undefined' || !('__TAURI_INTERNALS__' in window)) return false;
  const bridge = window.__TAURI_INTERNALS__;
  return !!bridge && typeof bridge === 'object' &&
    (isTauri() || ('invoke' in bridge && typeof bridge.invoke === 'function'));
}
