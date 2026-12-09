import type { CAACard } from "./index"

/**
 * Entities persisted through the StorageRepository layer.
 *
 * Each entity has a validator in `repositories/schemas.ts`: anything read from
 * storage is untrusted (old versions, manual edits, other tabs) and is checked
 * before reaching the app.
 */

/** User/caregiver preferences. One document, id `default`. */
export interface Preferences {
  /** Speak the word out loud the moment a card is tapped. */
  speakOnTap: boolean
  /** Speech rate passed to the synthesizer (1 = normal speed). */
  voiceRate: number
  /** Speech pitch passed to the synthesizer (1 = natural pitch). */
  voicePitch: number
  /** Speech volume, 0 (mute) to 1 (full). */
  voiceVolume: number
  /** Card size: also sets how many cards fit per row. */
  cardSize: CardSize
  darkMode: boolean
  /** Solid black borders, no shadows/gradients, vivid colors (low vision). */
  highContrast: boolean
}

export type CardSize = "small" | "medium" | "large"

/**
 * "Visual memory" of the home grid. One document, id `home`.
 *
 * - `cardOrder`: card ids in the position the caregiver chose. Cards missing
 *   from this list are shown after the ordered ones, in vocabulary order, so a
 *   new card never shifts the cards the child already knows.
 * - `favoriteCardIds`: visual anchors. Marking a card as favorite flags it but
 *   never moves it.
 */
export interface HomeLayout {
  cardOrder: string[]
  favoriteCardIds: string[]
}

/** A card created by the user/caregiver, merged into the static vocabulary. */
export interface CustomCard extends CAACard {
  custom: true
  category: string
  categoryId: string
  subcategory: string
  subcategoryId: string
  order: number
  createdAt: string
}

/** What a caller provides to create a custom card. */
export interface CustomCardInput {
  word: string
  emoji: string
  categoryId: string
  /** Existing subcategory of the category. Omitted = "Meus cartões". */
  subcategoryId?: string
  image?: string
  isCore?: boolean
}

/** Fields of a custom card that can be edited after creation. */
export type CustomCardPatch = Partial<
  Pick<CustomCard, "word" | "emoji" | "image" | "isCore" | "order">
>

/**
 * A phrase spoken with FALAR. Kept only on this device (no account):
 * changing phone or browser starts from zero.
 *
 * Each phrase is its own storage entry (`caa.history:<id>`): recording is a
 * single atomic write that cannot erase what another tab recorded.
 */
export interface SpokenPhrase {
  id: string
  /** Exactly what was spoken. */
  text: string
  /** Cards that formed it, in order (feeds "Mais usados"). */
  cardIds: string[]
  /** Pictogram shown next to the phrase (first card's emoji). */
  emoji: string
  /** ISO date-time. */
  spokenAt: string
}

/**
 * A phrase saved as favorite. Stored one per key, the key being the
 * normalized text, so two tabs favoriting the same phrase write the same
 * entry (no duplicates) and never overwrite each other's other favorites.
 */
export interface FavoritePhrase extends SpokenPhrase {
  /** ISO date-time it was favorited (list order). */
  savedAt: string
}

/** LEGACY (read only, for migration): the whole history in one document. */
export interface PhraseHistory {
  entries: SpokenPhrase[]
}

/** LEGACY (read only, for migration): all favorites in one document. */
export interface FavoritePhrases {
  items: SpokenPhrase[]
}
