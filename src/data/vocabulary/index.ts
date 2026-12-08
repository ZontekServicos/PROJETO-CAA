/**
 * Vocabulary index: loads the static JSON files once, at startup, and exposes
 * them in the shapes the VocabularyManager consumes.
 *
 * Data model (normalized):
 * - Every card id is DEFINED exactly once (word, emoji, colors), in the file
 *   of the category it belongs to. One id = one concept = one look.
 * - A card that also appears elsewhere (e.g. "Água" in Principais) is listed
 *   there as `{ "ref": "agua", "subcategory": "respostas" }`: same card, same
 *   id, another place. Favorites and the home order are stored by id, so they
 *   always refer to that single card.
 *
 * Why static imports (not import.meta.glob or lazy import()):
 * - each file is type-checked by `tsc` through `satisfies` below;
 * - the order of CATEGORY_FILES is the order of the category tabs;
 * - the VocabularyManager API stays synchronous (no loading state).
 *
 * To add a category: create `<id>.json` following VocabularyCategoryFile and
 * add it to CATEGORY_FILES. `validateVocabulary()` reports mistakes at startup.
 */
import { CUSTOM_ID_PREFIX } from "../../repositories/schemas"
import type { CAACard, Category } from "../../types"
import type {
  CardEntity,
  CategoryCardEntry,
  CoreVocabularyFile,
  VocabularyCategoryFile,
} from "../../types/vocabulary"

import aliasesFile from "./_aliases.json"
import core from "./_core.json"
import principais from "./principais.json"
import pessoas from "./pessoas.json"
import acoes from "./acoes.json"
import comida from "./comida.json"
import bebidas from "./bebidas.json"
import banheiro from "./banheiro.json"
import lugares from "./lugares.json"
import emocoes from "./emocoes.json"
import saude from "./saude.json"
import escola from "./escola.json"
import terapia from "./terapia.json"
import brinquedos from "./brinquedos.json"
import alfabeto from "./alfabeto.json"
import cores from "./cores.json"
import numeros from "./numeros.json"

/** Category files in tab order. `satisfies` makes tsc check every file. */
export const CATEGORY_FILES = [
  principais,
  pessoas,
  acoes,
  comida,
  bebidas,
  banheiro,
  lugares,
  emocoes,
  saude,
  escola,
  terapia,
  brinquedos,
  alfabeto,
  cores,
  numeros,
] satisfies VocabularyCategoryFile[] as readonly VocabularyCategoryFile[]

export const CORE_FILE = core satisfies CoreVocabularyFile as CoreVocabularyFile

/**
 * Old id → current id, for concepts that were unified (one concept, one id,
 * one look). Saved favorites/order are migrated with it (see LayoutService),
 * and the validator forbids old ids from coming back.
 */
export const ID_ALIASES: Readonly<Record<string, string>> =
  (aliasesFile satisfies { aliases: Record<string, string> }).aliases

/**
 * Home "Acesso rápido" on a fresh device: the most urgent needs, reachable in
 * one tap. The caregiver changes it in Área do Cuidador → Acesso rápido.
 */
export const DEFAULT_QUICK_ACCESS_IDS: readonly string[] = ["agua", "banheiro", "dor", "fome", "sim", "nao"]

/** Current id for any id, old or new. */
export const resolveCardId = (id: string): string =>
  id.startsWith(CUSTOM_ID_PREFIX) ? id : (ID_ALIASES[id] ?? id)

const isReference = (entry: object): entry is { ref: string } => "ref" in entry

const ENTITY_KEYS = ["id", "word", "emoji", "bgColor", "textColor", "borderColor", "isCore"] as const

function toEntity(source: CardEntity): CardEntity {
  const entity: Record<string, unknown> = {}
  for (const key of ENTITY_KEYS) if (source[key] !== undefined) entity[key] = source[key]
  return entity as unknown as CardEntity
}

// ---- Runtime validation ------------------------------------------------------

