import { VOICE_LIMITS } from "../repositories/schemas"
import { getPreferences, setPreference, subscribePreferences } from "./preferences"
import { setPitch, setRate, setVolume } from "./speechService"

/**
 * Binds the persisted voice preferences (rate/pitch/volume) to the speech engine.
 *
 * Flow: Profile slider -> setVoiceRate() -> preferences (validated, persisted)
 * -> change notification -> speechService.setRate(). The notification is
 * synchronous, so the very next utterance already uses the new value.
 */
export const voiceLimits = VOICE_LIMITS

let unsubscribe: (() => void) | null = null

function applyToSpeechEngine(): void {
  const { voiceRate, voicePitch, voiceVolume } = getPreferences()
  setRate(voiceRate)
  setPitch(voicePitch)
  setVolume(voiceVolume)
}

/** Idempotent. Call once at startup (see main.tsx). */
export function initSpeechConfiguration(): () => void {
  if (!unsubscribe) {
    applyToSpeechEngine()
    unsubscribe = subscribePreferences(applyToSpeechEngine)
  }
  return () => {
    unsubscribe?.()
    unsubscribe = null
  }
}

export function getVoiceSettings(): { rate: number; pitch: number } {
  const { voiceRate, voicePitch } = getPreferences()
  return { rate: voiceRate, pitch: voicePitch }
}

/** Persists and applies the speech rate (clamped to `voiceLimits.rate`). */
export function setVoiceRate(rate: number): void {
  if (Number.isFinite(rate)) setPreference("voiceRate", rate)
}

/** Persists and applies the speech volume, 0–1 (clamped to `voiceLimits.volume`). */
export function setVoiceVolume(volume: number): void {
  if (Number.isFinite(volume)) setPreference("voiceVolume", volume)
}

/** Persists and applies the speech pitch (clamped to `voiceLimits.pitch`). */
export function setVoicePitch(pitch: number): void {
  if (Number.isFinite(pitch)) setPreference("voicePitch", pitch)
}
