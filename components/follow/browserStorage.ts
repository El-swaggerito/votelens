/**
 * Small wrappers around localStorage. Storage can be unavailable (private
 * browsing, in-app browsers, storage full), so every call fails quietly and
 * the page keeps working without persistence.
 */

/** The voter's polling unit code, saved by /follow. */
export const UNIT_STORAGE_KEY = "votelens.follow.unit";

export function readStored<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    return raw === null ? fallback : (JSON.parse(raw) as T);
  } catch {
    return fallback;
  }
}

export function writeStored(key: string, value: unknown) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Persistence is a convenience here, never a requirement.
  }
}

export function removeStored(key: string) {
  try {
    window.localStorage.removeItem(key);
  } catch {
    // See writeStored.
  }
}
