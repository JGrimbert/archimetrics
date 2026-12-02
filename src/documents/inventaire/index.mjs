// INVENTAIRE DÉTERMINISTE (AM-14, D-127) : rassemble les artefacts `archi.doc.artifact/1` des trois producteurs de la
// V1 (git, archimetrics, archi) et constate leur fraîcheur face au passage précédent, gardé dans un cache JSON hors Git
// (`.archimetrics/documents/inventaire.json`). Sans LLM, sans réseau, sans base. Seule écriture : ce cache.

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { refreshArtifact, validateArtifact } from '../contrats/index.mjs'
import { inventoryArchi, PRODUCER as ARCHI } from './archi.mjs'
import { projectName } from './commun.mjs'
import { inventoryGitMarkdown, PRODUCER as GIT } from './git-markdown.mjs'
import { inventoryReports, PRODUCER as REPORTS } from './releves.mjs'

export const CACHE_PATH = '.archimetrics/documents/inventaire.json'
export const CACHE_SCHEMA = 'archimetrics.inventaire-cache/1'

const byId = (a, b) => (a.artifact_id < b.artifact_id ? -1 : a.artifact_id > b.artifact_id ? 1 : 0)
const byWhere = (a, b) => `${a.producer_id}\0${a.where}`.localeCompare(`${b.producer_id}\0${b.where}`)

/** Les artefacts du passage précédent ; un cache absent ou corrompu vaut un premier passage. */
export function readCache(root) {
  try {
    const doc = JSON.parse(readFileSync(join(root, CACHE_PATH), 'utf8'))
    return doc?.schema === CACHE_SCHEMA && Array.isArray(doc.artifacts) ? doc.artifacts : []
  } catch {
    return []
  }
}

/** Écrit le cache (seule écriture de l'inventaire), trié pour rester stable d'un passage à l'autre. */
export function writeCache(root, artifacts) {
  const file = join(root, CACHE_PATH)
  mkdirSync(dirname(file), { recursive: true })
  writeFileSync(file, JSON.stringify({ schema: CACHE_SCHEMA, artifacts: [...artifacts].sort(byId) }, null, 1) + '\n')
}

/**
 * Fraîcheur d'un passage : un artefact présent est comparé à son empreinte précédente ; un artefact précédent qui
 * n'est plus observé (fichier supprimé, source illisible) reste listé, « à vérifier » avec `stale.observed = null`.
 * @param {object[]} current artefacts observés
 * @param {object[]} previous artefacts du passage précédent, pour les seuls producteurs de ce passage
 */
export function reconcile(current, previous) {
  const prev = new Map(previous.map((a) => [a.artifact_id, a]))
  const seen = new Set()
  const out = current.map((a) => {
    seen.add(a.artifact_id)
    const before = prev.get(a.artifact_id)
    if (!before) return { ...a, stale: null }
    const { freshness, stale } = refreshArtifact(before, a.content_hash)
    return { ...a, freshness, stale }
  })
  for (const before of previous) if (!seen.has(before.artifact_id)) out.push(refreshArtifact(before, null))
  return out.sort(byId)
}

function collect(root, archiRoot) {
  const project = projectName(root)
  const runs = [
    [GIT, () => inventoryGitMarkdown({ root, project })],
    [REPORTS, () => inventoryReports({ root, project })],
  ]
  if (archiRoot) runs.push([ARCHI, () => inventoryArchi({ archiRoot })])
  const artifacts = []
  const warnings = []
  for (const [, run] of runs) {
    const r = run()
    artifacts.push(...r.artifacts)
    warnings.push(...r.warnings)
  }
  return { producers: runs.map(([p]) => p), artifacts, warnings }
}

/**
 * Lance un passage d'inventaire.
 * @param {{ root: string, archi?: string|null, write?: boolean }} opts `write: false` laisse le cache intact
 * @returns {{ producers: string[], artifacts: object[], warnings: object[], invalid: { artifact_id: string, errors: string[] }[] }}
 */
export function runInventory({ root, archi = null, write = true }) {
  const absRoot = resolve(root)
  const { producers, artifacts, warnings } = collect(absRoot, archi ? resolve(archi) : null)
  const cached = readCache(absRoot)
  const active = new Set(producers)
  const result = reconcile(artifacts, cached.filter((a) => active.has(a.producer_id)))
  const invalid = result
    .map((a) => ({ artifact_id: a.artifact_id, errors: validateArtifact(a).errors }))
    .filter((v) => v.errors.length > 0)
  if (write) writeCache(absRoot, [...cached.filter((a) => !active.has(a.producer_id)), ...result])
  return { producers, artifacts: result, warnings: warnings.sort(byWhere), invalid }
}

/** Comptes par producteur et par fraîcheur. */
export function summarize(artifacts) {
  const table = {}
  for (const a of artifacts) {
    const row = (table[a.producer_id] ??= { total: 0 })
    row.total += 1
    row[a.freshness] = (row[a.freshness] ?? 0) + 1
  }
  return table
}
