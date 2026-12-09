import type { CAACard } from "../types"
import type { HomeLayout } from "../types/storage"
import { layoutRepository, type StorageRepository } from "../repositories"
import { DEFAULT_QUICK_ACCESS_IDS } from "../data/vocabulary"
import { EMPTY_HOME_LAYOUT } from "../repositories/schemas"
import { vocabularyManager, type VocabularyManager } from "./vocabularyManager"

/**
 * "Visual memory": where each card sits on the home grid and which cards are
 * visual anchors (favorites).
 *
 * Spatial stability rules (a child finds cards by position):
 * - The order saved by the caregiver is always respected.
 * - Cards that are not in the saved order (new or custom cards) go AFTER the
 *   ordered ones, never in between.
 * - Removed cards just disappear; the others keep their relative positions.
 * - Marking a favorite flags the card (`favorite: true`) but never moves it.
 *
 * Rendering cost (low-end phones): results are structurally shared. After a
 * change, a list whose cards did not change is returned as the SAME array, and
 * an unchanged card is the SAME object, so React (useSyncExternalStore +
 * memoized cards) skips everything that did not actually change.
 */
export const HOME_CATEGORY_ID = "principais"

/** "Acesso rápido" holds 6 to 12 cards: more would push the categories away. */
export const MAX_QUICK_ACCESS = 12

const LAYOUT_ID = "home"
/** Cache slot for the favorites list (category ids never start with "__"). */
const FAVORITES_KEY = "__favorites__"
const EMPTY: readonly CAACard[] = []

/** Applies a saved order to a list of cards (stable for unknown ids). */
export function arrangeByOrder(cards: readonly CAACard[], order: readonly string[]): CAACard[] {
  const position = new Map(order.map((id, index) => [id, index]))
  const placed = cards
    .filter((card) => position.has(card.id))
    .sort((a, b) => (position.get(a.id) ?? 0) - (position.get(b.id) ?? 0))
  const rest = cards.filter((card) => !position.has(card.id))
  return [...placed, ...rest]
}

const sameItems = (a: readonly unknown[], b: readonly unknown[]) =>
  a.length === b.length && a.every((item, index) => item === b[index])

const sameIds = (a: readonly string[], b: readonly string[]) =>
  a.length === b.length && a.every((id, index) => id === b[index])

export class LayoutService {
  private readonly listeners = new Set<() => void>()
  /** Parsed layout document; null = read again from the repository. */
  private layout: HomeLayout | null = null
  /** Last result per category (kept across changes for structural sharing). */
  private readonly results = new Map<string, readonly CAACard[]>()
  /** Keys whose result is up to date with the current layout/vocabulary. */
  private readonly fresh = new Set<string>()
  /** One stable "favorite" copy per card object. */
  private readonly favoriteCopies = new WeakMap<CAACard, CAACard>()

  constructor(
    private readonly repository: StorageRepository<HomeLayout>,
    private readonly vocabulary: VocabularyManager,
  ) {
    const invalidate = () => {
      this.layout = null
      this.fresh.clear()
      this.listeners.forEach((listener) => listener())
    }
    this.unsubscribers = [repository.subscribe(invalidate), vocabulary.subscribe(invalidate)]
    this.migrateCardIds()
  }

  private readonly unsubscribers: ReadonlyArray<() => void>

