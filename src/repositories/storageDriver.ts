/**
 * Low-level key/value access. This is the ONLY module allowed to touch
 * `window.localStorage`; everything else goes through StorageRepository.
 *
 * When localStorage is unavailable (private mode, disabled storage, SSR) or a
 * write fails (quota), values are kept in memory so the app keeps working for
 * the current session.
 */
export interface KeyValueDriver {
  getItem(key: string): string | null
  setItem(key: string, value: string): void
  removeItem(key: string): void
  keys(): string[]
}

export function createMemoryDriver(): KeyValueDriver {
  const values = new Map<string, string>()
  return {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => {
      values.set(key, value)
    },
    removeItem: (key) => {
      values.delete(key)
    },
    keys: () => Array.from(values.keys()),
  }
}

function resolveLocalStorage(): Storage | null {
  if (typeof window === "undefined") return null
  try {
    const storage = window.localStorage
    const probe = "__caa_probe__"
    storage.setItem(probe, probe)
    storage.removeItem(probe)
    return storage
  } catch {
    return null
  }
}

export function createLocalStorageDriver(): KeyValueDriver {
  const storage = resolveLocalStorage()
  if (!storage) return createMemoryDriver()

  // Writes that fail (quota exceeded) land here and shadow the stored value.
  const overlay = createMemoryDriver()

  return {
    getItem(key) {
      const shadowed = overlay.getItem(key)
      if (shadowed !== null) return shadowed
      try {
        return storage.getItem(key)
      } catch {
        return null
      }
    },
    setItem(key, value) {
      try {
        storage.setItem(key, value)
        overlay.removeItem(key)
      } catch {
        overlay.setItem(key, value)
      }
    },
    removeItem(key) {
      overlay.removeItem(key)
      try {
        storage.removeItem(key)
      } catch {
        // Nothing else to do: the overlay copy is already gone.
      }
    },
    keys() {
      const keys = new Set(overlay.keys())
      try {
        for (let index = 0; index < storage.length; index += 1) {
          const key = storage.key(index)
          if (key !== null) keys.add(key)
        }
      } catch {
        // Storage became unreadable: the overlay keys are all we have.
      }
      return Array.from(keys)
    },
  }
}

/** Shared driver used by the app's repositories. */
export const browserStorageDriver: KeyValueDriver = createLocalStorageDriver()
