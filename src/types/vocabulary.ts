import type { FavoritePhrase, HistoryEntry } from "./index"

/**
 * Shape of the static vocabulary files in `src/data/vocabulary/*.json`.
 *
 * The JSON files are imported statically in `data/vocabulary/index.ts` and
 * checked with `satisfies`, so `tsc` fails if a file loses a required field or
 * changes a field's type. `validateVocabulary()` adds the checks TypeScript
 * cannot express (unique ids, known subcategories, color format, typos).
 */

/**
 * What a card IS: its identity and look. Defined exactly once in the whole
 * vocabulary, so the same concept always looks the same wherever it appears.
 */
export interface CardEntity {
  id: string
  word: string
  emoji: string
  bgColor: string
  textColor: string
  borderColor: string
  isCore?: boolean
}

/** A card defined in this category file, placed in one of its subcategories. */
export interface CardDefinition extends CardEntity {
  subcategory: string
}

/** A card defined in another file, also shown in this category. */
export interface CardReference {
  ref: string
  subcategory: string
}

export type CategoryCardEntry = CardDefinition | CardReference

export interface VocabularySubcategoryRecord {
  id: string
  name: string
  emoji: string
}

/** One file per category: `src/data/vocabulary/<id>.json`. */
export interface VocabularyCategoryFile {
  id: string
  name: string
  emoji: string
  bgColor: string
  textColor: string
  borderColor: string
  description?: string
  /** Display order of the subcategory tabs. */
  subcategories: VocabularySubcategoryRecord[]
  /** Cards in display order. Each `subcategory` must be listed above. */
  cards: CategoryCardEntry[]
}

/** A card that exists only in the core vocabulary (no category grid). */
export interface CoreCardDefinition extends CardEntity {
  category: string
  subcategory?: string
}

/** `src/data/vocabulary/_core.json`: the core vocabulary, in display order. */
export interface CoreVocabularyFile {
  description?: string
  cards: Array<CoreCardDefinition | { ref: string }>
}

export interface QuickAnswer {
  id: string
  text: string
  emoji: string
  color: string
  bg: string
}

export type SampleHistoryEntry = HistoryEntry
export type SampleFavoritePhrase = FavoritePhrase
