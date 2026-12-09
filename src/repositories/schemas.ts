import type {
  CardSize,
  CustomCard,
  FavoritePhrase,
  FavoritePhrases,
  HomeLayout,
  PhraseHistory,
  Preferences,
  SpokenPhrase,
} from "../types/storage"

/**
 * Mandatory prefix of every custom card id. Static vocabulary ids may never
 * start with it (checked by the vocabulary validator), so a custom card can
 * never collide with, or be redirected by an alias to, a built-in card.
 */
export const CUSTOM_ID_PREFIX = "custom-"

export const isCustomCardId = (id: string): boolean =>
  id.startsWith(CUSTOM_ID_PREFIX) && id.length > CUSTOM_ID_PREFIX.length

/** Allowed range of the voice controls (also used by the Profile sliders). */
export const VOICE_LIMITS = {
  rate: { min: 0.5, max: 1.5, step: 0.05 },
  pitch: { min: 0.5, max: 1.5, step: 0.05 },
  volume: { min: 0, max: 1, step: 0.05 },
} as const

export const CARD_SIZES: readonly CardSize[] = ["small", "medium", "large"]

export const DEFAULT_PREFERENCES: Readonly<Preferences> = {
  speakOnTap: true,
  voiceRate: 0.9,
  voicePitch: 1,
  voiceVolume: 1,
  cardSize: "medium",
  darkMode: false,
  highContrast: false,
}

export const EMPTY_HOME_LAYOUT: Readonly<HomeLayout> = {
  cardOrder: [],
  favoriteCardIds: [],
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value)

const isNonEmptyString = (value: unknown): value is string =>
  typeof value === "string" && value.trim().length > 0

const optionalString = (value: unknown): string | undefined =>
  typeof value === "string" && value.length > 0 ? value : undefined

const finiteOr = (value: unknown, fallback: number): number =>
  typeof value === "number" && Number.isFinite(value) ? value : fallback

export const clamp = (value: number, range: { min: number; max: number }): number =>
  Math.min(range.max, Math.max(range.min, value))

/** Unique, non-empty strings, first occurrence wins. */
const uniqueIds = (value: unknown): string[] =>
  Array.isArray(value)
    ? Array.from(new Set(value.filter(isNonEmptyString)))
    : []

/** Missing or wrong fields fall back to defaults; numbers are clamped. */
export function validatePreferences(value: unknown): Preferences | null {
  if (!isRecord(value)) return null
  return {
    speakOnTap:
      typeof value.speakOnTap === "boolean"
        ? value.speakOnTap
        : DEFAULT_PREFERENCES.speakOnTap,
    voiceRate: clamp(
      finiteOr(value.voiceRate, DEFAULT_PREFERENCES.voiceRate),
      VOICE_LIMITS.rate,
    ),
    voicePitch: clamp(
      finiteOr(value.voicePitch, DEFAULT_PREFERENCES.voicePitch),
      VOICE_LIMITS.pitch,
    ),
    voiceVolume: clamp(
      finiteOr(value.voiceVolume, DEFAULT_PREFERENCES.voiceVolume),
      VOICE_LIMITS.volume,
    ),
    cardSize: CARD_SIZES.includes(value.cardSize as CardSize)
      ? (value.cardSize as CardSize)
      : DEFAULT_PREFERENCES.cardSize,
    darkMode: typeof value.darkMode === "boolean" ? value.darkMode : DEFAULT_PREFERENCES.darkMode,
    highContrast:
      typeof value.highContrast === "boolean" ? value.highContrast : DEFAULT_PREFERENCES.highContrast,
  }
}

export function validateHomeLayout(value: unknown): HomeLayout | null {
  if (!isRecord(value)) return null
  return {
    cardOrder: uniqueIds(value.cardOrder),
    favoriteCardIds: uniqueIds(value.favoriteCardIds),
  }
}

export function validateCustomCard(value: unknown): CustomCard | null {
  if (!isRecord(value)) return null
  const { id, word, emoji, categoryId, subcategoryId } = value
  if (
    !isNonEmptyString(id) ||
    !isCustomCardId(id) ||
    !isNonEmptyString(word) ||
    !isNonEmptyString(emoji) ||
    !isNonEmptyString(categoryId) ||
    !isNonEmptyString(subcategoryId)
  ) {
    return null
  }

  return {
    id,
    word: word.trim(),
    emoji,
    image: optionalString(value.image),
    bgColor: optionalString(value.bgColor) ?? "#EEF1FE",
    textColor: optionalString(value.textColor) ?? "#1F2A44",
    borderColor: optionalString(value.borderColor) ?? "#C7D2FE",
    category: categoryId,
    categoryId,
    subcategory: subcategoryId,
    subcategoryId,
    isCore: value.isCore === true,
    favorite: false,
    custom: true,
    order: finiteOr(value.order, 0),
    createdAt: optionalString(value.createdAt) ?? new Date(0).toISOString(),
  }
}

/** Newest phrases kept in the history (older ones are dropped). */
export const HISTORY_LIMIT = 100

export function validateSpokenPhrase(value: unknown): SpokenPhrase | null {
  if (!isRecord(value)) return null
  const { id, text, spokenAt } = value
  if (!isNonEmptyString(id) || !isNonEmptyString(text) || !isNonEmptyString(spokenAt)) return null
  if (Number.isNaN(Date.parse(spokenAt))) return null
  return {
    id,
    text: text.trim(),
    cardIds: Array.isArray(value.cardIds) ? value.cardIds.filter(isNonEmptyString) : [],
    emoji: optionalString(value.emoji) ?? "💬",
    spokenAt,
  }
}

const validPhrases = (value: unknown): SpokenPhrase[] =>
  Array.isArray(value)
    ? value.map(validateSpokenPhrase).filter((phrase): phrase is SpokenPhrase => phrase !== null)
    : []

/** Same phrase regardless of case/spacing: also the favorite's storage id. */
export const phraseKey = (text: string): string =>
  text.trim().replace(/\s+/g, " ").toLocaleLowerCase("pt-BR")

export function validateFavoritePhrase(value: unknown): FavoritePhrase | null {
  const phrase = validateSpokenPhrase(value)
  if (!phrase || !isRecord(value)) return null
  const savedAt = isNonEmptyString(value.savedAt) && !Number.isNaN(Date.parse(value.savedAt)) ? value.savedAt : phrase.spokenAt
  return { ...phrase, id: phraseKey(phrase.text), savedAt }
}

/** LEGACY document (migration only). */
export function validatePhraseHistory(value: unknown): PhraseHistory | null {
  if (!isRecord(value)) return null
  return { entries: validPhrases(value.entries).slice(0, HISTORY_LIMIT) }
}

/** LEGACY document (migration only). */
export function validateFavoritePhrases(value: unknown): FavoritePhrases | null {
  if (!isRecord(value)) return null
  return { items: validPhrases(value.items) }
}
