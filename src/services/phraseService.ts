import type { CAACard } from "../types"
import type { FavoritePhrase, SpokenPhrase } from "../types/storage"
import { favoritePhrasesRepository, phraseHistoryRepository, type StorageRepository } from "../repositories"
import { HISTORY_LIMIT, phraseKey } from "../repositories/schemas"
import { buildPhrase } from "../utils/phrase"

/**
 * Phrases the child actually spoke (FALAR) and the ones saved as favorite.
 * Everything lives on this device only: there is no account, so another
 * phone or browser starts from zero.
 *
 * Integrity across tabs: every phrase and every favorite is its own storage
 * entry. Each change is ONE write of ONE key (add / delete), never a
 * read-modify-write of a shared list, so two tabs acting at the same time
 * cannot erase each other's data. Lists are rebuilt by reading the keys.
 */
export interface PhrasesSnapshot {
  /** Newest first, at most HISTORY_LIMIT. */
  readonly history: readonly SpokenPhrase[]
  /** In the order they were favorited. */
  readonly favorites: readonly FavoritePhrase[]
}

function createId(): string {
  const random =
    typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID().slice(0, 8)
      : Math.random().toString(36).slice(2, 10)
  return `${Date.now().toString(36)}-${random}`
}

/** Newest first; ties (same millisecond, two tabs) broken by id. */
const newestFirst = (a: SpokenPhrase, b: SpokenPhrase) =>
  b.spokenAt.localeCompare(a.spokenAt) || b.id.localeCompare(a.id)

/** Cards used most often in the given phrases, most used first. */
export function mostUsedCardIds(history: readonly SpokenPhrase[], limit: number): string[] {
  const counts = new Map<string, number>()
  for (const entry of history) {
    for (const id of entry.cardIds) counts.set(id, (counts.get(id) ?? 0) + 1)
  }
  return Array.from(counts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([id]) => id)
}

export class PhraseService {
  private snapshot: PhrasesSnapshot | null = null
  private readonly listeners = new Set<() => void>()
  private readonly unsubscribers: ReadonlyArray<() => void>

  constructor(
    private readonly historyRepository: StorageRepository<SpokenPhrase>,
    private readonly favoritesRepository: StorageRepository<FavoritePhrase>,
  ) {
    // Also fires for writes made in other tabs (storage events).
    const invalidate = () => {
      this.snapshot = null
      this.listeners.forEach((listener) => listener())
    }
    this.unsubscribers = [historyRepository.subscribe(invalidate), favoritesRepository.subscribe(invalidate)]
  }

  /** Stable until something changes (safe for useSyncExternalStore). */
  getSnapshot = (): PhrasesSnapshot => {
    if (!this.snapshot) {
      this.snapshot = {
        history: this.historyRepository.list().sort(newestFirst).slice(0, HISTORY_LIMIT),
        favorites: this.favoritesRepository
          .list()
          .sort((a, b) => a.savedAt.localeCompare(b.savedAt) || a.id.localeCompare(b.id)),
      }
    }
    return this.snapshot
  }

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener)
    return () => {
      this.listeners.delete(listener)
    }
  }

  // ---- History -----------------------------------------------------------

  /** Saves a phrase that was just spoken (one new key). Returns it, or null if empty. */
  recordPhrase(cards: readonly CAACard[], spokenAt: Date = new Date()): SpokenPhrase | null {
    const text = buildPhrase(cards)
    if (!text) return null
    const entry: SpokenPhrase = {
      id: createId(),
      text,
      cardIds: cards.map((card) => card.id),
      emoji: cards[0]?.emoji ?? "💬",
      spokenAt: spokenAt.toISOString(),
    }
    this.historyRepository.set(entry.id, entry)
    this.pruneHistory()
    return entry
  }

  /**
   * Keeps the newest HISTORY_LIMIT phrases. Deleting a key twice (two tabs
   * pruning at once) is harmless.
   */
  private pruneHistory(): void {
    const all = this.historyRepository.list()
    if (all.length <= HISTORY_LIMIT) return
    all
      .sort(newestFirst)
      .slice(HISTORY_LIMIT)
      .forEach((entry) => this.historyRepository.delete(entry.id))
  }

  removeFromHistory(id: string): void {
    this.historyRepository.delete(id)
  }

  /** Deletes the phrases that exist now; a phrase recorded meanwhile by another tab stays. */
  clearHistory(): void {
    this.historyRepository.clear()
  }

  // ---- Favorites ---------------------------------------------------------

  isFavorite(text: string): boolean {
    return this.favoritesRepository.has(phraseKey(text))
  }

  /**
   * Adds the phrase to favorites, or removes it if it is already there.
   * The key is the normalized text: the same phrase favorited in two tabs is
   * one entry, and other favorites are never touched.
   */
  toggleFavorite(phrase: SpokenPhrase): boolean {
    const id = phraseKey(phrase.text)
    if (this.favoritesRepository.has(id)) {
      this.favoritesRepository.delete(id)
      return false
    }
    this.favoritesRepository.set(id, { ...phrase, id, savedAt: new Date().toISOString() })
    return true
  }

  removeFavorite(id: string): void {
    this.favoritesRepository.delete(id)
  }

  /** Releases subscriptions (dev hot reload). */
  dispose(): void {
    this.unsubscribers.forEach((unsubscribe) => unsubscribe())
    this.listeners.clear()
  }
}

export const phraseService = new PhraseService(phraseHistoryRepository, favoritePhrasesRepository)

if (import.meta.hot) {
  import.meta.hot.dispose(() => phraseService.dispose())
}
