import type { Preferences } from "../types/storage"
import { preferencesRepository } from "../repositories"
import { DEFAULT_PREFERENCES } from "../repositories/schemas"

/**
 * Persisted user/caregiver preferences (single document `default`).
 *
 * Read with `getPreferences()`, change with `setPreference()` /
 * `updatePreferences()`, observe with `subscribePreferences()` (used by the
 * `usePreferences` hook and by the speech configuration).
 */
export type { Preferences }

const DOC_ID = "default"

function read(): Preferences {
  return preferencesRepository.get(DOC_ID) ?? { ...DEFAULT_PREFERENCES }
}

let current: Preferences = read()
const listeners = new Set<() => void>()

const unsubscribeRepository = preferencesRepository.subscribe(() => {
  current = read()
  listeners.forEach((listener) => listener())
})

if (import.meta.hot) {
  import.meta.hot.dispose(() => {
    unsubscribeRepository()
    listeners.clear()
  })
}

/** Stable snapshot: the same object until something changes. */
export function getPreferences(): Preferences {
  return current
}

export function updatePreferences(patch: Partial<Preferences>): void {
  const changed = (Object.keys(patch) as Array<keyof Preferences>).some(
    (key) => !Object.is(current[key], patch[key]),
  )
  if (!changed) return
  // The repository validates (and clamps) before writing, then notifies.
  preferencesRepository.set(DOC_ID, { ...current, ...patch })
}

export function setPreference<K extends keyof Preferences>(
  key: K,
  value: Preferences[K],
): void {
  updatePreferences({ [key]: value } as Partial<Preferences>)
}

export function subscribePreferences(listener: () => void): () => void {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}
