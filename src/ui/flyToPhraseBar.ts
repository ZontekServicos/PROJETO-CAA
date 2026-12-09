import type { CAACard } from "../types"

/**
 * Cause → effect: a copy of the tapped card's pictogram flies from the grid
 * into the phrase bar, so the child SEES where the choice went.
 *
 * Uses the Web Animations API (no dependency). The phrase bar marks its chips
 * row with `data-phrase-target`. Skipped when the OS asks for reduced motion.
 */
export const FLIGHT_MS = 420

const prefersReducedMotion = () =>
  typeof window !== "undefined" &&
  window.matchMedia?.("(prefers-reduced-motion: reduce)").matches

export function flyToPhraseBar(source: Element | null | undefined, card: CAACard): void {
  if (!source || prefersReducedMotion()) return
  const row = document.querySelector<HTMLElement>("[data-phrase-target]")
  if (!row || typeof document.body.animate !== "function") return

  const from = (source.querySelector("[data-card-pictogram]") ?? source).getBoundingClientRect()
  const rowRect = row.getBoundingClientRect()

  // Land right after the last chip (where the new chip will appear).
  const chips = row.querySelectorAll<HTMLElement>("[data-phrase-chip]")
  const lastChip = chips.length ? chips[chips.length - 1].getBoundingClientRect() : null
  const landX = Math.min(lastChip ? lastChip.right + 8 : rowRect.left + 4, rowRect.right - 36)
  const landY = rowRect.top + rowRect.height / 2 - 18
  const landSize = 36

  const flyer = document.createElement("div")
  flyer.setAttribute("aria-hidden", "true")
  flyer.className = "card-flyer"
  Object.assign(flyer.style, {
    left: `${from.left}px`,
    top: `${from.top}px`,
    width: `${from.width}px`,
    height: `${from.height}px`,
    background: card.bgColor,
    fontSize: `${Math.round(from.height * 0.55)}px`,
  })
  if (card.image) {
    const img = document.createElement("img")
    img.src = card.image
    img.alt = ""
    flyer.appendChild(img)
  } else {
    flyer.textContent = card.emoji
  }
  document.body.appendChild(flyer)

  const dx = landX - from.left
  const dy = landY - from.top
  const scale = landSize / Math.max(from.width, 1)
  // A small upward arc reads as "thrown" rather than "slid".
  const arc = Math.min(-40, dy * 0.35)

  // The flyer must never outlive its flight: removed when the animation ends
  // or is cancelled, if animate() throws (bad keyframe value, engine
  // quirk), and by a fallback timer in case no event ever arrives.
  const cleanup = () => {
    window.clearTimeout(fallback)
    flyer.remove()
  }
  const fallback = window.setTimeout(cleanup, FLIGHT_MS + 250)

  try {
    const animation = flyer.animate(
      [
        { transform: "translate(0, 0) scale(1)", opacity: 1 },
        { transform: `translate(${dx * 0.5}px, ${dy * 0.5 + arc}px) scale(${(1 + scale) / 2 + 0.1})`, opacity: 1, offset: 0.5 },
        { transform: `translate(${dx}px, ${dy}px) scale(${scale})`, opacity: 0.2 },
      ],
      { duration: FLIGHT_MS, easing: "cubic-bezier(0.3, 0, 0.2, 1)" },
    )
    animation.onfinish = cleanup
    animation.oncancel = cleanup
  } catch {
    // Decorative only: the card was already added to the phrase.
    cleanup()
  }
}
