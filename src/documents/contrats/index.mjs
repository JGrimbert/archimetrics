// POINT D'ENTRÉE DES CONTRATS DOCUMENTAIRES (AM-13) : les quatre validateurs et une validation par le champ `schema`.
// Module isolé : n'importe rien hors de `src/documents/contrats/` (ni les métriques d'ArchiMetrics, ni dépendance npm).

import { ARTIFACT_SCHEMA, validateArtifact } from './artefact.mjs'
import { CONTEXT_PACK_SCHEMA, validateContextPack } from './paquet.mjs'
import { PASSAGE_SCHEMA, validatePassage } from './passage.mjs'
import { SEARCH_RESULT_SCHEMA, validateSearchResult } from './recherche.mjs'

export { FRESHNESS, MEASURES } from './base.mjs'
export { ARTIFACT_SCHEMA, observeFreshness, refreshArtifact, validateArtifact } from './artefact.mjs'
export { CONTEXT_PACK_SCHEMA, EXCLUSION_REASONS, refreshPack, stalePassages, validateContextPack } from './paquet.mjs'
export { PASSAGE_SCHEMA, validatePassage } from './passage.mjs'
export { SEARCH_RESULT_SCHEMA, validateSearchResult } from './recherche.mjs'

const VALIDATORS = {
  [ARTIFACT_SCHEMA]: validateArtifact,
  [PASSAGE_SCHEMA]: validatePassage,
  [SEARCH_RESULT_SCHEMA]: validateSearchResult,
  [CONTEXT_PACK_SCHEMA]: validateContextPack,
}

/** Les noms de schéma reconnus, version comprise. */
export const SCHEMAS = Object.freeze(Object.keys(VALIDATORS))

/**
 * Valide un document d'après son champ `schema`. Une version inconnue (`/2` lu par un consommateur `/1`) est refusée :
 * le consommateur ne devine pas un format qu'il ne connaît pas.
 * @param {unknown} doc
 * @returns {{ ok: boolean, errors: string[] }}
 */
export function validate(doc) {
  const name = doc !== null && typeof doc === 'object' ? doc.schema : undefined
  const fn = VALIDATORS[name]
  if (!fn) return { ok: false, errors: [`schema : inconnu « ${String(name)} », attendu parmi ${SCHEMAS.join(' | ')}`] }
  return fn(doc)
}