  /** Releases subscriptions (dev hot reload). */
  dispose(): void {
    this.unsubscribers.forEach((unsubscribe) => unsubscribe())
    this.listeners.clear()
  }

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener)
    return () => {
      this.listeners.delete(listener)
    }
  }

  getLayout(): HomeLayout {
    if (!this.layout) {
      // Fresh device (nothing saved yet): start with the urgent needs in
      // "Acesso rápido". Once the caregiver changes anything, the saved
      // layout wins, even if they remove every card.
      this.layout = this.repository.get(LAYOUT_ID) ?? {
        cardOrder: [...EMPTY_HOME_LAYOUT.cardOrder],
        favoriteCardIds: [...DEFAULT_QUICK_ACCESS_IDS],
      }
    }
    return this.layout
  }

  /**
   * The layout as stored RIGHT NOW (not the cache), used before every write.
   * The layout is one document, so another tab may have changed it since
   * this tab last read it; re-reading first and changing only the field
   * being edited keeps the other tab's change (e.g. tab A reorders while
   * tab B pins a card: both survive). If it changed, cached results are
   * dropped so derived values (home order) are recomputed from it.
   */
  private latestLayout(): HomeLayout {
    const stored = this.repository.get(LAYOUT_ID)
    if (
      stored &&
      (!this.layout ||
        !sameIds(stored.cardOrder, this.layout.cardOrder) ||
        !sameIds(stored.favoriteCardIds, this.layout.favoriteCardIds))
    ) {
      this.layout = stored
      this.fresh.clear()
    }
    return this.getLayout()
  }

  /** Home cards in their saved positions, with `favorite` flags applied. */
  getHomeLayout = (): readonly CAACard[] => this.getCategoryCards(HOME_CATEGORY_ID)

  /**
   * Cards of any category, ready for display: the home category follows the
   * saved order; every category gets the favorite flags. `null` = no category.
   */
  getCategoryCards = (categoryId: string | null): readonly CAACard[] => {
    if (!categoryId) return EMPTY
    return this.memo(categoryId, () => {
      const layout = this.getLayout()
      const cards = this.vocabulary.getCardsForCategory(categoryId)
      const ordered = categoryId === HOME_CATEGORY_ID ? arrangeByOrder(cards, layout.cardOrder) : cards
      const favorites = new Set(layout.favoriteCardIds)
      return ordered.map((card) => (favorites.has(card.id) ? this.asFavorite(card) : card))
    })
  }

  getFavoriteIds(): readonly string[] {
    return this.getLayout().favoriteCardIds
  }

  isFavorite(cardId: string): boolean {
    return this.getLayout().favoriteCardIds.includes(this.vocabulary.resolveId(cardId))
  }

  /** Favorite cards ("visual anchors") in the order they were marked. Stable snapshot. */
  getFavoriteCards = (): readonly CAACard[] =>
    this.memo(FAVORITES_KEY, () =>
      this.getLayout()
        .favoriteCardIds.map((id) => this.vocabulary.getCard(id))
        .filter((card): card is CAACard => Boolean(card))
        .map((card) => this.asFavorite(card)),
    )

  /**
   * Moves one home card to `toIndex` (0-based, clamped) and persists the whole
   * order. Used by the caregiver's arrows and drag-and-drop.
   */
  moveCard(cardId: string, toIndex: number): void {
    const id = this.vocabulary.resolveId(cardId)
    this.latestLayout()
    const ids = this.getHomeLayout().map((card) => card.id)
    const from = ids.indexOf(id)
    if (from === -1) return
    const target = Math.min(ids.length - 1, Math.max(0, Math.round(toIndex)))
    if (target === from) return
    ids.splice(from, 1)
    ids.splice(target, 0, id)
    this.updateCardOrder(ids)
  }

  /** Adds/removes the card from the visual anchors. Returns the new state. */
  toggleFavorite(cardId: string): boolean {
    const id = this.vocabulary.resolveId(cardId)
    if (!this.vocabulary.getCard(id)) {
      throw new Error(`Cartão inexistente: ${cardId}`)
    }
    const layout = this.latestLayout()
    const isFavorite = layout.favoriteCardIds.includes(id)
    const favoriteCardIds = isFavorite
      ? layout.favoriteCardIds.filter((item) => item !== id)
      : [...layout.favoriteCardIds, id]

    this.repository.set(LAYOUT_ID, { ...layout, favoriteCardIds })
    return !isFavorite
  }

  /**
   * Persists the home order. `newOrder` may be partial (e.g. one card dragged):
   * the given ids come first, the remaining home cards keep their current
   * relative positions after them. Unknown ids are ignored.
   */
  updateCardOrder(newOrder: readonly string[]): void {
    const homeIds = new Set(this.vocabulary.getCardsForCategory(HOME_CATEGORY_ID).map((card) => card.id))
    const requested = Array.from(new Set(newOrder.map((id) => this.vocabulary.resolveId(id)))).filter((id) =>
      homeIds.has(id),
    )
    const requestedSet = new Set(requested)
    const layout = this.latestLayout()
    const remaining = this.getHomeLayout()
      .map((card) => card.id)
      .filter((id) => !requestedSet.has(id))

    const cardOrder = [...requested, ...remaining]
    if (sameIds(cardOrder, layout.cardOrder)) return
    this.repository.set(LAYOUT_ID, { ...layout, cardOrder })
  }

  /** Drops a card from the saved order and the anchors (e.g. a deleted custom card). */
  forgetCard(cardId: string): void {
    const layout = this.latestLayout()
    if (!layout.cardOrder.includes(cardId) && !layout.favoriteCardIds.includes(cardId)) return
    this.repository.set(LAYOUT_ID, {
      cardOrder: layout.cardOrder.filter((id) => id !== cardId),
      favoriteCardIds: layout.favoriteCardIds.filter((id) => id !== cardId),
    })
  }

  /** Back to the vocabulary's default order. Favorites are kept. */
  resetCardOrder(): void {
    const layout = this.latestLayout()
    if (layout.cardOrder.length === 0) return
    this.repository.set(LAYOUT_ID, { ...layout, cardOrder: [] })
  }

  /**
   * Rewrites saved ids of unified concepts to their current id (e.g.
   * "brincar-acao" → "brincar"), keeping the first position when two old ids
   * became the same card. Idempotent; runs at startup. Returns true if it
   * changed the stored layout.
   */
  migrateCardIds(): boolean {
    const stored = this.repository.get(LAYOUT_ID)
    if (!stored) return false
    const remap = (ids: readonly string[]) => Array.from(new Set(ids.map((id) => this.vocabulary.resolveId(id))))
    const cardOrder = remap(stored.cardOrder)
    const favoriteCardIds = remap(stored.favoriteCardIds)
    if (sameIds(cardOrder, stored.cardOrder) && sameIds(favoriteCardIds, stored.favoriteCardIds)) return false
    this.repository.set(LAYOUT_ID, { cardOrder, favoriteCardIds })
    return true
  }

  /** Recomputes `key` once per change and reuses the previous array if equal. */
  private memo(key: string, compute: () => readonly CAACard[]): readonly CAACard[] {
    const previous = this.results.get(key)
    if (previous && this.fresh.has(key)) return previous
    const next = compute()
    const result = previous && sameItems(previous, next) ? previous : next
    this.results.set(key, result)
    this.fresh.add(key)
    return result
  }

  private asFavorite(card: CAACard): CAACard {
    if (card.favorite) return card
    let copy = this.favoriteCopies.get(card)
    if (!copy) {
      copy = { ...card, favorite: true }
      this.favoriteCopies.set(card, copy)
    }
    return copy
  }
}

export const layoutService = new LayoutService(layoutRepository, vocabularyManager)

if (import.meta.hot) {
  import.meta.hot.dispose(() => layoutService.dispose())
}
