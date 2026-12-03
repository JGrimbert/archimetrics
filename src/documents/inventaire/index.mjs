// INVENTAIRE DÉTERMINISTE (AM-14, D-127) : rassemble les artefacts `archi.doc.artifact/1` des trois producteurs de la
// V1 (git, archimetrics, archi) et constate leur fraîcheur face au passage précédent, gardé dans un cache JSON hors Git
// (`.archimetrics/documents/inventaire.json`). Sans LLM, sans réseau, sans base. Seule écriture : ce cache, toujours
// sous `--root`. Dépôts liés (AM-18, `depots`) : lus comme la racine, chacun avec son `project_id`, jamais écrits.

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { refreshArtifact, validateArtifact } from '../contrats/index.mjs'
import { inventoryArchi, PRODUCER as ARCHI } from './archi.mjs'
import { projectName, warning } from './commun.mjs'
import { tryGit } from '../../git.mjs'
import { inventoryGitCode } from './git-code.mjs'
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

/** Les artefacts et signalements d'un dépôt (racine ou dépôt lié) : Markdown et code suivis, relevés. */
function collectRepo(dir, project) {
  const artifacts = []
  const warnings = []
  for (const run of [inventoryGitMarkdown, inventoryGitCode, inventoryReports]) {
    const r = run({ root: dir, project })
    artifacts.push(...r.artifacts)
    warnings.push(...r.warnings)
  }
  return { artifacts, warnings }
}

/** Les dépôts lus : la racine puis chaque dépôt lié, sans doublon de `project_id` (doublon signalé, écarté). */
export function repositories(root, depots = []) {
  const repos = [{ dir: root, project: projectName(root), linked: false }]
  const warnings = []
  for (const depot of depots.map((d) => resolve(d))) {
    const project = projectName(depot)
    if (repos.some((r) => r.project === project || r.dir === depot)) {
      warnings.push(warning(GIT, depot, 'écarté', `dépôt lié en double (project_id ${project})`))
      continue
    }
    repos.push({ dir: depot, project, linked: true })
  }
  return { repos, warnings }
}

/** Préfixe un signalement d'un dépôt lié de son `project_id` ; un dossier lié hors Git est signalé une fois. */
function linkedWarnings(repo, warnings) {
  const isGit = tryGit(['rev-parse', '--is-inside-work-tree'], { cwd: repo.dir })?.trim() === 'true'
  const own = warnings
    .filter((w) => isGit || !(w.producer_id === GIT && w.where === '.'))
    .map((w) => ({ ...w, where: `${repo.project}:${w.where}` }))
  if (!isGit) own.push(warning(GIT, `${repo.project}:.`, 'illisible', `pas un dépôt Git : ${repo.dir}`))
  return own
}

function collect(root, archiRoot, depots) {
  const { repos, warnings } = repositories(root, depots)
  const artifacts = []
  for (const repo of repos) {
    const r = collectRepo(repo.dir, repo.project)
    artifacts.push(...r.artifacts)
    warnings.push(...(repo.linked ? linkedWarnings(repo, r.warnings) : r.warnings))
  }
  const producers = [GIT, REPORTS]
  if (archiRoot) {
    const r = inventoryArchi({ archiRoot })
    artifacts.push(...r.artifacts)
    warnings.push(...r.warnings)
    producers.push(ARCHI)
  }
  return { producers, repos, artifacts, warnings }
}

/** Le cache d'un artefact est-il repris par ce passage ? archi : par producteur ; git et relevés : par dépôt lu. */
const scopeOf = (producers, repos) => {
  const active = new Set(producers)
  const projects = new Set(repos.map((r) => r.project))
  return (a) => active.has(a.producer_id) && (a.producer_id === ARCHI || projects.has(a.project_id))
}

/**
 * Lance un passage d'inventaire.
 * @param {{ root: string, archi?: string|null, depots?: string[], write?: boolean }} opts `write: false` laisse le
 *   cache intact ; `depots` : dossiers des dépôts liés, lus seulement
 * @returns {{ producers: string[], artifacts: object[], warnings: object[], invalid: { artifact_id: string, errors: string[] }[],
 *   roots: Record<string, string> }} `roots` : dossier de chaque `project_id` lu (racine et dépôts liés)
 */
export function runInventory({ root, archi = null, depots = [], write = true }) {
  const absRoot = resolve(root)
  const { producers, repos, artifacts, warnings } = collect(absRoot, archi ? resolve(archi) : null, depots)
  const cached = readCache(absRoot)
  const inScope = scopeOf(producers, repos)
  const result = reconcile(artifacts, cached.filter(inScope))
  const invalid = result
    .map((a) => ({ artifact_id: a.artifact_id, errors: validateArtifact(a).errors }))
    .filter((v) => v.errors.length > 0)
  if (write) writeCache(absRoot, [...cached.filter((a) => !inScope(a)), ...result])
  const roots = Object.fromEntries(repos.map((r) => [r.project, r.dir]))
  return { producers, artifacts: result, warnings: warnings.sort(byWhere), invalid, roots }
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
