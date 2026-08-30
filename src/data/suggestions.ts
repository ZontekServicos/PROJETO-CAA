import type { CAACard } from "../types"

/**
 * Deterministic "next concept" hints.
 *
 * These only HIGHLIGHT likely follow-ups — they never restrict what the user can
 * pick. Every category stays fully reachable at all times. The whole rule set
 * lives here on purpose so the screens stay free of scattered conditionals.
 *
 * Rules are keyed by the id of the LAST selected card and return an ordered list
 * of card ids to surface. Ids that don't resolve to a real card are ignored by
 * the caller, so the lists can stay readable.
 */
const AFTER_CARD: Record<string, string[]> = {
  // Person -> what about me
  eu: [
    "quero",
    "nao-quero",
    "gosto",
    "nao-gosto",
    "feliz",
    "triste",
    "irritado",
    "comer",
    "beber",
    "ir",
    "sair",
    "dor",
  ],

  // Desire -> common targets
  quero: [
    "agua",
    "comida",
    "brinquedo",
    "mamãe",
    "banheiro",
    "brincar-acao",
    "sair",
  ],
  "nao-quero": [
    "agua",
    "comida",
    "brinquedo",
    "banheiro",
    "comer",
    "sair",
    "brincar-acao",
  ],

  // Preference -> things you can like / dislike
  gosto: [
    "brinq-bola",
    "brinq-musica",
    "brincar-acao",
    "agua",
    "comida",
    "mamãe",
  ],
  "nao-gosto": [
    "barulho",
    "comida",
    "escovar-dentes",
    "brinq-massinha",
    "sair",
    "dormir",
  ],

  // Movement -> places
  ir: [
    "casa-lugar",
    "escola-lugar",
    "banheiro-lugar",
    "terapia-lugar",
    "parque-lugar",
    "quarto-lugar",
  ],
  sair: ["casa-lugar", "parque-lugar", "escola-lugar", "quarto-lugar"],

  // Eating / drinking -> food and drinks
  comer: ["arroz", "feijao", "frango", "fruta", "banana", "pao"],
  beber: ["agua", "suco", "leite", "cafe"],

  // Pain -> body parts
  dor: [
    "parte-cabeca",
    "parte-garganta",
    "parte-barriga",
    "parte-braco",
    "parte-mao",
    "parte-perna",
    "parte-pe",
  ],
}

/** Concepts to offer when the communication is still empty. */
const STARTERS = ["eu", "quero", "agua", "comida", "banheiro", "mais"]

/**
 * Returns the ordered list of suggested card ids for the current selection.
 * Already-selected cards are filtered out. An empty result simply means
 * "no hint" — never "no options".
 */
export function getSuggestedIds(selected: readonly CAACard[]): string[] {
  const chosen = new Set(selected.map((card) => card.id))

  if (selected.length === 0) {
    return STARTERS.filter((id) => !chosen.has(id))
  }

  const last = selected[selected.length - 1]
  const ids = AFTER_CARD[last.id] ?? []
  return ids.filter((id) => !chosen.has(id))
}
