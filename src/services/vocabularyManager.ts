import { allCards, categories as seedCategories, coreCards, ID_ALIASES } from "../data/vocabulary"
import type { CAACard, Category, Subcategory } from "../types"
import type { CustomCard, CustomCardInput, CustomCardPatch } from "../types/storage"
import { customCardRepository, type StorageRepository } from "../repositories"
import { CUSTOM_ID_PREFIX, isCustomCardId } from "../repositories/schemas"

/**
 * Vocabulary provider: the static JSON vocabulary (`data/vocabulary/`) merged
 * with the user's custom cards from storage.
 *
 * Screens read the merged result (`getSnapshot()` / `useVocabulary()`) and
 * never import the JSON directly, so the source can later move to an API
 * without touching the UI.
 */
export interface VocabularySnapshot {
  readonly cards: readonly CAACard[]
  readonly categories: readonly Category[]
  readonly byId: ReadonlyMap<string, CAACard>
}

/** Subcategory that receives custom cards created without one. */
export const CUSTOM_SUBCATEGORY: Readonly<Omit<Subcategory, "items">> = {
  id: "personalizados",
  name: "Meus cartões",
  emoji: "⭐",
}

export interface CardFilter {
  search?: string
  /** `"todos"` or empty = every subcategory. */
  subcategoryId?: string
}

/** Pure search + subcategory filter shared by the screens. */
export function filterCards(
  cards: readonly CAACard[],
  { search = "", subcategoryId = "todos" }: CardFilter,
): CAACard[] {
  const term = search.trim().toLocaleLowerCase("pt-BR")
  return cards.filter((card) => {
    const matchesSearch = !term || card.word.toLocaleLowerCase("pt-BR").includes(term)
    const matchesSubcategory =
      !subcategoryId || subcategoryId === "todos" || card.subcategory === subcategoryId
    return matchesSearch && matchesSubcategory
  })
}

function uniqueById(cards: readonly CAACard[]): CAACard[] {
  return Array.from(new Map(cards.map((card) => [card.id, card])).values())
}

function createId(): string {
  const random =
    typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID().slice(0, 8)
      : Math.random().toString(36).slice(2, 10)
  return `${CUSTOM_ID_PREFIX}${Date.now().toString(36)}-${random}`
}

export class VocabularyManager {
  private snapshot: VocabularySnapshot | null = null
  private readonly listeners = new Set<() => void>()
  private readonly seedCards: readonly CAACard[]
  private readonly seedIds: ReadonlySet<string>

  constructor(
    seedCardList: readonly CAACard[],
    private readonly seedCategoryList: readonly Category[],
    private readonly coreCards: readonly CAACard[],
    private readonly repository: StorageRepository<CustomCard>,
    /** Old id → current id of unified concepts. */
    private readonly aliases: Readonly<Record<string, string>> = {},
  ) {
    this.seedCards = uniqueById(seedCardList)
    this.seedIds = new Set(this.seedCards.map((card) => card.id))
    this.unsubscribeRepository = repository.subscribe(() => {
      this.snapshot = null
      this.listeners.forEach((listener) => listener())
    })
  }

  private readonly unsubscribeRepository: () => void

  /** Releases subscriptions (dev hot reload). */
  dispose(): void {
    this.unsubscribeRepository()
    this.listeners.clear()
  }

  // ---- Reading ------------------------------------------------------------

