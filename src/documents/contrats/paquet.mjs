// CONTRAT `archi.doc.context-pack/1` (AM-13) : le manifeste d'un paquet de contexte — mission, budget, passages inclus
// et exclus avec leurs raisons. Le budget sépare l'estimation (`estimated`, toujours « estimé ») de la mesure réelle
// (`measured`, toujours « réel » ou null) : les deux ne peuvent pas être confondues.

import { FRESHNESS, checkTokens, checker, result } from './base.mjs'
import { validatePassage } from './passage.mjs'

export const CONTEXT_PACK_SCHEMA = 'archi.doc.context-pack/1'

/** Raisons d'exclusion d'un passage. */
export const EXCLUSION_REASONS = Object.freeze(['budget', 'doublon', 'score', 'secret', 'périmé'])

function checkMission(v, path, errors) {
  const c = checker(errors)
  if (!c.object(v, path)) return
  c.text(v.project_id, `${path}.project_id`)
  c.textOrNull(v.lot, `${path}.lot`)
  c.textOrNull(v.objective, `${path}.objective`)
}

function checkBudget(v, path, errors) {
  const c = checker(errors)
  if (!c.object(v, path)) return
  c.count(v.limit, `${path}.limit`)
  checkTokens(v.estimated, `${path}.estimated`, errors, 'estimé')
  if (v.measured !== null) checkTokens(v.measured, `${path}.measured`, errors, 'réel')
}

function checkEntries(list, path, errors, checkEntry) {
  const c = checker(errors)
  if (!c.array(list, path)) return
  list.forEach((e, i) => {
    const at = `${path}[${i}]`
    if (!c.object(e, at)) return
    errors.push(...validatePassage(e.passage, `${at}.passage`).errors)
    checkEntry(e, at, c)
  })
}

const checkIncluded = (e, at, c) => {
  c.text(e.reason, `${at}.reason`)
  c.bool(e.explicit, `${at}.explicit`)
  c.oneOf(e.freshness, FRESHNESS, `${at}.freshness`)
}

const checkExcluded = (e, at, c) => c.oneOf(e.reason, EXCLUSION_REASONS, `${at}.reason`)

function checkOverruns(list, path, errors) {
  const c = checker(errors)
  if (!c.array(list, path)) return
  list.forEach((o, i) => {
    if (!c.object(o, `${path}[${i}]`)) return
    c.text(o.reason, `${path}[${i}].reason`)
    checkTokens(o.excess, `${path}[${i}].excess`, errors)
  })
}

/**
 * Valide un manifeste de paquet de contexte.
 * @param {unknown} p
 * @param {string} [path]
 * @returns {{ ok: boolean, errors: string[] }}
 */
export function validateContextPack(p, path = 'pack') {
  const errors = []
  const c = checker(errors)
  if (!c.object(p, path)) return result(errors)
  c.schema(p.schema, CONTEXT_PACK_SCHEMA, `${path}.schema`)
  c.text(p.engine_version, `${path}.engine_version`)
  checkMission(p.mission, `${path}.mission`, errors)
  c.textOrNull(p.profile, `${path}.profile`)
  checkBudget(p.budget, `${path}.budget`, errors)
  checkEntries(p.included, `${path}.included`, errors, checkIncluded)
  checkEntries(p.excluded, `${path}.excluded`, errors, checkExcluded)
  checkOverruns(p.overruns, `${path}.overruns`, errors)
  return result(errors)
}

/**
 * Liste les passages inclus dont l'artefact a changé. `observed` associe un `artifact_id` à son empreinte actuelle
 * (`null` : source supprimée) ; un artefact absent de `observed` n'est pas jugé.
 * @param {{ included: { passage: { artifact_id: string, artifact_hash: string } }[] }} pack
 * @param {Record<string, string|null>} observed
 * @returns {{ index: number, artifact_id: string, expected: string, observed: string|null }[]}
 */
export function stalePassages(pack, observed) {
  const stale = []
  pack.included.forEach(({ passage }, index) => {
    if (!Object.hasOwn(observed, passage.artifact_id)) return
    const now = observed[passage.artifact_id]
    if (now !== passage.artifact_hash) stale.push({ index, artifact_id: passage.artifact_id, expected: passage.artifact_hash, observed: now })
  })
  return stale
}

/**
 * Rend une copie du paquet où chaque passage périmé passe à « à vérifier », avec la liste des écarts (`stale`).
 * @template {{ included: any[] }} P
 * @param {P} pack
 * @param {Record<string, string|null>} observed
 */
export function refreshPack(pack, observed) {
  const stale = stalePassages(pack, observed)
  const touched = new Set(stale.map((s) => s.index))
  const included = pack.included.map((e, i) => (touched.has(i) ? { ...e, freshness: 'à vérifier' } : e))
  return { ...pack, included, stale }
}
