// RECHERCHE DE PASSAGES SUR L'INVENTAIRE (AM-15) : inventaire d'AM-14 (sans écrire son cache), lecture de chaque
// source, découpage en passages, classement lexical. La fraîcheur de l'artefact est reportée sur chaque résultat :
// une source modifiée depuis le dernier inventaire ou depuis l'artefact donné reste « à vérifier ».

import { resolve } from 'node:path'
import { observeFreshness } from '../contrats/index.mjs'
import { contentHash } from '../inventaire/commun.mjs'
import { runInventory } from '../inventaire/index.mjs'
import { DEFAULT_MAX_LINES, passagesOf } from '../passages/index.mjs'
import { rank } from './classement.mjs'
import { missionQuery } from './fiche.mjs'
import { readArtifactText } from './sources.mjs'

/** Fraîcheur constatée : celle de l'inventaire si elle n'est pas « confirmé », sinon l'empreinte relue la décide. */
export function freshnessOf(artifact, text) {
  if (artifact.freshness !== 'confirmé') return artifact.freshness
  return observeFreshness(artifact, contentHash(text))
}

/**
 * Les passages de tous les artefacts lisibles, avec leur artefact et leur fraîcheur.
 * @param {object[]} artifacts artefacts `archi.doc.artifact/1`
 * @param {{ root: string, archi?: string|null, roots?: Record<string, string>|null, maxLines?: number }} opts
 */
export function collectPassages(artifacts, { root, archi = null, roots = null, maxLines = DEFAULT_MAX_LINES }) {
  const entries = []
  const unread = []
  for (const artifact of artifacts) {
    const src = readArtifactText(artifact, { root, archi, roots })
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
 * Cherche une requête dans l'inventaire du dépôt `root` (et du référentiel `archi`, des dépôts liés `depots`).
 * @param {{ root: string, query: string, archi?: string|null, depots?: string[], lot?: string|null, max?: number,
 *   maxLines?: number, artifacts?: object[] }} opts `artifacts` remplace l'inventaire (tests, appelant qui l'a déjà)
 * @returns {{ results: object[], unread: object[], passages: number, query: string, ficheMissing: boolean }} `query` :
 *   requête effective (dérivée de la fiche du lot `lot`, la requête donnée ajoutée, AM-19)
 */
export function search({ root, query, archi = null, depots = [], lot = null, max = 10, maxLines = DEFAULT_MAX_LINES, artifacts = null }) {
  const absRoot = resolve(root)
  const absArchi = archi ? resolve(archi) : null
  const inv = artifacts ? { artifacts, roots: null } : runInventory({ root: absRoot, archi: absArchi, depots, write: false })
  const where = { root: absRoot, archi: absArchi, roots: inv.roots }
  const { entries, unread } = collectPassages(inv.artifacts, { ...where, maxLines })
  const mission = missionQuery({ artifacts: inv.artifacts, lot, query, where })
  const results = mission.query ? rank(mission.query, entries, { lot, project: mission.fiche?.projet ?? null, max }) : []
  return { results, unread, passages: entries.length, query: mission.query, ficheMissing: mission.ficheMissing }
}