  /** Stable until the custom cards change (safe for useSyncExternalStore). */
  getSnapshot = (): VocabularySnapshot => {
    if (!this.snapshot) this.snapshot = this.build()
    return this.snapshot
  }

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener)
    return () => {
      this.listeners.delete(listener)
    }
  }

  getAllCards(): readonly CAACard[] {
    return this.getSnapshot().cards
  }

  /**
   * Current id of a card; old ids of unified concepts map to the new one.
   * Custom ids (`custom-…`) are never aliased.
   */
  resolveId = (id: string): string => (isCustomCardId(id) ? id : (this.aliases[id] ?? id))

  /** Accepts old (unified) ids too. */
  getCard(id: string): CAACard | undefined {
    return this.getSnapshot().byId.get(this.resolveId(id))
  }

  getCategories(): readonly Category[] {
    return this.getSnapshot().categories
  }

  getCategory(id: string): Category | undefined {
    return this.getSnapshot().categories.find((category) => category.id === id)
  }

  /** Cards of a category in vocabulary order (subcategory by subcategory). */
  getCardsForCategory(categoryId: string): CAACard[] {
    const category = this.getCategory(categoryId)
    if (category?.subcategories?.length) {
      return category.subcategories.flatMap((subcategory) => subcategory.items)
    }
    return this.getSnapshot().cards.filter((card) => card.category === categoryId)
  }

  /** The core vocabulary ("Eu", "Quero", ...). */
  getCoreCards(): readonly CAACard[] {
    return this.coreCards
  }

  getCustomCards(): CustomCard[] {
    return this.sortedCustomCards()
  }

  // ---- Custom cards (CRUD) -------------------------------------------------

  addCustomCard(input: CustomCardInput): CustomCard {
    const category = this.seedCategoryList.find((item) => item.id === input.categoryId)
    if (!category) {
      throw new Error(`Categoria inexistente: ${input.categoryId}`)
    }

    const subcategoryId = input.subcategoryId ?? CUSTOM_SUBCATEGORY.id
    const knownSubcategory =
      subcategoryId === CUSTOM_SUBCATEGORY.id ||
      Boolean(category.subcategories?.some((item) => item.id === subcategoryId))
    if (!knownSubcategory) {
      throw new Error(`Subcategoria inexistente em ${category.id}: ${subcategoryId}`)
    }

    const sameCategory = this.repository
      .list()
      .filter((card) => card.categoryId === category.id)

    const card: CustomCard = {
      id: createId(),
      word: input.word.trim(),
      emoji: input.emoji,
      image: input.image,
      bgColor: category.bgColor,
      textColor: category.textColor,
      borderColor: category.borderColor,
      category: category.id,
      categoryId: category.id,
      subcategory: subcategoryId,
      subcategoryId,
      isCore: input.isCore ?? false,
      favorite: false,
      custom: true,
      order: sameCategory.reduce((max, item) => Math.max(max, item.order + 1), 0),
      createdAt: new Date().toISOString(),
    }

    return this.repository.set(card.id, card)
  }

  updateCustomCard(id: string, patch: CustomCardPatch): CustomCard | null {
    const existing = this.repository.get(id)
    if (!existing) return null
    return this.repository.set(id, { ...existing, ...patch, id })
  }

  removeCustomCard(id: string): boolean {
    return this.repository.delete(id)
  }

  // ---- Merge ---------------------------------------------------------------

  private sortedCustomCards(): CustomCard[] {
    // Only well-formed custom ids stored under their own key: a corrupted or
    // hand-edited entry can never shadow or impersonate a built-in card.
    return this.repository
      .entries()
      .filter(([key, card]) => key === card.id && isCustomCardId(card.id) && !this.seedIds.has(card.id))
      .map(([, card]) => card)
      .sort((a, b) => a.order - b.order || a.createdAt.localeCompare(b.createdAt))
  }

  private build(): VocabularySnapshot {
    const custom = this.sortedCustomCards()
    const cards = [...this.seedCards, ...custom]

    const categories = this.seedCategoryList.map((category) => {
      const extras = custom.filter((card) => card.categoryId === category.id)
      if (extras.length === 0) return category

      const seedSubcategories = category.subcategories ?? []
      const subcategories: Subcategory[] = seedSubcategories.map((subcategory) => {
        const added = extras.filter((card) => card.subcategoryId === subcategory.id)
        return added.length ? { ...subcategory, items: [...subcategory.items, ...added] } : subcategory
      })

      const knownIds = new Set(seedSubcategories.map((subcategory) => subcategory.id))
      const loose = extras.filter((card) => !knownIds.has(card.subcategoryId))
      if (loose.length) {
        subcategories.push({ ...CUSTOM_SUBCATEGORY, items: loose })
      }

      return {
        ...category,
        cardCount: category.cardCount + extras.length,
        subcategories,
      }
    })

    return {
      cards,
      categories,
      byId: new Map(cards.map((card) => [card.id, card])),
    }
  }
}

export const vocabularyManager = new VocabularyManager(
  allCards,
  seedCategories,
  coreCards,
  customCardRepository,
  ID_ALIASES,
)

if (import.meta.hot) {
  import.meta.hot.dispose(() => vocabularyManager.dispose())
}
