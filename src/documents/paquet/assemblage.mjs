// ASSEMBLAGE D'UN PAQUET DE CONTEXTE (AM-16) : mission, requête, sélection explicite et budget → manifeste
// `archi.doc.context-pack/1`. Les passages explicites d'abord, tous gardés même au-delà du budget (chaque dépassement
// produit un `overrun`) ; puis les résultats de la recherche d'AM-15 par rang tant que le budget tient. Exclusions
// motivées : `doublon` (même `content_hash` qu'un passage gardé), `périmé` (source non confirmée), `score` (rang au-delà
// de `max`), `budget`. Jetons estimés `caractères/4`, `measured` à null. Pur : ni horloge, ni disque, ni réseau.

import { CONTEXT_PACK_SCHEMA } from '../contrats/index.mjs'
import { TOKEN_METHOD } from '../inventaire/commun.mjs'
import { reference } from '../passages/index.mjs'
import { rank } from '../recherche/classement.mjs'
import { duplicateKey, locate, selectExplicit } from './selection.mjs'

export const DEFAULT_BUDGET = 8000
export const DEFAULT_MAX = 20

const estimated = (value) => ({ value, measure: 'estimé', method: TOKEN_METHOD })

/** État de l'assemblage : listes du manifeste, textes des inclus, jetons comptés, empreintes gardées. */
function newState(limit) {
  return { limit, used: 0, included: [], texts: [], excluded: [], overruns: [], hashes: new Set(), full: false }
}

function include(state, entry, reason, explicit) {
  state.included.push({ passage: reference(entry.passage), reason, explicit, freshness: entry.freshness })
  state.texts.push(entry.passage.text ?? '')
  state.hashes.add(entry.passage.content_hash)
  state.used += entry.passage.tokens.value
}

const exclude = (state, passage, reason) => state.excluded.push({ passage: reference(passage), reason })

/** Passages explicites : gardés quoi qu'il en coûte ; un doublon exact d'un passage déjà gardé est signalé. */
function addExplicit(state, selected) {
  for (const { entry, id } of selected) {
    if (state.hashes.has(entry.passage.content_hash)) {
      exclude(state, entry.passage, 'doublon')
      continue
    }
    const before = state.used
    include(state, entry, `sélection explicite (${id})`, true)
    const excess = state.used - Math.max(before, state.limit)
    if (excess > 0) {
      state.overruns.push({ reason: `sélection explicite ${locate(entry.passage)} au-delà du budget de ${state.limit} jetons`, excess: estimated(excess) })
    }
  }
}

/** Motif d'exclusion d'un résultat de recherche, ou null s'il entre dans le paquet. */
function verdict(state, result, entry, max) {
  if (state.hashes.has(entry.passage.content_hash)) return 'doublon'
  if (result.freshness !== 'confirmé') return 'périmé'
  if (result.rank > max) return 'score'
  if (state.full || state.used + entry.passage.tokens.value > state.limit) {
    state.full = true
    return 'budget'
  }
  return null
}

/** Résultats de recherche par rang ; les doublons fusionnés par la recherche sont exclus pour `doublon`. */
function addResults(state, results, byKey, max) {
  for (const r of results) {
    const entry = byKey.get(duplicateKey(r.passage))
    const why = verdict(state, r, entry, max)
    if (why) exclude(state, entry.passage, why)
    else include(state, entry, `résultat de recherche n° ${r.rank} (score ${r.score})`, false)
    for (const d of r.duplicates ?? []) exclude(state, byKey.get(d).passage, 'doublon')
  }
}

/**
 * Assemble un paquet de contexte.
 * @param {{ mission: { project_id: string, lot?: string|null, objective?: string|null }, query?: string,
 *   entries: { artifact: object, passage: object, freshness: string }[], explicit?: string[], budget?: number,
 *   max?: number, profile?: string|null, engineVersion: string }} input
 * @returns {{ pack: object, texts: string[], missing: string[] }} manifeste, textes des passages inclus (même ordre),
 *   identifiants explicites qui ne désignent rien
 */
export function assemble({ mission, query = '', entries, explicit = [], budget = DEFAULT_BUDGET, max = DEFAULT_MAX, profile = null, engineVersion }) {
  const state = newState(budget)
  const { selected, missing } = selectExplicit(explicit, entries)
  addExplicit(state, selected)
  const chosen = new Set(selected.map((s) => s.entry))
  const rest = entries.filter((e) => !chosen.has(e))
  const byKey = new Map(rest.map((e) => [duplicateKey(e.passage), e]))
  const results = query.trim() ? rank(query, rest, { lot: mission.lot ?? null, max: Number.POSITIVE_INFINITY }) : []
  addResults(state, results, byKey, max)
  const pack = {
    schema: CONTEXT_PACK_SCHEMA,
    engine_version: engineVersion,
    mission: { project_id: mission.project_id, lot: mission.lot ?? null, objective: mission.objective ?? null },
    profile,
    budget: { limit: budget, estimated: estimated(state.used), measured: null },
    included: state.included,
    excluded: state.excluded,
    overruns: state.overruns,
  }
  return { pack, texts: state.texts, missing }
}
