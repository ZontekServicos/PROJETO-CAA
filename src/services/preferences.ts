/**
 * Lightweight, persisted user/caregiver preferences.
 *
 * Kept intentionally small and framework-free so the caregiver/settings area can
 * grow on top of it. Read with `getPreferences()`, change with `setPreference()`,
 * and observe with `subscribePreferences()` (used by the `usePreferences` hook).
 */

export interface Preferences {
  /** Speak the word out loud the moment a card is tapped. Default: on. */
  speakOnTap: boolean
}

const STORAGE_KEY = "caa.preferences.v1"

const DEFAULTS: Preferences = {
  speakOnTap: true,
}

const listeners = new Set<() => void>()

function load(): Preferences {
  if (typeof window === "undefined") return { ...DEFAULTS }

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return { ...DEFAULTS }
    const parsed = JSON.parse(raw) as Partial<Preferences>
    return { ...DEFAULTS, ...parsed }
  } catch {
    return { ...DEFAULTS }
  }
}

let current: Preferences = load()

export function getPreferences(): Preferences {
  return current
}

export function setPreference<K extends keyof Preferences>(
  key: K,
  value: Preferences[K],
): void {
  if (current[key] === value) return
  current = { ...current, [key]: value }

  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(current))
  } catch {
    // Ignore persistence failures (private mode, storage disabled, ...).
  }

  listeners.forEach((listener) => listener())
}

export function subscribePreferences(listener: () => void): () => void {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}
