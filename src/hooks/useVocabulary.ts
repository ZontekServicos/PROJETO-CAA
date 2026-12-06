import { useCallback, useSyncExternalStore } from "react"
import type { CAACard } from "../types"
import { layoutService } from "../services/layoutService"
import { vocabularyManager, type VocabularySnapshot } from "../services/vocabularyManager"

/** Merged vocabulary (seed + custom cards); re-renders when it changes. */
export function useVocabulary(): VocabularySnapshot {
  return useSyncExternalStore(
    vocabularyManager.subscribe,
    vocabularyManager.getSnapshot,
    vocabularyManager.getSnapshot,
  )
}

/**
 * Cards of a category ready for display (saved home order + favorite flags).
 * `null` returns an empty list.
 */
export function useCategoryCards(categoryId: string | null): readonly CAACard[] {
  const getSnapshot = useCallback(
    () => layoutService.getCategoryCards(categoryId),
    [categoryId],
  )
  return useSyncExternalStore(layoutService.subscribe, getSnapshot, getSnapshot)
}

/** Visual anchors (favorites), in the order they were marked. */
export function useFavoriteCards(): readonly CAACard[] {
  return useSyncExternalStore(
    layoutService.subscribe,
    layoutService.getFavoriteCards,
    layoutService.getFavoriteCards,
  )
}

/** Home grid in its saved order. */
export function useHomeLayout(): readonly CAACard[] {
  return useSyncExternalStore(
    layoutService.subscribe,
    layoutService.getHomeLayout,
    layoutService.getHomeLayout,
  )
}
