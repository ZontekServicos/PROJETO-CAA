import { useSyncExternalStore } from "react"
import { phraseService, type PhrasesSnapshot } from "../services/phraseService"

/** Spoken-phrase history and favorite phrases saved on this device. */
export function usePhrases(): PhrasesSnapshot {
  return useSyncExternalStore(phraseService.subscribe, phraseService.getSnapshot, phraseService.getSnapshot)
}
