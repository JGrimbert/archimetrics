// CLASSEMENT LEXICAL EXPLICABLE (AM-15) : chaque critère donne une raison `{ criterion, weight, value }` et le score
// est la somme des `weight × value`. Termes de la requête par champ (BM25), références explicites (D-xxx, lot, #n),
// bonus du lot visé et du projet de sa fiche (AM-19). Égalités départagées par l'identifiant du passage ; doublons (même `content_hash`) fusionnés.
// Résultats au contrat `archi.doc.search-result/1`. Pur : aucune lecture de fichier, aucun réseau, aucun LLM.

import { SEARCH_RESULT_SCHEMA } from '../contrats/index.mjs'
import { reference } from '../passages/index.mjs'
import { FIELDS, buildIndex, fieldTexts, fieldValue } from './index-lexical.mjs'
import { referencePattern, splitReferences, tokenize } from './termes.mjs'

/** Poids d'une référence explicite citée par la requête, et du lot visé (`--lot`). */
export const REFERENCE_WEIGHT = 4
export const LOT_WEIGHT = 2
/** Poids et valeur du bonus au projet de la fiche (AM-19) : un passage déjà retenu dont le `project_id` est celui du lot. */
export const PROJECT_WEIGHT = 2
export const PROJECT_VALUE = 1
/** Valeur d'une référence : 1 si elle désigne le document (titre, chemin, titres), 0,5 si le texte la cite. */
export const IDENTITY_VALUE = 1
export const CITED_VALUE = 0.5

const round = (x, digits = 4) => Math.round(x * 10 ** digits) / 10 ** digits

/** Identifiant stable d'un passage : artefact, puis première ligne (complétée de zéros) ou pointeur. */
export function passageKey(p) {
  const at = p.lines ? String(p.lines[0]).padStart(8, '0') : (p.pointer ?? '')
  return `${p.artifact_id}\0${at}`
}

/** Valeur d'une référence pour une entrée : identité + citation. */
export function referenceValue(entry, ref) {
  const re = referencePattern(ref)
  const t = fieldTexts(entry)
  const identity = re.test(t.titre) || re.test(t.chemin) || re.test(t.section) ? IDENTITY_VALUE : 0
  return identity + (re.test(t.corps) ? CITED_VALUE : 0)
}

function reasonsOf(index, doc, query) {
  const reasons = []
  for (const [field, weight] of Object.entries(FIELDS)) {
    const value = round(fieldValue(index, doc, field, query.terms))
    if (value > 0) reasons.push({ criterion: field, weight, value })
  }
  for (const ref of query.references) {
    const value = referenceValue(doc.entry, ref)
    if (value > 0) reasons.push({ criterion: `référence ${ref}`, weight: REFERENCE_WEIGHT, value })
  }
  if (query.lot && reasons.length > 0) {
    const value = referenceValue(doc.entry, query.lot)
    if (value > 0) reasons.push({ criterion: `lot visé ${query.lot}`, weight: LOT_WEIGHT, value })
  }
  if (query.project && reasons.length > 0 && doc.entry.artifact.project_id === query.project) {
    reasons.push({ criterion: `projet du lot ${query.project}`, weight: PROJECT_WEIGHT, value: PROJECT_VALUE })
  }
  return reasons
}

/** Score d'une liste de raisons : la somme des `weight × value`, arrondie au millionième. */
export const scoreOf = (reasons) => round(reasons.reduce((s, r) => s + r.weight * r.value, 0), 6)

const better = (a, b) => b.score - a.score || (a.key < b.key ? -1 : a.key > b.key ? 1 : 0)

/** Garde, pour chaque `content_hash`, le passage le mieux classé ; les autres sont listés dans `duplicates`. */
function mergeDuplicates(hits) {
  const groups = new Map()
  for (const h of [...hits].sort(better)) {
    const head = groups.get(h.entry.passage.content_hash)
    if (head) head.duplicates.push(h.entry.passage.artifact_id + (h.entry.passage.lines ? `:${h.entry.passage.lines.join('-')}` : h.entry.passage.pointer ?? ''))
    else groups.set(h.entry.passage.content_hash, { ...h, duplicates: [] })
  }
  return [...groups.values()]
}

/**
 * Classe des passages pour une requête.
 * @param {string} query texte de la requête
 * @param {{ artifact: object, passage: object, freshness: string }[]} entries passages (avec `text`) et leur artefact
 * @param {{ lot?: string|null, project?: string|null, max?: number }} [opts] `project` : projet de la fiche du lot (bonus)
 * @returns {object[]} résultats `archi.doc.search-result/1`, rang 1 en tête
 */
export function rank(query, entries, { lot = null, project = null, max = 10 } = {}) {
  const { references, rest } = splitReferences(query)
  const q = { terms: [...new Set(tokenize(rest))], references, lot, project }
  const index = buildIndex(entries)
  const hits = []
  for (const doc of index.docs) {
    const reasons = reasonsOf(index, doc, q)
    if (reasons.length) hits.push({ entry: doc.entry, reasons, score: scoreOf(reasons), key: passageKey(doc.entry.passage) })
  }
  return mergeDuplicates(hits).sort(better).slice(0, Math.max(0, max)).map((h, i) => ({
    schema: SEARCH_RESULT_SCHEMA,
    query,
    rank: i + 1,
    score: h.score,
    reasons: h.reasons,
    freshness: h.entry.freshness,
    passage: reference(h.entry.passage),
    ...(h.duplicates.length ? { duplicates: h.duplicates } : {}),
  }))
}
