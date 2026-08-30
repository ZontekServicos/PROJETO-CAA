import type { CAACard } from "../types"

/**
 * Builds the spoken communication from the chosen cards.
 *
 * This phase is deliberately NOT grammatical: the speech must represent exactly
 * the concepts the user picked. No verbs, articles or prepositions are added or
 * transformed. "Eu" + "Quero" + "Água" is spoken as "Eu quero água" and
 * "Eu" + "Ir" + "Escola" as "Eu ir escola".
 */
export function buildPhrase(cards: readonly CAACard[]): string {
  if (cards.length === 0) return ""

  const words = cards.map((card, index) => {
    // Keep the first concept capitalized; letters and numbers stay verbatim.
    if (index === 0 || card.category === "alfabeto" || card.category === "numeros") {
      return card.word
    }
    return card.word.toLocaleLowerCase("pt-BR")
  })

  return words.join(" ").replace(/\s+/g, " ").trim()
}
