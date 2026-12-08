import type { CAACard } from "../types"
import type { FavoritePhrases, PhraseHistory, SpokenPhrase } from "../types/storage"
import { favoritePhrasesRepository, phraseHistoryRepository, type StorageRepository } from "../repositories"
import { HISTORY_LIMIT } from "../repositories/schemas"
import { buildPhrase } from "../utils/phrase"

/**
 * Phrases the child actually spoke (FALAR) and the ones saved as favorite.
 * Everything lives on this device only: there is no account, so another
 * phone or browser starts from zero.
 */
export interface PhrasesSnapshot {
  /** Newest first. */
  readonly history: readonly SpokenPhrase[]
  readonly favorites: readonly SpokenPhrase[]
}

const HISTORY_ID = "recent"
const FAVORITES_ID = "default"

/** Same phrase regardless of case/spacing ("Eu quero água" = "eu  quero água"). */
const phraseKey = (text: string) => text.trim().replace(/\s+/g, " ").toLocaleLowerCase("pt-BR")

function createId(): string {
  const random =
    typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID().slice(0, 8)
      : Math.random().toString(36).slice(2, 10)
  return `${Date.now().toString(36)}-${random}`
}

/** Cards used most often in the given phrases, most used first (ties: most recent first). */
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
    private readonly historyRepository: StorageRepository<PhraseHistory>,
    private readonly favoritesRepository: StorageRepository<FavoritePhrases>,
  ) {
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
        history: this.historyRepository.get(HISTORY_ID)?.entries ?? [],
        favorites: this.favoritesRepository.get(FAVORITES_ID)?.items ?? [],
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

  /** Saves a phrase that was just spoken. Returns it, or null if empty. */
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
    const entries = [entry, ...this.getSnapshot().history].slice(0, HISTORY_LIMIT)
    this.historyRepository.set(HISTORY_ID, { entries })
    return entry
  }

  removeFromHistory(id: string): void {
    const history = this.getSnapshot().history
    const entries = history.filter((entry) => entry.id !== id)
    if (entries.length !== history.length) this.historyRepository.set(HISTORY_ID, { entries })
  }

  clearHistory(): void {
    if (this.getSnapshot().history.length > 0) this.historyRepository.set(HISTORY_ID, { entries: [] })
  }

  // ---- Favorites ---------------------------------------------------------

  isFavorite(text: string): boolean {
    const key = phraseKey(text)
    return this.getSnapshot().favorites.some((item) => phraseKey(item.text) === key)
  }

  /** Adds the phrase to favorites, or removes it if it is already there. */
  toggleFavorite(phrase: SpokenPhrase): boolean {
    const key = phraseKey(phrase.text)
    const favorites = this.getSnapshot().favorites
    const exists = favorites.some((item) => phraseKey(item.text) === key)
    const items = exists
      ? favorites.filter((item) => phraseKey(item.text) !== key)
      : [...favorites, { ...phrase, id: createId() }]
    this.favoritesRepository.set(FAVORITES_ID, { items })
    return !exists
  }

  removeFavorite(id: string): void {
    const favorites = this.getSnapshot().favorites
    const items = favorites.filter((item) => item.id !== id)
    if (items.length !== favorites.length) this.favoritesRepository.set(FAVORITES_ID, { items })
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
