import type {
  QuickAnswer,
  SampleFavoritePhrase,
  SampleHistoryEntry,
} from "../../types/vocabulary"

import quickAnswersFile from "./quick-answers.json"
import sampleHistoryFile from "./sample-history.json"
import sampleFavoritesFile from "./sample-favorites.json"

/** Ready-made phrases of the "Rápido" panel. */
export const quickAnswers = quickAnswersFile satisfies QuickAnswer[] as readonly QuickAnswer[]

/** Demo data until History/Favorites are persisted. */
export const sampleHistory = sampleHistoryFile satisfies SampleHistoryEntry[] as SampleHistoryEntry[]
export const sampleFavorites = sampleFavoritesFile satisfies SampleFavoritePhrase[] as SampleFavoritePhrase[]
