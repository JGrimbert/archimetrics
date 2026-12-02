// PRODUCTEUR `archimetrics` (AM-14) : les relevés déjà écrits dans `.archimetrics/` (fichiers `.json` et `.md` du
// premier niveau), lus comme des fichiers. Aucun import de `src/metrics` : on ne recalcule rien. `.archimetrics/documents/`
// (le cache de l'inventaire) n'est pas un relevé.

import { readdirSync } from 'node:fs'
import { join } from 'node:path'
import { gitOrigin, makeArtifact, markdownTitle, readSource, warning } from './commun.mjs'

export const PRODUCER = 'archimetrics'
export const REPORT_DIR = '.archimetrics'

const ISO = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:\d{2})$/

/** Champs utiles d'un relevé JSON (schéma, date, commit), tolérant à un JSON invalide ou à un tableau. */
function jsonFacts(text) {
  try {
    const doc = JSON.parse(text)
    const head = Array.isArray(doc) ? doc.at(-1) : doc
    if (head === null || typeof head !== 'object') return {}
    const schema = doc.schemaVersion ?? doc.schema ?? null
    return {
      schema: typeof schema === 'string' ? schema : null,
      date: typeof head.date === 'string' && ISO.test(head.date) ? head.date : null,
      commit: typeof head.commit === 'string' && head.commit.trim() ? head.commit.trim() : null,
    }
  } catch {
    return {}
  }
}

function describe(name, text) {
  const base = name.replace(/\.(json|md)$/, '')
  if (name.endsWith('.md')) return { type: 'archimetrics.page', title: markdownTitle(text, name), facts: {} }
  const facts = jsonFacts(text)
  return { type: `archimetrics.${base}`, title: facts.schema ? `Relevé ArchiMetrics ${base} (${facts.schema})` : `Relevé ArchiMetrics ${base}`, facts }
}

function listReports(dir) {
  try {
    return { names: readdirSync(dir, { withFileTypes: true }).filter((e) => !e.isDirectory() && /\.(json|md)$/.test(e.name)).map((e) => e.name).sort() }
  } catch (e) {
    return { error: e.code ?? String(e.message) }
  }
}

/**
 * Inventorie les relevés ArchiMetrics du dépôt `root`.
 * @param {{ root: string, project: string }} ctx
 * @returns {{ artifacts: object[], warnings: object[] }}
 */
export function inventoryReports({ root, project }) {
  const listed = listReports(join(root, REPORT_DIR))
  if (listed.error) return { artifacts: [], warnings: [warning(PRODUCER, REPORT_DIR, listed.error === 'ENOENT' ? 'absent' : 'illisible', listed.error)] }
  const origin = gitOrigin(root)
  const artifacts = []
  const warnings = []
  for (const name of listed.names) {
    const path = `${REPORT_DIR}/${name}`
    const src = readSource(join(root, path))
    if (src.error) {
      warnings.push(warning(PRODUCER, path, src.error, src.detail))
      continue
    }
    const { type, title, facts } = describe(name, src.text)
    artifacts.push(makeArtifact({
      producer: PRODUCER, project, type, title, location: { path }, text: src.text, bytes: src.bytes,
      origin: { repository: origin.repository, commit: facts.commit ?? origin.commit, version: facts.schema ?? null },
      generatedAt: facts.date ?? null,
    }))
  }
  return { artifacts, warnings }
}
