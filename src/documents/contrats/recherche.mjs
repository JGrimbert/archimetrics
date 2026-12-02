// CONTRAT `archi.doc.search-result/1` (AM-13) : un passage trouvé pour une requête, avec un score explicable (chaque
// critère, son poids et sa valeur) et la fraîcheur constatée. Aucun moteur de recherche ici : le format seulement.

import { FRESHNESS, checker, result } from './base.mjs'
import { validatePassage } from './passage.mjs'

export const SEARCH_RESULT_SCHEMA = 'archi.doc.search-result/1'

function checkReasons(v, path, errors) {
  const c = checker(errors)
  if (!c.array(v, path)) return
  if (v.length === 0) c.fail(path, 'au moins une raison attendue (score explicable)')
  v.forEach((r, i) => {
    if (!c.object(r, `${path}[${i}]`)) return
    c.text(r.criterion, `${path}[${i}].criterion`)
    c.number(r.weight, `${path}[${i}].weight`)
    c.number(r.value, `${path}[${i}].value`)
  })
}

/**
 * Valide un résultat de recherche.
 * @param {unknown} r
 * @param {string} [path]
 * @returns {{ ok: boolean, errors: string[] }}
 */
export function validateSearchResult(r, path = 'result') {
  const errors = []
  const c = checker(errors)
  if (!c.object(r, path)) return result(errors)
  c.schema(r.schema, SEARCH_RESULT_SCHEMA, `${path}.schema`)
  c.text(r.query, `${path}.query`)
  if (!(Number.isInteger(r.rank) && r.rank >= 1)) c.fail(`${path}.rank`, 'entier ≥ 1 attendu')
  c.number(r.score, `${path}.score`)
  checkReasons(r.reasons, `${path}.reasons`, errors)
  c.oneOf(r.freshness, FRESHNESS, `${path}.freshness`)
  errors.push(...validatePassage(r.passage, `${path}.passage`).errors)
  return result(errors)
}
