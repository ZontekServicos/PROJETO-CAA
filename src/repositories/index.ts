import type { CustomCard, HomeLayout, Preferences } from "../types/storage"
import { StorageRepository } from "./StorageRepository"
import {
  validateCustomCard,
  validateHomeLayout,
  validatePreferences,
} from "./schemas"
import { browserStorageDriver } from "./storageDriver"

export { StorageRepository } from "./StorageRepository"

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
