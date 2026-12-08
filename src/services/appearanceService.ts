import { getPreferences, setPreference, subscribePreferences } from "./preferences"
import type { CardSize } from "../types/storage"

/**
 * Binds the persisted appearance preferences to the document root:
 *
 *   <html class="dark hc" data-card-size="large">
 *
 * Everything visual reacts through CSS (see index.css): theme tokens for dark
 * mode / high contrast and size tokens for the cards. No React state and no
 * re-render of the card grids: the browser only restyles.
 *
 * Runs before the first render (main.tsx), so there is no flash of the wrong
 * theme on load.
 */
let unsubscribe: (() => void) | null = null

function applyToDocument(): void {
  if (typeof document === "undefined") return
  const { darkMode, highContrast, cardSize } = getPreferences()
  const root = document.documentElement
  root.classList.toggle("dark", darkMode)
  root.classList.toggle("hc", highContrast)
  root.dataset.cardSize = cardSize
  root.style.colorScheme = darkMode ? "dark" : "light"
}

/** Idempotent. Call once at startup (see main.tsx). */
export function initAppearance(): () => void {
  if (!unsubscribe) {
    applyToDocument()
    unsubscribe = subscribePreferences(applyToDocument)
  }
  return () => {
    unsubscribe?.()
    unsubscribe = null
  }
}

export const setCardSize = (size: CardSize): void => setPreference("cardSize", size)
export const setDarkMode = (enabled: boolean): void => setPreference("darkMode", enabled)
export const setHighContrast = (enabled: boolean): void => setPreference("highContrast", enabled)
