// CONTRAT `archi.doc.artifact/1` (AM-13) : identité, provenance et fraîcheur d'un artefact documentaire publié par un
// producteur (ArchiMetrics, dépôt Git, archi…). Le contrat ne connaît aucun chemin interne de producteur : `location`
// est opaque, `artifact_type` est préfixé par le producteur.

import { FRESHNESS, checkLocation, checkTokens, checker, result } from './base.mjs'

export const ARTIFACT_SCHEMA = 'archi.doc.artifact/1'

/**
 * @typedef {{ value: number, measure: 'estimé'|'réel', method: string }} Tokens
 * @typedef {{ path: string } | { uri: string }} Location
 * @typedef {{ repository: string|null, commit: string|null, version: string|null }} Origin
 * @typedef {{ artifact_id: string, content_hash: string }} Derivation
 * @typedef {{
 *   schema: string, artifact_id: string, project_id: string, producer_id: string, artifact_type: string,
 *   title: string, location: Location, origin: Origin, derived_from: Derivation[], content_hash: string,
 *   size_bytes: number, tokens: Tokens, generated_at: string|null, freshness: 'confirmé'|'à vérifier'|'contradictoire'
 * }} Artifact
 */

function checkOrigin(v, path, errors) {
  const c = checker(errors)
  if (!c.object(v, path)) return
  for (const k of ['repository', 'commit', 'version']) c.textOrNull(v[k], `${path}.${k}`)
  if (v.commit == null && v.version == null) c.fail(path, 'commit ou version de la source attendu (provenance)')
}

function checkDerivations(v, path, errors) {
  const c = checker(errors)
  if (!c.array(v, path)) return
  v.forEach((d, i) => {
    if (!c.object(d, `${path}[${i}]`)) return
    c.text(d.artifact_id, `${path}[${i}].artifact_id`)
    c.hash(d.content_hash, `${path}[${i}].content_hash`)
  })
}

/**
 * Valide un artefact. Les champs inconnus sont tolérés (évolution compatible, voir l'ADR).
 * @param {unknown} a
 * @param {string} [path]
 * @returns {{ ok: boolean, errors: string[] }}
 */
export function validateArtifact(a, path = 'artifact') {
  const errors = []
  const c = checker(errors)
  if (!c.object(a, path)) return result(errors)
  c.schema(a.schema, ARTIFACT_SCHEMA, `${path}.schema`)
  for (const k of ['artifact_id', 'project_id', 'producer_id', 'artifact_type', 'title']) c.text(a[k], `${path}.${k}`)
  checkLocation(a.location, `${path}.location`, errors)
  checkOrigin(a.origin, `${path}.origin`, errors)
  checkDerivations(a.derived_from, `${path}.derived_from`, errors)
  c.hash(a.content_hash, `${path}.content_hash`)
  c.count(a.size_bytes, `${path}.size_bytes`)
  checkTokens(a.tokens, `${path}.tokens`, errors)
  c.date(a.generated_at, `${path}.generated_at`)
  c.oneOf(a.freshness, FRESHNESS, `${path}.freshness`)
  return result(errors)
}

/**
 * Constate la fraîcheur d'un artefact face à l'empreinte observée de sa source. Empreinte différente ou source absente
 * (`null`) : « à vérifier » — l'artefact est périmé. Empreinte égale : « confirmé », sauf contradiction déjà signalée,
 * qui reste visible.
 * @param {Artifact} artifact
 * @param {string|null} observedHash
 * @returns {'confirmé'|'à vérifier'|'contradictoire'}
 */
export function observeFreshness(artifact, observedHash) {
  if (observedHash !== artifact.content_hash) return 'à vérifier'
  return artifact.freshness === 'contradictoire' ? 'contradictoire' : 'confirmé'
}

/**
 * Rend une copie de l'artefact dont la fraîcheur reflète l'empreinte observée, avec l'écart si elle a changé.
 * @param {Artifact} artifact
 * @param {string|null} observedHash
 */
export function refreshArtifact(artifact, observedHash) {
  const freshness = observeFreshness(artifact, observedHash)
  const stale = observedHash === artifact.content_hash ? null : { expected: artifact.content_hash, observed: observedHash }
  return { ...artifact, freshness, stale }
}
