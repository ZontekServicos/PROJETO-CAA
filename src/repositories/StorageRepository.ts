import { browserStorageDriver, type KeyValueDriver } from "./storageDriver"

/**
 * Turns an untrusted value (parsed from storage, or given by a caller) into a
 * valid entity, or `null` when it cannot be used.
 */
export type Validator<T> = (value: unknown) => T | null

export interface StorageRepositoryOptions<T> {
  /** Key prefix. Each entity is stored at `<namespace>:<id>`. */
  namespace: string
  validate: Validator<T>
  driver?: KeyValueDriver
}

/**
 * Generic, strongly typed CRUD over a key/value store (localStorage by
 * default), simulating a table: one namespace per entity type, one key per id.
 *
 * - Every read and write goes through the entity validator.
 * - `subscribe` notifies after any change, including changes made in another
 *   browser tab.
 */
export class StorageRepository<T> {
  readonly namespace: string
  private readonly prefix: string
  private readonly validate: Validator<T>
  private readonly driver: KeyValueDriver
  private readonly listeners = new Set<() => void>()
  /** Removes the cross-tab listener; set while the repository is live. */
  private stopListeningToOtherTabs: (() => void) | null = null

  constructor({ namespace, validate, driver = browserStorageDriver }: StorageRepositoryOptions<T>) {
    if (!namespace || namespace.includes(":")) {
      throw new Error(`StorageRepository: namespace inválido "${namespace}"`)
    }
    this.namespace = namespace
    this.prefix = `${namespace}:`
    this.validate = validate
    this.driver = driver
    this.listenToOtherTabs()
  }

  get(id: string): T | null {
    const raw = this.driver.getItem(this.keyFor(id))
    if (raw === null) return null
    try {
      return this.validate(JSON.parse(raw))
    } catch {
      return null
    }
  }

  has(id: string): boolean {
    return this.get(id) !== null
  }

  /** Creates or replaces the entity. Throws if the value is not valid. */
  set(id: string, value: T): T {
    const valid = this.validate(value)
    if (valid === null) {
      throw new TypeError(`StorageRepository: valor inválido para ${this.keyFor(id)}`)
    }
    this.driver.setItem(this.keyFor(id), JSON.stringify(valid))
    this.emit()
    return valid
  }

  /** Returns `true` when something was removed. */
  delete(id: string): boolean {
    const key = this.keyFor(id)
    if (this.driver.getItem(key) === null) return false
    this.driver.removeItem(key)
    this.emit()
    return true
  }

  /** All valid entities, sorted by id. Invalid entries are skipped. */
  list(): T[] {
    return this.entries().map(([, value]) => value)
  }

  entries(): Array<[string, T]> {
    return this.driver
      .keys()
      .filter((key) => key.startsWith(this.prefix))
      .map((key) => key.slice(this.prefix.length))
      .sort()
      .map((id): [string, T | null] => [id, this.get(id)])
      .filter((entry): entry is [string, T] => entry[1] !== null)
  }

  clear(): void {
    const keys = this.driver.keys().filter((key) => key.startsWith(this.prefix))
    if (keys.length === 0) return
    keys.forEach((key) => this.driver.removeItem(key))
    this.emit()
  }

  subscribe(listener: () => void): () => void {
    this.listeners.add(listener)
    return () => {
      this.listeners.delete(listener)
    }
  }

  /**
   * Releases everything this repository registered (its window listener and
   * subscribers). Called on dev hot reload, when the module is re-created,
   * so old instances do not pile up listening to `storage` events.
   */
  dispose(): void {
    this.stopListeningToOtherTabs?.()
    this.stopListeningToOtherTabs = null
    this.listeners.clear()
  }

  private keyFor(id: string): string {
    if (!id) throw new Error(`StorageRepository: id vazio em "${this.namespace}"`)
    return this.prefix + id
  }

  private emit(): void {
    this.listeners.forEach((listener) => listener())
  }

  private listenToOtherTabs(): void {
    if (typeof window === "undefined") return
    const onStorage = (event: StorageEvent) => {
      if (event.key === null || event.key.startsWith(this.prefix)) this.emit()
    }
    window.addEventListener("storage", onStorage)
    this.stopListeningToOtherTabs = () => window.removeEventListener("storage", onStorage)
  }
}
