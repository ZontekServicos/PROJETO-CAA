/**
 * Low-level key/value access. This is the ONLY module allowed to touch
 * `window.localStorage`; everything else goes through StorageRepository.
 *
 * When a write cannot reach the disk (quota exceeded) or localStorage is not
 * available at all (private mode, disabled storage), the value is kept in
 * memory so the app keeps working for the current session. That is NEVER
 * silent: the driver reports it through `getStatus()` / `subscribeStatus()`,
 * and the UI warns the caregiver that the changes will be lost.
 */

/**
 * - `persistent`:  everything written is on disk.
 * - `unsaved`:     some writes only live in memory (storage full). They are
 *                  retried whenever space may have been freed.
 * - `unavailable`: no localStorage at all; nothing survives closing the app.
 */
export type PersistenceMode = "persistent" | "unsaved" | "unavailable"

export interface PersistenceStatus {
  readonly mode: PersistenceMode
  /** Keys whose latest value exists only in memory. */
  readonly pendingKeys: number
}

export interface KeyValueDriver {
  getItem(key: string): string | null
  setItem(key: string, value: string): void
  removeItem(key: string): void
  keys(): string[]
  /** Stable object until the status changes (safe for useSyncExternalStore). */
  getStatus(): PersistenceStatus
  subscribeStatus(listener: () => void): () => void
  /** Drops status listeners (dev hot reload). */
  dispose(): void
}

function createStatusStore(initial: PersistenceStatus) {
  let status = initial
  const listeners = new Set<() => void>()
  return {
    get: () => status,
    set(mode: PersistenceMode, pendingKeys: number) {
      if (status.mode === mode && status.pendingKeys === pendingKeys) return
      status = { mode, pendingKeys }
      listeners.forEach((listener) => listener())
    },
    subscribe(listener: () => void) {
      listeners.add(listener)
      return () => {
        listeners.delete(listener)
      }
    },
    clear: () => listeners.clear(),
  }
}

/**
 * Pure in-memory driver. `mode` says what it stands for: tests use
 * `persistent`; the browser fallback (no localStorage) uses `unavailable`.
 */
export function createMemoryDriver(mode: PersistenceMode = "persistent"): KeyValueDriver {
  const values = new Map<string, string>()
  const status = createStatusStore({ mode, pendingKeys: 0 })
  return {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => {
      values.set(key, value)
    },
    removeItem: (key) => {
      values.delete(key)
    },
    keys: () => Array.from(values.keys()),
    getStatus: status.get,
    subscribeStatus: status.subscribe,
    dispose: status.clear,
  }
}

/**
 * Returns localStorage when it can at least be READ. A full storage fails the
 * write probe but still holds the user's data, so it must not be discarded.
 */
function resolveLocalStorage(): Storage | null {
  if (typeof window === "undefined") return null
  try {
    const storage = window.localStorage
    storage.getItem("__caa_probe__")
    return storage
  } catch {
    return null
  }
}

/** Minimal Storage surface the driver needs (lets tests simulate a full disk). */
export type StorageLike = Pick<Storage, "getItem" | "setItem" | "removeItem" | "key" | "length">

export function createLocalStorageDriver(storage: StorageLike | null = resolveLocalStorage()): KeyValueDriver {
  if (!storage) return createMemoryDriver("unavailable")

  /** Writes that did not reach the disk; they shadow the stored value. */
  const pending = new Map<string, string>()
  const status = createStatusStore({ mode: "persistent", pendingKeys: 0 })
  const report = () => status.set(pending.size > 0 ? "unsaved" : "persistent", pending.size)

  const write = (key: string, value: string): boolean => {
    try {
      storage.setItem(key, value)
      return true
    } catch {
      return false
    }
  }

  /** Space may have been freed: try to persist what is still in memory. */
  const flushPending = () => {
    for (const [key, value] of pending) {
      if (write(key, value)) pending.delete(key)
    }
  }

  return {
    getItem(key) {
      const unsaved = pending.get(key)
      if (unsaved !== undefined) return unsaved
      try {
        return storage.getItem(key)
      } catch {
        return null
      }
    },
    setItem(key, value) {
      if (write(key, value)) {
        pending.delete(key)
        flushPending()
      } else {
        pending.set(key, value)
      }
      report()
    },
    removeItem(key) {
      pending.delete(key)
      try {
        storage.removeItem(key)
      } catch {
        // Nothing else to do: the in-memory copy is already gone.
      }
      flushPending()
      report()
    },
    keys() {
      const keys = new Set(pending.keys())
      try {
        for (let index = 0; index < storage.length; index += 1) {
          const key = storage.key(index)
          if (key !== null) keys.add(key)
        }
      } catch {
        // Storage became unreadable: the in-memory keys are all we have.
      }
      return Array.from(keys)
    },
    getStatus: status.get,
    subscribeStatus: status.subscribe,
    dispose: status.clear,
  }
}

/** Shared driver used by the app's repositories. */
export const browserStorageDriver: KeyValueDriver = createLocalStorageDriver()
