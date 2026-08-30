import { useSyncExternalStore } from "react"
import {
  getPreferences,
  subscribePreferences,
  type Preferences,
} from "../services/preferences"

/** Subscribe a component to the persisted preferences. */
export function usePreferences(): Preferences {
  return useSyncExternalStore(
    subscribePreferences,
    getPreferences,
    getPreferences,
  )
}
