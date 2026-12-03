// RECHERCHE DE PASSAGES SUR L'INVENTAIRE (AM-15) : inventaire d'AM-14 (sans écrire son cache), lecture de chaque
// source, découpage en passages, classement lexical. La fraîcheur de l'artefact est reportée sur chaque résultat :
// une source modifiée depuis le dernier inventaire ou depuis l'artefact donné reste « à vérifier ».

import { resolve } from 'node:path'
import { observeFreshness } from '../contrats/index.mjs'
import { contentHash } from '../inventaire/commun.mjs'
import { runInventory } from '../inventaire/index.mjs'
import { DEFAULT_MAX_LINES, passagesOf } from '../passages/index.mjs'
import { rank } from './classement.mjs'
import { readArtifactText } from './sources.mjs'

/** Fraîcheur constatée : celle de l'inventaire si elle n'est pas « confirmé », sinon l'empreinte relue la décide. */
export function freshnessOf(artifact, text) {
  if (artifact.freshness !== 'confirmé') return artifact.freshness
  return observeFreshness(artifact, contentHash(text))
}

/**
 * Les passages de tous les artefacts lisibles, avec leur artefact et leur fraîcheur.
 * @param {object[]} artifacts artefacts `archi.doc.artifact/1`
 * @param {{ root: string, archi?: string|null, maxLines?: number }} opts
 */
export function collectPassages(artifacts, { root, archi = null, maxLines = DEFAULT_MAX_LINES }) {
  const entries = []
  const unread = []
  for (const artifact of artifacts) {
    const src = readArtifactText(artifact, { root, archi })
    if (src.error) {
      unread.push({ artifact_id: artifact.artifact_id, reason: src.error, detail: src.detail })
      continue
    }
    const freshness = freshnessOf(artifact, src.text)
    for (const passage of passagesOf(artifact, src.text, { maxLines })) entries.push({ artifact, passage, freshness })
  }
  return { entries, unread }
}

/**
 * Cherche une requête dans l'inventaire du dépôt `root` (et du référentiel `archi`, s'il est donné).
 * @param {{ root: string, query: string, archi?: string|null, lot?: string|null, max?: number, maxLines?: number,
 *   artifacts?: object[] }} opts `artifacts` remplace l'inventaire (tests, appelant qui l'a déjà)
 * @returns {{ results: object[], unread: object[], passages: number }}
 */
export function search({ root, query, archi = null, lot = null, max = 10, maxLines = DEFAULT_MAX_LINES, artifacts = null }) {
  const absRoot = resolve(root)
  const absArchi = archi ? resolve(archi) : null
  const list = artifacts ?? runInventory({ root: absRoot, archi: absArchi, write: false }).artifacts
  const { entries, unread } = collectPassages(list, { root: absRoot, archi: absArchi, maxLines })
  return { results: rank(query, entries, { lot, max }), unread, passages: entries.length }
}