const DEFINITION_KEYS = new Set<string>([...ENTITY_KEYS, "subcategory"])
const CORE_DEFINITION_KEYS = new Set<string>([...ENTITY_KEYS, "category", "subcategory"])
const HEX_COLOR = /^#[0-9A-Fa-f]{6}$/

/**
 * Checks what the types cannot: unknown keys (typos), an id defined twice,
 * references to ids that are not defined, a card placed twice in the same
 * category, unknown subcategories, malformed colors. Empty result = valid.
 */
export function validateVocabulary(
  files: readonly VocabularyCategoryFile[] = CATEGORY_FILES,
  coreFile: CoreVocabularyFile = CORE_FILE,
  aliases: Readonly<Record<string, string>> = ID_ALIASES,
  quickAccessIds: readonly string[] = DEFAULT_QUICK_ACCESS_IDS,
): string[] {
  const problems: string[] = []
  const definedIn = new Map<string, string>()
  const categoryIds = new Set<string>()

  const checkEntity = (card: CardEntity, where: string, allowed: ReadonlySet<string>) => {
    for (const key of Object.keys(card)) {
      if (!allowed.has(key)) problems.push(`${where}: campo desconhecido "${key}"`)
    }
    for (const key of ["id", "emoji", "word"] as const) {
      if (typeof card[key] !== "string" || !card[key].trim()) problems.push(`${where}: "${key}" vazio`)
    }
    for (const key of ["bgColor", "textColor", "borderColor"] as const) {
      if (!HEX_COLOR.test(card[key])) problems.push(`${where}: cor inválida em "${key}" (${card[key]})`)
    }
    const previous = definedIn.get(card.id)
    if (previous) problems.push(`${where}: id "${card.id}" já definido em ${previous}; use {"ref": "${card.id}"}`)
    else definedIn.set(card.id, where.split(" ")[0])
  }

  // Pass 1: definitions.
  for (const file of files) {
    if (categoryIds.has(file.id)) problems.push(`categoria duplicada: ${file.id}`)
    categoryIds.add(file.id)
    file.cards.forEach((entry, index) => {
      if (!isReference(entry)) checkEntity(entry, `${file.id}.json cards[${index}] (${entry.id})`, DEFINITION_KEYS)
    })
  }
  coreFile.cards.forEach((entry, index) => {
    if (isReference(entry)) return
    const where = `_core.json cards[${index}] (${entry.id})`
    checkEntity(entry, where, CORE_DEFINITION_KEYS)
    if (!categoryIds.has(entry.category)) problems.push(`${where}: categoria "${entry.category}" não existe`)
  })

  // Pass 2: placements and references.
  for (const file of files) {
    const subcategoryIds = new Set(file.subcategories.map((subcategory) => subcategory.id))
    if (subcategoryIds.size !== file.subcategories.length) problems.push(`${file.id}.json: subcategoria repetida`)

    const placed = new Set<string>()
    file.cards.forEach((entry, index) => {
      const id = isReference(entry) ? entry.ref : entry.id
      const where = `${file.id}.json cards[${index}] (${id})`
      if (isReference(entry)) {
        for (const key of Object.keys(entry)) {
          if (key !== "ref" && key !== "subcategory") problems.push(`${where}: campo desconhecido "${key}" em referência`)
        }
        if (!definedIn.has(entry.ref)) problems.push(`${where}: referência a id inexistente "${entry.ref}"`)
      }
      if (placed.has(id)) problems.push(`${where}: cartão repetido na categoria`)
      placed.add(id)
      if (!subcategoryIds.has(entry.subcategory)) problems.push(`${where}: subcategoria "${entry.subcategory}" não listada`)
    })
  }
  coreFile.cards.forEach((entry, index) => {
    if (isReference(entry) && !definedIn.has(entry.ref)) {
      problems.push(`_core.json cards[${index}]: referência a id inexistente "${entry.ref}"`)
    }
  })

  // Custom-card namespace is reserved: no static id or alias may use it.
  for (const [id, where] of definedIn) {
    if (id.startsWith(CUSTOM_ID_PREFIX)) problems.push(`${where}: id "${id}" usa o prefixo reservado "${CUSTOM_ID_PREFIX}"`)
  }
  for (const [oldId, currentId] of Object.entries(aliases)) {
    if (oldId.startsWith(CUSTOM_ID_PREFIX) || currentId.startsWith(CUSTOM_ID_PREFIX)) {
      problems.push(`_aliases.json: "${oldId}" → "${currentId}" usa o prefixo reservado "${CUSTOM_ID_PREFIX}"`)
    }
  }

  for (const id of quickAccessIds) {
    if (!definedIn.has(id)) problems.push(`DEFAULT_QUICK_ACCESS_IDS: id inexistente "${id}"`)
  }

  // Unified ids: an old id must never be defined or referenced again.
  for (const [oldId, currentId] of Object.entries(aliases)) {
    if (definedIn.has(oldId)) {
      problems.push(`_aliases.json: "${oldId}" foi unificado em "${currentId}" mas voltou a ser definido em ${definedIn.get(oldId)}`)
    }
    if (!definedIn.has(currentId)) problems.push(`_aliases.json: destino "${currentId}" de "${oldId}" não existe`)
  }

  return problems
}

