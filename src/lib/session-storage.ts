/**
 * Typed localStorage wrapper with SSR-safety + quota-error handling.
 *
 * Why a wrapper:
 *   - `localStorage` throws on SSR (Next.js RSC), and on `QuotaExceededError`
 *   - We want a single, namespaced key prefix so the localStorage panel
 *     in devtools is readable
 *   - Cart + live-session state both need to be JSON-serialized and
 *     re-hydrated on app load — we don't want to repeat the try/catch
 *     and SSR guard in every component
 *
 * Keys are namespaced under `bikri:`. Pass them unprefixed.
 */

const PREFIX = "bikri:";
const isBrowser = typeof window !== "undefined";

/** Storage keys used by the app — keep this list as the single source of truth. */
export const StorageKeys = {
  cart: "cart",
  liveSession: "live-session",
  liveSessionStream: "live-session:stream",
  liveSessionFlagged: "live-session:flagged",
  draftOrder: "draft-order",
  userPrefs: "user-prefs",
} as const;

export type StorageKey = (typeof StorageKeys)[keyof typeof StorageKeys];

export function getStoredJSON<T>(key: StorageKey, fallback: T): T {
  if (!isBrowser) return fallback;
  try {
    const raw = window.localStorage.getItem(PREFIX + key);
    if (raw === null) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function setStoredJSON<T>(key: StorageKey, value: T): boolean {
  if (!isBrowser) return false;
  try {
    window.localStorage.setItem(PREFIX + key, JSON.stringify(value));
    return true;
  } catch {
    // QuotaExceededError or storage disabled
    return false;
  }
}

export function removeStored(key: StorageKey): void {
  if (!isBrowser) return;
  try {
    window.localStorage.removeItem(PREFIX + key);
  } catch {
    // ignore
  }
}

export function clearAllStored(): void {
  if (!isBrowser) return;
  try {
    const toRemove: string[] = [];
    for (let i = 0; i < window.localStorage.length; i++) {
      const k = window.localStorage.key(i);
      if (k && k.startsWith(PREFIX)) toRemove.push(k);
    }
    for (const k of toRemove) window.localStorage.removeItem(k);
  } catch {
    // ignore
  }
}
