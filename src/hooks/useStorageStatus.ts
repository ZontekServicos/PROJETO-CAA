import { useSyncExternalStore } from "react"
import { getStorageStatus, subscribeStorageStatus, type PersistenceStatus } from "../repositories"

/** Whether the caregiver's changes are really on disk (see storageDriver). */
export function useStorageStatus(): PersistenceStatus {
  return useSyncExternalStore(subscribeStorageStatus, getStorageStatus, getStorageStatus)
}