const problems = validateVocabulary()
if (problems.length > 0) {
  const message = `Vocabulário inválido (${problems.length}):\n- ${problems.join("\n- ")}`
  // Fail loudly while developing; in production keep the app usable.
  if (import.meta.env?.DEV) throw new Error(message)
  console.error(message)
}

// ---- Resolution ----------------------------------------------------------------

/** Each card in its home category/subcategory (where it is defined). */
const canonical = new Map<string, CAACard>()
for (const file of CATEGORY_FILES) {
  for (const entry of file.cards) {
    if (!isReference(entry) && !canonical.has(entry.id)) {
      canonical.set(entry.id, { ...toEntity(entry), category: file.id, subcategory: entry.subcategory })
    }
  }
}
for (const entry of CORE_FILE.cards) {
  if (!isReference(entry) && !canonical.has(entry.id)) {
    canonical.set(entry.id, { ...toEntity(entry), category: entry.category, subcategory: entry.subcategory })
  }
}

/** The card as shown in `categoryId`: same id and look, local placement. */
function place(entry: CategoryCardEntry, categoryId: string): CAACard | null {
  const id = isReference(entry) ? entry.ref : entry.id
  const card = canonical.get(id)
  if (!card) return null
  return { ...card, category: categoryId, subcategory: entry.subcategory }
}

/** Core vocabulary ("Eu", "Quero", ...) plus shortcuts used by suggestions. */
export const coreCards: readonly CAACard[] = CORE_FILE.cards
  .map((entry) => canonical.get(isReference(entry) ? entry.ref : entry.id))
  .filter((card): card is CAACard => Boolean(card))

/** Cards of each category, in display order. */
export const categoryCards: Readonly<Record<string, readonly CAACard[]>> = Object.fromEntries(
  CATEGORY_FILES.map((file) => [
    file.id,
    file.cards.map((entry) => place(entry, file.id)).filter((card): card is CAACard => Boolean(card)),
  ]),
)

/** Every card exactly once, in its home placement (core first, then tab order). */
export const allCards: readonly CAACard[] = Array.from(
  new Map(
    [...coreCards, ...Object.values(categoryCards).flat()].map((card) => [card.id, canonical.get(card.id) ?? card]),
  ).values(),
)

/** Categories with their subcategories and items resolved. */
export const categories: readonly Category[] = CATEGORY_FILES.map((file) => {
  const { cards: _entries, subcategories, ...meta } = file
  const cards = categoryCards[file.id]
  return {
    ...meta,
    cardCount: cards.length,
    subcategories: subcategories.map((subcategory) => ({
      ...subcategory,
      items: cards.filter((card) => card.subcategory === subcategory.id),
    })),
  }
})
