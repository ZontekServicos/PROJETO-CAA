import type { CustomCard, FavoritePhrase, HomeLayout, Preferences, SpokenPhrase } from "../types/storage"
import { StorageRepository } from "./StorageRepository"
import {
  phraseKey,
  validateCustomCard,
  validateFavoritePhrase,
  validateFavoritePhrases,
  validateHomeLayout,
  validatePhraseHistory,
  validateSpokenPhrase,
  validatePreferences,
} from "./schemas"
import { browserStorageDriver, type PersistenceStatus } from "./storageDriver"

export { StorageRepository } from "./StorageRepository"
export type { PersistenceMode, PersistenceStatus } from "./storageDriver"

/** Whether saved changes really reach the disk (see storageDriver). */
export const getStorageStatus = (): PersistenceStatus => browserStorageDriver.getStatus()
export const subscribeStorageStatus = (listener: () => void): (() => void) =>
  browserStorageDriver.subscribeStatus(listener)

/** `caa.preferences:default` */
export const preferencesRepository = new StorageRepository<Preferences>({
  namespace: "caa.preferences",
  validate: validatePreferences,
})

/** `caa.layout:home` */
export const layoutRepository = new StorageRepository<HomeLayout>({
  namespace: "caa.layout",
  validate: validateHomeLayout,
})

/** `caa.cards.custom:<card id>` */
export const customCardRepository = new StorageRepository<CustomCard>({
  namespace: "caa.cards.custom",
  validate: validateCustomCard,
})

/**
 * `caa.history:<phrase id>`: one entry per spoken phrase. Writing a phrase
 * never rewrites the others, so two tabs recording at the same time cannot
 * erase each other's phrases.
 */
export const phraseHistoryRepository = new StorageRepository<SpokenPhrase>({
  namespace: "caa.history",
  validate: validateSpokenPhrase,
})

/** `caa.favorites.phrases:<normalized text>`: one entry per favorite phrase. */
export const favoritePhrasesRepository = new StorageRepository<FavoritePhrase>({
  namespace: "caa.favorites.phrases",
  validate: validateFavoritePhrase,
})

/**
 * One-time migration of keys written before the repository layer existed.
 * `caa.preferences.v1` held `{ speakOnTap }` as a single flat object.
 */
function migrateLegacyKeys(): void {
  const legacyKey = "caa.preferences.v1"
  const raw = browserStorageDriver.getItem(legacyKey)
  if (raw === null) return

  try {
    const legacy = validatePreferences(JSON.parse(raw))
    if (legacy && !preferencesRepository.has("default")) {
      preferencesRepository.set("default", legacy)
    }
  } catch {
    // Corrupted legacy value: drop it, defaults apply.
  }
  browserStorageDriver.removeItem(legacyKey)
}

migrateLegacyKeys()

/**
 * One-time migration of the single-document phrase storage (history
 * `caa.phrases.history:recent`, favorites `caa.phrases.favorite:default`)
 * to one entry per phrase. The old document is deleted only once every
 * entry really reached the disk: with a full storage it stays, and the
 * migration simply runs again on the next start.
 */
function migrateLegacyPhraseDocuments(): void {
  const migrate = <T>(legacyKey: string, parse: (value: unknown) => T[] | null, write: (item: T) => void) => {
    const raw = browserStorageDriver.getItem(legacyKey)
    if (raw === null) return
    let items: T[] | null = null
    try {
      items = parse(JSON.parse(raw))
    } catch {
      items = []
    }
    for (const item of items ?? []) write(item)
    if (browserStorageDriver.getStatus().mode === "persistent") browserStorageDriver.removeItem(legacyKey)
  }

  migrate(
    "caa.phrases.history:recent",
    (value) => validatePhraseHistory(value)?.entries ?? null,
    (entry) => {
      if (!phraseHistoryRepository.has(entry.id)) phraseHistoryRepository.set(entry.id, entry)
    },
  )
  migrate(
    "caa.phrases.favorite:default",
    (value) => validateFavoritePhrases(value)?.items ?? null,
    (item) => {
      const id = phraseKey(item.text)
      if (!favoritePhrasesRepository.has(id)) {
        favoritePhrasesRepository.set(id, { ...item, id, savedAt: item.spokenAt })
      }
    },
  )
}

migrateLegacyPhraseDocuments()

// Dev only: on hot reload this module is re-created; release the old
// instances' window listeners instead of accumulating them.
if (import.meta.hot) {
  import.meta.hot.dispose(() => {
    preferencesRepository.dispose()
    layoutRepository.dispose()
    customCardRepository.dispose()
    phraseHistoryRepository.dispose()
    favoritePhrasesRepository.dispose()
  })
}
