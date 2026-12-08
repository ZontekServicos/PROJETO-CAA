import type { CAACard } from "../types"
import { buildPhrase } from "../utils/phrase"

/**
 * Centralized Text-to-Speech.
 *
 * Every component talks to the app through this module instead of touching
 * `window.speechSynthesis` directly. Two guarantees matter for the CAA flow:
 *
 * 1. Audios never overlap. Starting a new utterance always cancels the current
 *    one first (`stop()` then `speak()`).
 * 2. Callers can observe `onStart`, `onEnd` and `onError`. `onEnd` fires only on
 *    a natural completion and is what the FALAR button uses to clear the bar.
 *    A manual `stop()` (e.g. the user tapping another card) fires nothing.
 */

export interface SpeakCallbacks {
  onStart?: () => void
  onEnd?: () => void
  onError?: () => void
}

type SpeakArg = SpeakCallbacks | (() => void)

// Defaults only; the persisted values are applied by speechConfigurationService.
let rate = 0.9
let pitch = 1
let volume = 1
let selectedVoice: SpeechSynthesisVoice | null = null
let activeUtterance: SpeechSynthesisUtterance | null = null
let speaking = false

function getSpeechSynthesis(): SpeechSynthesis | null {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) {
    return null
  }

  return window.speechSynthesis
}

function normalizeCallbacks(arg?: SpeakArg): SpeakCallbacks {
  if (!arg) return {}
  if (typeof arg === "function") return { onEnd: arg }
  return arg
}

export function isSpeaking(): boolean {
  return speaking
}

/** Interrupt whatever is playing. Does not invoke any pending callback. */
export function stop(): void {
  activeUtterance = null
  speaking = false
  getSpeechSynthesis()?.cancel()
}

export function setRate(nextRate: number): void {
  if (!Number.isFinite(nextRate)) return
  rate = Math.min(2, Math.max(0.1, nextRate))
}

export function setPitch(nextPitch: number): void {
  if (!Number.isFinite(nextPitch)) return
  pitch = Math.min(2, Math.max(0, nextPitch))
}

/** 0 (mute) to 1 (full); applied to every new utterance. */
export function setVolume(nextVolume: number): void {
  if (!Number.isFinite(nextVolume)) return
  volume = Math.min(1, Math.max(0, nextVolume))
}

export function setVoice(voice: SpeechSynthesisVoice | null): void {
  selectedVoice = voice
}

export function speak(text: string, arg?: SpeakArg): boolean {
  const callbacks = normalizeCallbacks(arg)
  const normalizedText = text.trim()
  const synthesis = getSpeechSynthesis()

  if (!normalizedText || !synthesis) {
    callbacks.onError?.()
    return false
  }

  // Never overlap: drop the current utterance before queuing the next word.
  activeUtterance = null
  speaking = false
  synthesis.cancel()

  const utterance = new SpeechSynthesisUtterance(normalizedText)
  utterance.lang = "pt-BR"
  utterance.rate = rate
  utterance.pitch = pitch
  utterance.volume = volume
  if (selectedVoice) utterance.voice = selectedVoice

  utterance.onstart = () => {
    if (activeUtterance !== utterance) return
    speaking = true
    callbacks.onStart?.()
  }

  utterance.onend = () => {
    if (activeUtterance !== utterance) return
    activeUtterance = null
    speaking = false
    callbacks.onEnd?.()
  }

  utterance.onerror = () => {
    if (activeUtterance !== utterance) return
    activeUtterance = null
    speaking = false
    callbacks.onError?.()
  }

  activeUtterance = utterance
  synthesis.speak(utterance)
  return true
}

/** Speak a single card/word. Interrupts any current speech. */
export function speakItem(item: { word: string }, arg?: SpeakArg): boolean {
  return speak(item.word, arg)
}

/** Speak the whole communication built from the selected cards. */
export function speakPhrase(items: readonly CAACard[], arg?: SpeakArg): boolean {
  return speak(buildPhrase(items), arg)
}
