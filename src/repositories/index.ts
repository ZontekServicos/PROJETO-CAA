import type { CustomCard, FavoritePhrases, HomeLayout, PhraseHistory, Preferences } from "../types/storage"
import { StorageRepository } from "./StorageRepository"
import {
  validateCustomCard,
  validateFavoritePhrases,
  validateHomeLayout,
  validatePhraseHistory,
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

/** `caa.phrases.history:recent` */
export const phraseHistoryRepository = new StorageRepository<PhraseHistory>({
  namespace: "caa.phrases.history",
  validate: validatePhraseHistory,
})

/** `caa.phrases.favorite:default` */
export const favoritePhrasesRepository = new StorageRepository<FavoritePhrases>({
  namespace: "caa.phrases.favorite",
  validate: validateFavoritePhrases,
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
