import type { CustomCard, HomeLayout, Preferences } from "../types/storage"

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
} as const

export const DEFAULT_PREFERENCES: Readonly<Preferences> = {
  speakOnTap: true,
  voiceRate: 0.9,
  voicePitch: 1,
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
